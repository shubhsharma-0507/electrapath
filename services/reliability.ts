import { connectToDatabase } from '@/lib/db';
import { Booking } from '@/models/Booking';
import { Session } from '@/models/Session';

export interface IReliabilityInfo {
  scorePercent: number | null; // null if insufficient data
  statusText: string;
  totalSessions: number;
  completedSessions: number;
  cancelledSessions: number;
  completionRatePercent: number | null;
  hasSufficientData: boolean;
}

export async function calculateChargerReliability(chargerId: string): Promise<IReliabilityInfo> {
  await connectToDatabase();

  const totalBookings = await Booking.countDocuments({ chargerId });
  const completedBookings = await Booking.countDocuments({ chargerId, status: 'COMPLETED' });
  const cancelledBookings = await Booking.countDocuments({ chargerId, status: 'CANCELLED' });

  const totalSessions = await Session.countDocuments({ chargerId });
  const completedSessions = await Session.countDocuments({ chargerId, status: 'COMPLETED' });

  const sampleCount = Math.max(totalBookings, totalSessions);

  if (sampleCount < 3) {
    return {
      scorePercent: null,
      statusText: 'Insufficient data',
      totalSessions: sampleCount,
      completedSessions,
      cancelledSessions: cancelledBookings,
      completionRatePercent: null,
      hasSufficientData: false,
    };
  }

  // Score formula: (completed / total) * 100
  const completionRatePercent = Math.round((completedBookings / totalBookings) * 100);
  const scorePercent = Math.min(100, Math.max(40, completionRatePercent));

  let statusText = 'Excellent';
  if (scorePercent < 60) statusText = 'Low Reliability';
  else if (scorePercent < 80) statusText = 'Moderate Reliability';
  else if (scorePercent < 95) statusText = 'High Reliability';

  return {
    scorePercent,
    statusText,
    totalSessions: sampleCount,
    completedSessions,
    cancelledSessions: cancelledBookings,
    completionRatePercent,
    hasSufficientData: true,
  };
}
