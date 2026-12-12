import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { Station } from '@/models/Station';
import { Charger } from '@/models/Charger';

export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const city = searchParams.get('city');

    const filter: any = { verificationStatus: 'APPROVED' };
    if (city) filter.city = new RegExp(city, 'i');

    const stations = await Station.find(filter).lean();

    // Attach chargers to stations
    const stationsWithChargers = await Promise.all(
      stations.map(async (st) => {
        const chargers = await Charger.find({ stationId: st._id }).lean();
        return {
          ...st,
          _id: st._id.toString(),
          chargers: chargers.map((c) => ({ ...c, _id: c._id.toString(), stationId: c.stationId.toString() })),
        };
      })
    );

    return NextResponse.json({ stations: stationsWithChargers });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch stations' }, { status: 500 });
  }
}
