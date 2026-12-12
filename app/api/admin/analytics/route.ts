import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { User } from '@/models/User';
import { Station } from '@/models/Station';
import { Charger } from '@/models/Charger';
import { Booking } from '@/models/Booking';
import { Payment } from '@/models/Payment';
import { Session } from '@/models/Session';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 403 });
    }

    await connectToDatabase();

    const [users, stations, chargers, bookings, payments, sessions] = await Promise.all([
      User.find().select('role createdAt').lean(),
      Station.find().select('verificationStatus city rating createdAt').lean(),
      Charger.find().select('status powerKw connectorType').lean(),
      Booking.find().select('status estimatedCost finalCost createdAt').lean(),
      Payment.find({ status: 'SUCCESS' }).select('amount createdAt').lean(),
      Session.find().select('energyConsumedKwh status').lean(),
    ]);

    const totalDrivers = users.filter((u) => u.role === 'USER').length;
    const totalOwners = users.filter((u) => u.role === 'OWNER').length;
    const totalAdmins = users.filter((u) => u.role === 'ADMIN').length;

    const approvedStations = stations.filter((s) => s.verificationStatus === 'APPROVED').length;
    const pendingStations = stations.filter((s) => s.verificationStatus === 'PENDING').length;
    const rejectedStations = stations.filter((s) => s.verificationStatus === 'REJECTED').length;

    const availableChargers = chargers.filter((c) => c.status === 'AVAILABLE').length;
    const occupiedChargers = chargers.filter((c) => c.status === 'OCCUPIED').length;
    const maintenanceChargers = chargers.filter((c) => c.status === 'MAINTENANCE' || c.status === 'OFFLINE').length;

    const grossTransactionValue = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const platformRevenue = Math.round(grossTransactionValue * 0.05); // 5% fee

    const totalEnergyKwh = sessions.reduce((sum, s) => sum + (s.energyConsumedKwh || 0), 0);

    return NextResponse.json({
      success: true,
      metrics: {
        totalUsers: users.length,
        totalDrivers,
        totalOwners,
        totalAdmins,
        totalStations: stations.length,
        approvedStations,
        pendingStations,
        rejectedStations,
        totalChargers: chargers.length,
        availableChargers,
        occupiedChargers,
        maintenanceChargers,
        totalBookings: bookings.length,
        completedBookings: bookings.filter((b) => b.status === 'COMPLETED').length,
        activeBookings: bookings.filter((b) => ['CONFIRMED', 'UPCOMING', 'CHARGING'].includes(b.status)).length,
        cancelledBookings: bookings.filter((b) => b.status === 'CANCELLED').length,
        grossTransactionValue,
        platformRevenue,
        totalEnergyKwh: Math.round(totalEnergyKwh * 10) / 10,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch platform analytics' }, { status: 500 });
  }
}

