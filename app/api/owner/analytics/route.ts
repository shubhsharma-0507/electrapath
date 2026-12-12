import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { Station } from '@/models/Station';
import { Charger } from '@/models/Charger';
import { Booking } from '@/models/Booking';
import { Session } from '@/models/Session';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || (user.role !== 'OWNER' && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized: Owner access required' }, { status: 403 });
    }

    await connectToDatabase();

    const stations = await Station.find({ ownerId: user._id }).select('_id name');
    const stationIds = stations.map((s) => s._id);

    const chargers = await Charger.find({ stationId: { $in: stationIds } }).lean();
    const bookings = await Booking.find({ stationId: { $in: stationIds } }).lean();
    const sessions = await Session.find({ stationId: { $in: stationIds } }).lean();

    const totalChargers = chargers.length;
    const availableCount = chargers.filter((c) => c.status === 'AVAILABLE').length;
    const occupiedCount = chargers.filter((c) => c.status === 'OCCUPIED').length;
    const maintenanceCount = chargers.filter((c) => c.status === 'MAINTENANCE' || c.status === 'OFFLINE').length;

    const totalBookings = bookings.length;
    const completedBookings = bookings.filter((b) => b.status === 'COMPLETED').length;
    const cancelledBookings = bookings.filter((b) => b.status === 'CANCELLED').length;
    const activeBookings = bookings.filter((b) => ['CONFIRMED', 'UPCOMING', 'CHARGING'].includes(b.status)).length;

    const totalEnergyDeliveredKwh = sessions.reduce((sum, s) => sum + (s.energyConsumedKwh || 0), 0);
    const averageSessionMinutes =
      sessions.length > 0
        ? Math.round(
            sessions.reduce((sum, s) => {
              if (s.endTime && s.startTime) {
                return sum + (new Date(s.endTime).getTime() - new Date(s.startTime).getTime()) / 60000;
              }
              return sum + 30;
            }, 0) / sessions.length
          )
        : 0;

    const utilizationPercent =
      totalChargers > 0
        ? Math.min(100, Math.round(((occupiedCount + completedBookings * 0.1) / Math.max(1, totalChargers)) * 100))
        : 0;

    return NextResponse.json({
      success: true,
      analytics: {
        totalStations: stations.length,
        totalChargers,
        availableCount,
        occupiedCount,
        maintenanceCount,
        totalBookings,
        completedBookings,
        cancelledBookings,
        activeBookings,
        totalEnergyDeliveredKwh: Math.round(totalEnergyDeliveredKwh * 10) / 10,
        averageSessionMinutes,
        utilizationPercent,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch analytics' }, { status: 500 });
  }
}

