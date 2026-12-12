import { NextRequest, NextResponse } from 'next/server';
import { searchPlaces, reversePlace, GeocodingError } from '@/services/geocoding';
import { isValidCoordinate } from '@/lib/geo';

// Very small in-memory per-IP limiter (use Redis/Upstash for multi-instance production)
const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 2000) hits.clear();
  return recent.length > 40;
}

export async function GET(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (limited(ip)) {
    return NextResponse.json({ error: 'Too many location requests. Please slow down.' }, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  try {
    const q = searchParams.get('q');
    if (q !== null) {
      if (q.trim().length > 120) return NextResponse.json({ error: 'Query too long' }, { status: 400 });
      const places = await searchPlaces(q);
      return NextResponse.json({ places });
    }

    const lat = parseFloat(searchParams.get('lat') || '');
    const lng = parseFloat(searchParams.get('lng') || '');
    if (!isValidCoordinate(lat, lng)) {
      return NextResponse.json({ error: 'Provide ?q=<place> or valid ?lat=&lng=' }, { status: 400 });
    }
    const place = await reversePlace(lat, lng);
    return NextResponse.json({ place });
  } catch (err: any) {
    const status = err instanceof GeocodingError ? 502 : 500;
    return NextResponse.json(
      { error: err.message || 'Location lookup failed', unavailable: true },
      { status }
    );
  }
}
