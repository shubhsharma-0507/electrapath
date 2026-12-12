import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { Booking } from '@/models/Booking';
import { Charger } from '@/models/Charger';
import { Station } from '@/models/Station';
import { getAuthUser } from '@/lib/auth';
import { createRazorpayOrder } from '@/services/razorpay';

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();
    const bookings = await Booking.find({ userId: user._id })
      .populate('stationId', 'name address city location')
      .populate('chargerId', 'name powerKw connectorType pricingPerKwh')
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ bookings });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch bookings' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { stationId, chargerId, vehicleId, startTime, durationMinutes = 30 } = await req.json();

    if (!stationId || !chargerId || !startTime) {
      return NextResponse.json({ error: 'Station, charger, and startTime are required' }, { status: 400 });
    }

    await connectToDatabase();

    const charger = await Charger.findById(chargerId);
    if (!charger) {
      return NextResponse.json({ error: 'Charger not found' }, { status: 404 });
    }

    // Business rules: only approved stations are bookable, never chargers under maintenance
    const station = await Station.findById(charger.stationId).select('verificationStatus').lean();
    if (!station || station.verificationStatus !== 'APPROVED' || charger.stationId.toString() !== String(stationId)) {
      return NextResponse.json({ error: 'This station is not available for booking.' }, { status: 400 });
    }
    if (charger.status === 'MAINTENANCE' || charger.status === 'OFFLINE') {
      return NextResponse.json({ error: 'This charger is currently unavailable for booking.' }, { status: 400 });
    }

    const start = new Date(startTime);
    const end = new Date(start.getTime() + durationMinutes * 60000);

    // Auto-expire stale PENDING_PAYMENT bookings older than 15 minutes
    const fifteenMinsAgo = new Date(Date.now() - 15 * 60000);
    await Booking.updateMany(
      {
        chargerId,
        status: 'PENDING_PAYMENT',
        createdAt: { $lt: fifteenMinsAgo },
      },
      { status: 'EXPIRED' }
    );

    // Double Booking Conflict Check
    const existingConflict = await Booking.findOne({
      chargerId,
      status: { $in: ['CONFIRMED', 'UPCOMING', 'CHECKED_IN', 'CHARGING', 'PENDING_PAYMENT'] },
      $or: [
        { startTime: { $lt: end, $gte: start } },
        { endTime: { $gt: start, $lte: end } },
        { startTime: { $lte: start }, endTime: { $gte: end } },
      ],
    }).sort({ endTime: -1 });

    if (existingConflict) {
      // Find when the charger is next available
      const nextFreeTime = new Date(existingConflict.endTime);
      return NextResponse.json(
        {
          error: 'This time slot for the selected charger has already been reserved by another driver.',
          conflict: {
            startTime: existingConflict.startTime.toISOString(),
            endTime: existingConflict.endTime.toISOString(),
          },
          nextAvailableTime: nextFreeTime.toISOString(),
        },
        { status: 409 }
      );
    }

    // Cost calculation: (durationMinutes / 60) * min(powerKw, 60) kWh
    const estimatedKwh = (durationMinutes / 60) * Math.min(charger.powerKw, 60);
    const estimatedCost = Math.round(estimatedKwh * (charger.pricingPerKwh || 18) + (charger.fixedFee || 15));

    const bookingIdString = `EP-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    // Create Razorpay Order
    const razorpayOrder = await createRazorpayOrder(estimatedCost, bookingIdString);

    const booking = await Booking.create({
      bookingId: bookingIdString,
      userId: user._id,
      stationId,
      chargerId,
      vehicleId,
      startTime: start,
      endTime: end,
      status: 'PENDING_PAYMENT',
      estimatedCost,
      finalCost: estimatedCost,
      qrCodeData: `ELECTRAPATH:${bookingIdString}:${user._id}`,
    });

    return NextResponse.json({
      booking: {
        ...booking.toObject(),
        _id: booking._id.toString(),
      },
      razorpayOrder,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Booking creation failed' }, { status: 500 });
  }
}
