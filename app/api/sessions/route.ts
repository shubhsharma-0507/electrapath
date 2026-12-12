import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { Session } from '@/models/Session';
import { Booking } from '@/models/Booking';
import { Charger } from '@/models/Charger';
import { Notification } from '@/models/Notification';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const bookingId = searchParams.get('bookingId');

    await connectToDatabase();

    const query: any = { userId: user._id };
    if (bookingId) {
      query.bookingId = bookingId;
    }

    const sessions = await Session.find(query)
      .populate('stationId', 'name address city operator')
      .populate('chargerId', 'name connectorType powerKw pricingPerKwh status')
      .populate('vehicleId', 'make vehicleModel batteryCapacityKwh')
      .populate('bookingId', 'bookingId status estimatedCost')
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ success: true, sessions });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch sessions' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { bookingId, initialBatteryPercent = 20, targetBatteryPercent = 80 } = await req.json();

    if (!bookingId) {
      return NextResponse.json({ error: 'bookingId is required' }, { status: 400 });
    }

    await connectToDatabase();

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    // Verify ownership or owner rights
    if (booking.userId.toString() !== user._id.toString() && user.role !== 'OWNER' && user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Check existing active session
    let session = await Session.findOne({ bookingId: booking._id, status: 'ACTIVE' });
    if (session) {
      return NextResponse.json({ success: true, session });
    }

    session = await Session.create({
      bookingId: booking._id,
      userId: booking.userId,
      stationId: booking.stationId,
      chargerId: booking.chargerId,
      vehicleId: booking.vehicleId,
      startTime: new Date(),
      initialBatteryPercent,
      targetBatteryPercent,
      currentBatteryPercent: initialBatteryPercent,
      energyConsumedKwh: 0,
      currentCost: 0,
      status: 'ACTIVE',
    });

    // Update booking status to CHARGING
    booking.status = 'CHARGING';
    await booking.save();

    // Mark charger as OCCUPIED
    await Charger.findByIdAndUpdate(booking.chargerId, { status: 'OCCUPIED' });

    // Send Notification
    await Notification.create({
      userId: booking.userId,
      title: 'Charging Session Started',
      message: `Your EV is now charging at booking reference ${booking.bookingId}. Monitor real-time progress.`,
      type: 'CHARGER',
    });

    return NextResponse.json({ success: true, session }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to start session' }, { status: 500 });
  }
}

