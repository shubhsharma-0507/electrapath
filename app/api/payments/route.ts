import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { Payment } from '@/models/Payment';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();

    const payments = await Payment.find({ userId: user._id })
      .populate({
        path: 'bookingId',
        select: 'bookingId startTime endTime estimatedCost finalCost stationId chargerId',
        populate: {
          path: 'stationId',
          select: 'name address city operator',
        },
      })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ success: true, payments });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch payments' }, { status: 500 });
  }
}

