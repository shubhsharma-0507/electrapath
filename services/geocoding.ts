import { isValidCoordinate } from '@/lib/geo';

// Nominatim (OpenStreetMap) geocoding. Usage policy: max 1 request/second,
// identifying User-Agent, cache results. https://operations.osmfoundation.org/policies/nominatim/
const NOMINATIM_BASE = process.env.NOMINATIM_BASE_URL || 'https://nominatim.openstreetmap.org';
const CONTACT = process.env.NOMINATIM_EMAIL || '';
const USER_AGENT = `ElectraPath/1.0 (EV charging platform${CONTACT ? `; ${CONTACT}` : ''})`;

export interface GeocodedPlace {
  label: string; // full display name
  shortLabel: string; // "Freeganj, Ujjain"
  lat: number;
  lng: number;
  address: string; // street / locality line
  city: string;
  state: string;
  postcode: string;
}

export class GeocodingError extends Error {}

const cache = new Map<string, { at: number; data: any }>();
const CACHE_MS = 10 * 60 * 1000;

// Serialise upstream calls and keep >= 1.1s between them (Nominatim policy)
let chain: Promise<unknown> = Promise.resolve();
let lastCallAt = 0;
function throttled<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(async () => {
    const wait = Math.max(0, lastCallAt + 1100 - Date.now());
    if (wait) await new Promise((r) => setTimeout(r, wait));
    lastCallAt = Date.now();
    return fn();
  });
  chain = run.catch(() => undefined);
  return run as Promise<T>;
}

async function nominatim(path: string): Promise<any> {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.data;

  const data = await throttled(async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 9000);
    try {
      const res = await fetch(`${NOMINATIM_BASE}${path}`, {
        headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en' },
        signal: ctrl.signal,
        cache: 'no-store',
      });
      if (res.status === 429) throw new GeocodingError('Location service is rate-limited. Please retry in a few seconds.');
      if (!res.ok) throw new GeocodingError(`Location service returned ${res.status}.`);
      return await res.json();
    } catch (e: any) {
      if (e instanceof GeocodingError) throw e;
      if (e?.name === 'AbortError') throw new GeocodingError('Location service timed out.');
      throw new GeocodingError('Location service is unreachable.');
    } finally {
      clearTimeout(timer);
    }
  });

  cache.set(path, { at: Date.now(), data });
  if (cache.size > 500) cache.delete(cache.keys().next().value as string);
  return data;
}

function mapPlace(r: any): GeocodedPlace | null {
  const lat = parseFloat(r?.lat);
  const lng = parseFloat(r?.lon);
  if (!isValidCoordinate(lat, lng)) return null;
  const a = r.address || {};
  const locality = a.suburb || a.neighbourhood || a.quarter || a.city_district || a.hamlet || '';
  const city =
    a.city || a.town || a.village || a.municipality || a.state_district || a.county || '';
  const street = [a.house_number, a.road].filter(Boolean).join(' ');
  const address = [street, locality].filter(Boolean).join(', ') || (r.name ?? '');
  const shortLabel = [r.name && r.name !== city ? r.name : locality, city, a.state]
    .filter((v, i, arr) => v && arr.indexOf(v) === i)
    .slice(0, 3)
    .join(', ');
  return {
    label: r.display_name || shortLabel,
    shortLabel: shortLabel || r.display_name,
    lat,
    lng,
    address,
    city,
    state: a.state || '',
    postcode: a.postcode || '',
  };
}

export async function searchPlaces(query: string): Promise<GeocodedPlace[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  const data = await nominatim(
    `/search?format=jsonv2&addressdetails=1&limit=6&countrycodes=in&q=${encodeURIComponent(q)}`
  );
  return (Array.isArray(data) ? data : []).map(mapPlace).filter(Boolean) as GeocodedPlace[];
}

export async function reversePlace(lat: number, lng: number): Promise<GeocodedPlace | null> {
  if (!isValidCoordinate(lat, lng)) throw new GeocodingError('Invalid coordinates.');
  // zoom 18 = building/street level, gives locality like "Freeganj"
  const data = await nominatim(
    `/reverse?format=jsonv2&addressdetails=1&zoom=18&lat=${lat.toFixed(6)}&lon=${lng.toFixed(6)}`
  );
  if (!data || data.error) return null;
  return mapPlace(data);
}
