import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { Booking } from '@/models/Booking';
import { Payment } from '@/models/Payment';
import { Notification } from '@/models/Notification';
import { verifyRazorpaySignature } from '@/services/razorpay';
import { getAuthUser } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { bookingId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = await req.json();

    if (!bookingId || !razorpayOrderId) {
      return NextResponse.json({ error: 'bookingId and razorpayOrderId are required' }, { status: 400 });
    }

    // Verify Signature
    const isValid = verifyRazorpaySignature({
      orderId: razorpayOrderId,
      paymentId: razorpayPaymentId,
      signature: razorpaySignature,
    });

    if (!isValid) {
      return NextResponse.json({ error: 'Invalid payment signature verification' }, { status: 400 });
    }

    await connectToDatabase();

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    // Create Payment Record
    const payment = await Payment.create({
      bookingId: booking._id,
      userId: user._id,
      razorpayOrderId,
      razorpayPaymentId: razorpayPaymentId || `pay_${Date.now()}`,
      razorpaySignature,
      amount: booking.estimatedCost,
      currency: 'INR',
      status: 'SUCCESS',
    });

    // Update Booking Status Machine: PENDING_PAYMENT -> CONFIRMED -> UPCOMING
    booking.status = 'CONFIRMED';
    booking.paymentId = payment._id;
    await booking.save();

    // Create Real Notification (Section 18)
    await Notification.create({
      userId: user._id,
      title: 'Booking Confirmed!',
      message: `Your charging slot reservation (${booking.bookingId}) has been confirmed successfully.`,
      type: 'BOOKING',
    });

    return NextResponse.json({
      success: true,
      bookingStatus: booking.status,
      paymentId: payment._id.toString(),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Payment verification failed' }, { status: 500 });
  }
}
