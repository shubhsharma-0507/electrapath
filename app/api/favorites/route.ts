import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { User } from '@/models/User';
import { Station } from '@/models/Station';
import { Charger } from '@/models/Charger';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();

    const user = await User.findById(authUser._id).lean();
    if (!user || !user.favorites || user.favorites.length === 0) {
      return NextResponse.json({ success: true, favorites: [] });
    }

    const stations = await Station.find({
      _id: { $in: user.favorites },
      verificationStatus: 'APPROVED',
    }).lean();

    const stationsWithChargers = await Promise.all(
      stations.map(async (st: any) => {
        const chargers = await Charger.find({ stationId: st._id }).lean();
        return { ...st, chargers };
      })
    );

    return NextResponse.json({ success: true, favorites: stationsWithChargers });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch favorites' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { stationId } = await req.json();
    if (!stationId) {
      return NextResponse.json({ error: 'stationId is required' }, { status: 400 });
    }

    await connectToDatabase();

    const user = await User.findById(authUser._id);
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const favorites = user.favorites || [];
    const index = favorites.indexOf(stationId);
    let isFavorite = false;

    if (index > -1) {
      favorites.splice(index, 1);
      isFavorite = false;
    } else {
      favorites.push(stationId);
      isFavorite = true;
    }

    user.favorites = favorites;
    await user.save();

    return NextResponse.json({ success: true, isFavorite, favorites: user.favorites });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to toggle favorite' }, { status: 500 });
  }
}

