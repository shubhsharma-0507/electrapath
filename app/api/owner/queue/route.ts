import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { Station } from '@/models/Station';
import { Booking } from '@/models/Booking';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || (user.role !== 'OWNER' && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized: Owner access required' }, { status: 403 });
    }

    await connectToDatabase();

    const ownerStations = await Station.find({ ownerId: user._id }).select('_id name');
    const stationIds = ownerStations.map((s) => s._id);

    // Active queue: upcoming, confirmed, checked_in, charging
    const queueBookings = await Booking.find({
      stationId: { $in: stationIds },
      status: { $in: ['CONFIRMED', 'UPCOMING', 'CHECKED_IN', 'CHARGING'] },
    })
      .populate('userId', 'name email')
      .populate('stationId', 'name address')
      .populate('chargerId', 'name connectorType powerKw status')
      .populate('vehicleId', 'make vehicleModel batteryCapacityKwh')
      .sort({ startTime: 1 })
      .lean();

    return NextResponse.json({ success: true, queue: queueBookings });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch queue' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || (user.role !== 'OWNER' && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized: Owner access required' }, { status: 403 });
    }

    const { bookingId, status } = await req.json();

    if (!bookingId || !status) {
      return NextResponse.json({ error: 'bookingId and status are required' }, { status: 400 });
    }

    await connectToDatabase();

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    booking.status = status;
    await booking.save();

    return NextResponse.json({ success: true, booking });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update queue entry' }, { status: 500 });
  }
}

