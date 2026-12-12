import { NextRequest, NextResponse } from 'next/server';
import { getRouteGeometry } from '@/services/routing';
import { isValidCoordinate } from '@/lib/geo';

// GET /api/routes?fromLat=&fromLng=&toLat=&toLng=
export async function GET(req: NextRequest) {
  const sp = new URL(req.url).searchParams;
  const fromLat = parseFloat(sp.get('fromLat') || '');
  const fromLng = parseFloat(sp.get('fromLng') || '');
  const toLat = parseFloat(sp.get('toLat') || '');
  const toLng = parseFloat(sp.get('toLng') || '');

  if (!isValidCoordinate(fromLat, fromLng) || !isValidCoordinate(toLat, toLng)) {
    return NextResponse.json({ error: 'Valid fromLat, fromLng, toLat, toLng are required' }, { status: 400 });
  }
  try {
    const route = await getRouteGeometry([fromLng, fromLat], [toLng, toLat]);
    return NextResponse.json({ route });
  } catch {
    // Spec 5.4: say clearly that route info is unavailable, never fabricate one
    return NextResponse.json(
      { error: 'Route information unavailable', unavailable: true },
      { status: 502 }
    );
  }
}
