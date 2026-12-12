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

    const ownerStations = await Station.find({ ownerId: user._id }).select('_id');
    const stationIds = ownerStations.map((s) => s._id);

    const bookings = await Booking.find({ stationId: { $in: stationIds } })
      .populate('userId', 'name email')
      .populate('stationId', 'name address city')
      .populate('chargerId', 'name connectorType powerKw')
      .populate('vehicleId', 'make vehicleModel batteryCapacityKwh')
      .sort({ startTime: -1 })
      .lean();

    return NextResponse.json({ success: true, bookings });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch owner bookings' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || (user.role !== 'OWNER' && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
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

    // Verify ownership of the station
    const station = await Station.findOne({ _id: booking.stationId, ownerId: user._id });
    if (!station && user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden: Station does not belong to owner' }, { status: 403 });
    }

    booking.status = status;
    await booking.save();

    return NextResponse.json({ success: true, booking });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update booking' }, { status: 500 });
  }
}

