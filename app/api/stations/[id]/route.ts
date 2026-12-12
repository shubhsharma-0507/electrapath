import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { Station } from '@/models/Station';
import { Charger } from '@/models/Charger';
import { Review } from '@/models/Review';
import { Booking } from '@/models/Booking';
import { Session } from '@/models/Session';
import { calculateChargerQueue } from '@/services/queue';
import { calculateChargerReliability } from '@/services/reliability';
import { getAuthUser } from '@/lib/auth';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await connectToDatabase();

    const station = await Station.findById(id).lean();
    if (!station) {
      return NextResponse.json({ error: 'Station not found' }, { status: 404 });
    }

    const viewer = await getAuthUser(req);

    // Unapproved stations are visible only to their owner and admins
    if (station.verificationStatus !== 'APPROVED') {
      const isOwner = viewer && station.ownerId && station.ownerId.toString() === viewer._id.toString();
      if (!viewer || (viewer.role !== 'ADMIN' && !isOwner)) {
        return NextResponse.json({ error: 'Station not found' }, { status: 404 });
      }
    }

    const now = new Date();

    // Expire stale PENDING_PAYMENT bookings older than 15 minutes
    const fifteenMinutesAgo = new Date(now.getTime() - 15 * 60000);
    await Booking.updateMany(
      {
        stationId: id,
        status: 'PENDING_PAYMENT',
        createdAt: { $lt: fifteenMinutesAgo },
      },
      { status: 'EXPIRED' }
    );

    // If viewer is logged in, find their active/upcoming bookings at this station
    let userActiveBookings: any[] = [];
    if (viewer) {
      userActiveBookings = await Booking.find({
        stationId: id,
        userId: viewer._id,
        status: { $in: ['CONFIRMED', 'UPCOMING', 'CHECKED_IN', 'CHARGING', 'PENDING_PAYMENT'] },
        endTime: { $gte: new Date(now.getTime() - 60 * 60000) },
      })
        .populate('chargerId', 'name powerKw connectorType pricingPerKwh')
        .sort({ startTime: 1 })
        .lean();
    }

    // Fetch active & upcoming bookings (from 1 hour ago up to 48 hours in the future)
    const activeAndFutureBookings = await Booking.find({
      stationId: id,
      status: { $in: ['CONFIRMED', 'UPCOMING', 'CHECKED_IN', 'CHARGING', 'PENDING_PAYMENT'] },
      endTime: { $gte: new Date(now.getTime() - 30 * 60000) },
      startTime: { $lte: new Date(now.getTime() + 48 * 60 * 60000) },
    })
      .select('chargerId startTime endTime status')
      .sort({ startTime: 1 })
      .lean();

    // Fetch active charging sessions
    const activeSessions = await Session.find({
      stationId: id,
      status: 'ACTIVE',
    })
      .select('chargerId startTime endTime currentBatteryPercent targetBatteryPercent')
      .lean();

    const chargers = await Charger.find({ stationId: id }).lean();
    const reviews = await Review.find({ stationId: id }).sort({ createdAt: -1 }).lean();

    const enrichedChargers = await Promise.all(
      chargers.map(async (c) => {
        const cId = c._id.toString();
        const queue = await calculateChargerQueue(cId, c.powerKw);
        const reliability = await calculateChargerReliability(cId);

        // Filter bookings for this specific charger
        const chargerBookings = activeAndFutureBookings.filter(
          (b) => b.chargerId && b.chargerId.toString() === cId
        );

        // Check if there is an active session right now
        const activeSession = activeSessions.find(
          (s) => s.chargerId && s.chargerId.toString() === cId
        );

        // Check if there is an active booking right now (start <= now < end)
        const currentActiveBooking = chargerBookings.find(
          (b) => new Date(b.startTime) <= now && new Date(b.endTime) > now
        );

        // Is the charger currently busy?
        const isCurrentlyBusy = Boolean(activeSession || currentActiveBooking);

        let busyUntil: string | null = null;
        if (currentActiveBooking) {
          busyUntil = new Date(currentActiveBooking.endTime).toISOString();
        } else if (activeSession?.endTime) {
          busyUntil = new Date(activeSession.endTime).toISOString();
        } else if (activeSession) {
          // Estimate ~30 mins from start if no explicit endTime
          busyUntil = new Date(new Date(activeSession.startTime).getTime() + 30 * 60000).toISOString();
        }

        // Upcoming bookings that start in the future
        const upcomingBookings = chargerBookings.filter(
          (b) => new Date(b.startTime) > now
        );

        // Earliest upcoming booking
        const nextBooking = upcomingBookings[0] || null;
        const freeUntil = nextBooking ? new Date(nextBooking.startTime).toISOString() : null;

        // Calculate next available clean 30-minute slot
        let nextAvailableTime = new Date(now);
        if (isCurrentlyBusy && busyUntil) {
          nextAvailableTime = new Date(busyUntil);
        }

        // If nextAvailableTime overlaps with an upcoming booking, push past it
        for (const b of upcomingBookings) {
          const bStart = new Date(b.startTime);
          const bEnd = new Date(b.endTime);
          const slotEnd = new Date(nextAvailableTime.getTime() + 30 * 60000);

          if (nextAvailableTime < bEnd && slotEnd > bStart) {
            nextAvailableTime = new Date(bEnd);
          }
        }

        // Realtime status label
        let realtimeStatus: 'AVAILABLE' | 'IN_USE' | 'RESERVED_SOON' | 'MAINTENANCE' = 'AVAILABLE';
        if (c.status === 'MAINTENANCE' || c.status === 'OFFLINE') {
          realtimeStatus = 'MAINTENANCE';
        } else if (isCurrentlyBusy) {
          realtimeStatus = 'IN_USE';
        } else if (nextBooking && (new Date(nextBooking.startTime).getTime() - now.getTime()) <= 30 * 60000) {
          realtimeStatus = 'RESERVED_SOON';
        }

        return {
          ...c,
          _id: cId,
          stationId: c.stationId.toString(),
          queue,
          reliability,
          realtimeStatus,
          isCurrentlyBusy,
          busyUntil,
          freeUntil,
          nextAvailableTime: nextAvailableTime.toISOString(),
          upcomingBookings: chargerBookings.map((b) => ({
            startTime: new Date(b.startTime).toISOString(),
            endTime: new Date(b.endTime).toISOString(),
            status: b.status,
          })),
        };
      })
    );

    return NextResponse.json({
      station: {
        ...station,
        _id: station._id.toString(),
        chargers: enrichedChargers,
        reviews: reviews.map((r) => ({ ...r, _id: r._id.toString() })),
      },
      userActiveBookings: userActiveBookings.map((b) => ({
        ...b,
        _id: b._id.toString(),
        stationId: b.stationId?.toString(),
        userId: b.userId?.toString(),
      })),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch station' }, { status: 500 });
  }
}
