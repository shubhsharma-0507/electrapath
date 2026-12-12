import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { Payment } from '@/models/Payment';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 403 });
    }

    await connectToDatabase();

    const payments = await Payment.find()
      .populate('userId', 'name email role')
      .populate({
        path: 'bookingId',
        select: 'bookingId startTime endTime estimatedCost finalCost stationId',
        populate: {
          path: 'stationId',
          select: 'name city operator',
        },
      })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ success: true, payments });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch platform payments' }, { status: 500 });
  }
}

