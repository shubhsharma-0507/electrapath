import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { Booking } from '@/models/Booking';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 403 });
    }

    await connectToDatabase();

    const bookings = await Booking.find()
      .populate('userId', 'name email')
      .populate('stationId', 'name city operator')
      .populate('chargerId', 'name connectorType powerKw')
      .populate('vehicleId', 'make vehicleModel')
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ success: true, bookings });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch platform bookings' }, { status: 500 });
  }
}

