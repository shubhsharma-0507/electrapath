import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { Station } from '@/models/Station';
import { Charger } from '@/models/Charger';
import { getAuthUser } from '@/lib/auth';
import { notifyUser, audit } from '@/lib/notify';

const FORBIDDEN = { error: 'Forbidden. Admin authorization required.' };

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || user.role !== 'ADMIN') return NextResponse.json(FORBIDDEN, { status: 403 });

    await connectToDatabase();
    const stations = await Station.find()
      .populate('ownerId', 'name email')
      .sort({ createdAt: -1 })
      .lean();

    const chargers = await Charger.find().lean();
    const chargersByStation = new Map<string, any[]>();
    for (const c of chargers) {
      const k = c.stationId.toString();
      chargersByStation.set(k, [...(chargersByStation.get(k) || []), c]);
    }

    return NextResponse.json({
      stations: stations.map((s: any) => ({
        ...s,
        owner: s.ownerId && typeof s.ownerId === 'object' ? s.ownerId : null,
        ownerId: s.ownerId?._id ?? s.ownerId,
        chargerCount: (chargersByStation.get(s._id.toString()) || []).length,
        chargers: chargersByStation.get(s._id.toString()) || [],
      })),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch admin stations' }, { status: 500 });
  }
}

// Allowed transitions (server-side state machine)
const TRANSITIONS: Record<string, string[]> = {
  PENDING: ['APPROVED', 'REJECTED'],
  APPROVED: ['SUSPENDED'],
  REJECTED: ['APPROVED'],
  SUSPENDED: ['APPROVED'],
};

export async function PATCH(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || user.role !== 'ADMIN') return NextResponse.json(FORBIDDEN, { status: 403 });

    const { stationId, verificationStatus, reason } = await req.json();
    if (!stationId || !['APPROVED', 'REJECTED', 'SUSPENDED'].includes(verificationStatus)) {
      return NextResponse.json({ error: 'Valid stationId and verificationStatus are required' }, { status: 400 });
    }
    const cleanReason = typeof reason === 'string' ? reason.trim() : '';
    if ((verificationStatus === 'REJECTED' || verificationStatus === 'SUSPENDED') && cleanReason.length < 5) {
      return NextResponse.json({ error: 'Please give a reason (at least 5 characters).' }, { status: 400 });
    }

    await connectToDatabase();
    const station = await Station.findById(stationId);
    if (!station) return NextResponse.json({ error: 'Station not found' }, { status: 404 });

    const from = station.verificationStatus;
    if (!TRANSITIONS[from]?.includes(verificationStatus)) {
      return NextResponse.json({ error: `A ${from} station cannot be changed to ${verificationStatus}.` }, { status: 409 });
    }

    station.verificationStatus = verificationStatus;
    station.rejectionReason = verificationStatus === 'APPROVED' ? undefined : cleanReason;
    if (station.updateRequest) {
      station.updateRequest.status = verificationStatus === 'APPROVED' ? 'APPROVED' : 'REJECTED';
    }
    await station.save();

    await audit(user._id, `STATION_${verificationStatus}`, `${user.email} changed "${station.name}" ${from} -> ${verificationStatus}${cleanReason ? ` (${cleanReason})` : ''}`);
    if (station.ownerId) {
      const msg =
        verificationStatus === 'APPROVED'
          ? `${station.name} is approved and now visible to EV drivers.`
          : `${station.name} was ${verificationStatus.toLowerCase()}: ${cleanReason}`;
      await notifyUser(station.ownerId, `Station ${verificationStatus.toLowerCase()}`, msg, 'SYSTEM');
    }

    return NextResponse.json({ station });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update station status' }, { status: 500 });
  }
}
