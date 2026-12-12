import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { Session } from '@/models/Session';
import { Booking } from '@/models/Booking';
import { Charger } from '@/models/Charger';
import { Notification } from '@/models/Notification';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();

    const session = await Session.findById(id)
      .populate('stationId', 'name address city operator')
      .populate('chargerId', 'name connectorType powerKw pricingPerKwh status')
      .populate('vehicleId', 'make vehicleModel batteryCapacityKwh')
      .populate('bookingId', 'bookingId status estimatedCost')
      .lean();

    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, session });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch session' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { status, currentBatteryPercent, energyConsumedKwh, currentCost } = body;

    await connectToDatabase();

    const session = await Session.findById(id);
    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    if (currentBatteryPercent !== undefined) session.currentBatteryPercent = currentBatteryPercent;
    if (energyConsumedKwh !== undefined) session.energyConsumedKwh = energyConsumedKwh;
    if (currentCost !== undefined) session.currentCost = currentCost;

    if (status && status !== session.status) {
      session.status = status;
      if (status === 'COMPLETED' || status === 'CANCELLED') {
        session.endTime = new Date();

        // Release Charger back to AVAILABLE
        await Charger.findByIdAndUpdate(session.chargerId, { status: 'AVAILABLE' });

        // Update Booking status to COMPLETED
        await Booking.findByIdAndUpdate(session.bookingId, {
          status: 'COMPLETED',
          finalCost: session.currentCost || session.energyConsumedKwh * 18,
        });

        // Notify User
        await Notification.create({
          userId: session.userId,
          title: 'Charging Session Completed',
          message: `Your EV charging session has finished. Consumed ${session.energyConsumedKwh.toFixed(1)} kWh.`,
          type: 'CHARGER',
        });
      }
    }

    await session.save();

    return NextResponse.json({ success: true, session });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update session' }, { status: 500 });
  }
}

