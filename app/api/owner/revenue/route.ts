import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { Station } from '@/models/Station';
import { Booking } from '@/models/Booking';
import { Payment } from '@/models/Payment';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || (user.role !== 'OWNER' && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized: Owner access required' }, { status: 403 });
    }

    await connectToDatabase();

    const stations = await Station.find({ ownerId: user._id }).lean();
    const stationIds = stations.map((s) => s._id);

    // Find all completed or confirmed bookings for owner's stations
    const bookings = await Booking.find({
      stationId: { $in: stationIds },
      status: { $in: ['COMPLETED', 'CONFIRMED', 'CHARGING'] },
    })
      .populate('userId', 'name email')
      .populate('stationId', 'name address')
      .populate('chargerId', 'name powerKw')
      .sort({ createdAt: -1 })
      .lean();

    // Get verified payments
    const bookingIds = bookings.map((b) => b._id);
    const payments = await Payment.find({
      bookingId: { $in: bookingIds },
      status: 'SUCCESS',
    })
      .sort({ createdAt: -1 })
      .lean();

    // Calculate actual revenue numbers from DB
    const totalGrossRevenue = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const platformFeeRate = 0.05; // 5% platform infrastructure fee
    const platformFee = Math.round(totalGrossRevenue * platformFeeRate);
    const netPayout = totalGrossRevenue - platformFee;

    // Calculate revenue breakdown by station
    const stationBreakdown: Record<string, { name: string; revenue: number; bookingsCount: number }> = {};
    stations.forEach((s) => {
      stationBreakdown[s._id.toString()] = { name: s.name, revenue: 0, bookingsCount: 0 };
    });

    bookings.forEach((b: any) => {
      const sId = b.stationId?._id?.toString() || b.stationId?.toString();
      if (sId && stationBreakdown[sId]) {
        stationBreakdown[sId].bookingsCount += 1;
        const amount = b.finalCost || b.estimatedCost || 0;
        stationBreakdown[sId].revenue += amount;
      }
    });

    return NextResponse.json({
      success: true,
      metrics: {
        totalGrossRevenue,
        platformFee,
        netPayout,
        totalTransactions: payments.length,
        completedBookingsCount: bookings.filter((b) => b.status === 'COMPLETED').length,
      },
      stationBreakdown: Object.values(stationBreakdown),
      transactions: payments.map((p: any) => {
        const relatedBooking = bookings.find((b) => b._id.toString() === p.bookingId.toString());
        return {
          _id: p._id,
          razorpayPaymentId: p.razorpayPaymentId,
          razorpayOrderId: p.razorpayOrderId,
          amount: p.amount,
          status: p.status,
          createdAt: p.createdAt,
          user: relatedBooking?.userId,
          station: relatedBooking?.stationId,
        };
      }),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch revenue analytics' }, { status: 500 });
  }
}

