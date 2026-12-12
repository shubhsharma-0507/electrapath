import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { Station } from '@/models/Station';
import { Session } from '@/models/Session';
import { Booking } from '@/models/Booking';
import { Charger } from '@/models/Charger';
import { Notification } from '@/models/Notification';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || (user.role !== 'OWNER' && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized: Owner access required' }, { status: 403 });
    }

    await connectToDatabase();

    const ownerStations = await Station.find({ ownerId: user._id }).select('_id');
    const stationIds = ownerStations.map((s) => s._id);

    const sessions = await Session.find({ stationId: { $in: stationIds } })
      .populate('userId', 'name email')
      .populate('stationId', 'name address')
      .populate('chargerId', 'name connectorType powerKw')
      .populate('vehicleId', 'make vehicleModel batteryCapacityKwh')
      .populate('bookingId', 'bookingId status estimatedCost')
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ success: true, sessions });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch owner sessions' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || (user.role !== 'OWNER' && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized: Owner access required' }, { status: 403 });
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

    // Verify station ownership
    const station = await Station.findOne({ _id: booking.stationId, ownerId: user._id });
    if (!station && user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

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

    booking.status = 'CHARGING';
    await booking.save();

    await Charger.findByIdAndUpdate(booking.chargerId, { status: 'OCCUPIED' });

    await Notification.create({
      userId: booking.userId,
      title: 'Charging Commenced',
      message: `Station operator has initiated your charge cycle at ${station?.name || 'station'}.`,
      type: 'CHARGER',
    });

    return NextResponse.json({ success: true, session }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to start session' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || (user.role !== 'OWNER' && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized: Owner access required' }, { status: 403 });
    }

    const { sessionId, status = 'COMPLETED', energyConsumedKwh, currentCost } = await req.json();

    if (!sessionId) {
      return NextResponse.json({ error: 'sessionId is required' }, { status: 400 });
    }

    await connectToDatabase();

    const session = await Session.findById(sessionId);
    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    session.status = status;
    session.endTime = new Date();
    if (energyConsumedKwh !== undefined) session.energyConsumedKwh = Number(energyConsumedKwh);
    if (currentCost !== undefined) session.currentCost = Number(currentCost);

    await session.save();

    // Release charger
    await Charger.findByIdAndUpdate(session.chargerId, { status: 'AVAILABLE' });

    // Complete booking
    await Booking.findByIdAndUpdate(session.bookingId, {
      status: 'COMPLETED',
      finalCost: session.currentCost || session.energyConsumedKwh * 18,
    });

    await Notification.create({
      userId: session.userId,
      title: 'Charging Completed',
      message: `Charging completed successfully! ${session.energyConsumedKwh.toFixed(1)} kWh delivered.`,
      type: 'CHARGER',
    });

    return NextResponse.json({ success: true, session });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to complete session' }, { status: 500 });
  }
}

