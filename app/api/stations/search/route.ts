import { NextRequest, NextResponse } from 'next/server';
import { discoverAll } from '@/services/discovery';
import { isValidCoordinate } from '@/lib/geo';

// GET /api/stations/search?lat=&lng=&radiusKm=&connector=&minPowerKw=
// Public discovery (no battery needed): nearby approved ElectraPath stations + external OpenChargeMap stations.
export async function GET(req: NextRequest) {
  try {
    const sp = new URL(req.url).searchParams;
    const lat = parseFloat(sp.get('lat') || '');
    const lng = parseFloat(sp.get('lng') || '');
    if (!isValidCoordinate(lat, lng)) {
      return NextResponse.json({ error: 'Valid lat and lng are required' }, { status: 400 });
    }
    const radiusKm = Math.min(Math.max(parseFloat(sp.get('radiusKm') || '25') || 25, 1), 100);
    const connector = sp.get('connector') || undefined;
    const minPowerKw = parseFloat(sp.get('minPowerKw') || '') || undefined;

    const { internal, external } = await discoverAll({ lat, lng, radiusKm, connector, minPowerKw });

    return NextResponse.json({
      internal,
      external: external.stations,
      meta: {
        radiusKm,
        externalStatus: external.status,
        externalMessage: external.message || null,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Station search failed' }, { status: 500 });
  }
}
