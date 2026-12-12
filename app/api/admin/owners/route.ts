import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { User } from '@/models/User';
import { Station } from '@/models/Station';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 403 });
    }

    await connectToDatabase();

    const owners = await User.find({ role: 'OWNER' }).select('-passwordHash').sort({ createdAt: -1 }).lean();

    const ownersWithStations = await Promise.all(
      owners.map(async (o: any) => {
        const stations = await Station.find({ ownerId: o._id }).select('name verificationStatus city rating').lean();
        return {
          ...o,
          stations,
          stationCount: stations.length,
        };
      })
    );

    return NextResponse.json({ success: true, owners: ownersWithStations });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch owners' }, { status: 500 });
  }
}

