import { connectToDatabase } from '@/lib/db';
import { Booking } from '@/models/Booking';
import { Session } from '@/models/Session';
import { Charger } from '@/models/Charger';

export interface IQueueInfo {
  chargerId: string;
  activeSessionsCount: number;
  upcomingBookingsCount: number;
  currentQueueLength: number;
  predictedWaitMinutes: number;
  estimatedAvailableTime: string | null;
}

export async function calculateChargerQueue(chargerId: string, powerKw: number): Promise<IQueueInfo> {
  await connectToDatabase();

  const now = new Date();

  // Find active charging sessions for this charger
  const activeSessions = await Session.find({
    chargerId,
    status: 'ACTIVE',
  });

  // Find upcoming confirmed/charging bookings within next 4 hours
  const upcomingBookings = await Booking.find({
    chargerId,
    status: { $in: ['CONFIRMED', 'UPCOMING', 'CHECKED_IN', 'CHARGING'] },
    endTime: { $gte: now },
  }).sort({ startTime: 1 });

  const activeCount = activeSessions.length;
  const upcomingCount = upcomingBookings.length;

  // Calculate estimated charging time per vehicle based on charger power
  // Average battery top-up needed ~ 30 kWh
  const avgChargingMinutes = Math.round((30 / Math.max(powerKw, 15)) * 60);

  // Total queue count
  const currentQueueLength = activeCount + upcomingCount;

  // Predicted wait time calculation
  const predictedWaitMinutes = currentQueueLength * avgChargingMinutes;

  let estimatedAvailableTime: string | null = null;
  if (predictedWaitMinutes > 0) {
    const availDate = new Date(now.getTime() + predictedWaitMinutes * 60000);
    estimatedAvailableTime = availDate.toISOString();
  }

  // Sync charger status in DB if needed
  const charger = await Charger.findById(chargerId);
  if (charger && charger.status !== 'MAINTENANCE' && charger.status !== 'OFFLINE') {
    const newStatus = activeCount > 0 || upcomingCount > 0 ? 'OCCUPIED' : 'AVAILABLE';
    if (charger.status !== newStatus || charger.currentQueueLength !== currentQueueLength) {
      charger.status = newStatus;
      charger.currentQueueLength = currentQueueLength;
      await charger.save();
    }
  }

  return {
    chargerId,
    activeSessionsCount: activeCount,
    upcomingBookingsCount: upcomingCount,
    currentQueueLength,
    predictedWaitMinutes,
    estimatedAvailableTime,
  };
}
