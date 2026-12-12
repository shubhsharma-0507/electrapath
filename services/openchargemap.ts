import { haversineKm, isValidCoordinate } from '@/lib/geo';

// OpenChargeMap (https://openchargemap.org/site/develop/api) - external discovery data.
// Provides locations/connectors/power. It does NOT provide live occupancy or queues,
// so these stations are shown as discovery-only (not bookable inside ElectraPath).
const OCM_BASE = process.env.OPENCHARGEMAP_BASE_URL || 'https://api.openchargemap.io/v3/poi';

export interface ExternalConnector {
  type: string; // normalised: CCS2 | Type 2 | CHAdeMO | GB/T | raw title
  rawTitle: string;
  powerKw: number | null;
  currentType: string | null; // AC / DC
  quantity: number | null;
}

export interface ExternalStation {
  _id: string; // "ocm-<id>"
  source: 'OPENCHARGEMAP';
  bookable: false;
  name: string;
  address: string;
  city: string;
  state: string;
  location: { type: 'Point'; coordinates: [number, number] }; // [lng, lat]
  operator: string;
  usageCost: string | null;
  numberOfPoints: number | null;
  statusText: string; // "Operational" | "Unknown" ...
  connectors: ExternalConnector[];
  maxPowerKw: number | null;
  lastUpdated: string | null;
  directDistanceKm: number;
}

export type ExternalStatus = 'OK' | 'NOT_CONFIGURED' | 'UNAVAILABLE';

export interface ExternalResult {
  status: ExternalStatus;
  message?: string;
  stations: ExternalStation[];
}

const cache = new Map<string, { at: number; data: ExternalStation[] }>();
const CACHE_MS = 5 * 60 * 1000;

export function normaliseConnector(title: string): string {
  const t = (title || '').toLowerCase();
  if (t.includes('ccs') || t.includes('combo')) return 'CCS2';
  if (t.includes('chademo')) return 'CHAdeMO';
  if (t.includes('gb/t') || t.includes('gbt')) return 'GB/T';
  if (t.includes('type 2') || t.includes('mennekes') || t.includes('iec 62196-2')) return 'Type 2';
  if (t.includes('tesla')) return 'Tesla Supercharger';
  return title || 'Unknown';
}

export function mapOcmPoi(poi: any, origin: { lat: number; lng: number }): ExternalStation | null {
  const a = poi?.AddressInfo;
  const lat = Number(a?.Latitude);
  const lng = Number(a?.Longitude);
  if (!poi?.ID || !isValidCoordinate(lat, lng)) return null;

  const connectors: ExternalConnector[] = (poi.Connections || []).map((c: any) => ({
    rawTitle: c?.ConnectionType?.Title || 'Unknown',
    type: normaliseConnector(c?.ConnectionType?.Title || ''),
    powerKw: typeof c?.PowerKW === 'number' ? c.PowerKW : null,
    currentType: c?.CurrentType?.Title || null,
    quantity: typeof c?.Quantity === 'number' ? c.Quantity : null,
  }));
  const powers = connectors.map((c) => c.powerKw).filter((p): p is number => typeof p === 'number');

  return {
    _id: `ocm-${poi.ID}`,
    source: 'OPENCHARGEMAP',
    bookable: false,
    name: a?.Title || 'Charging location',
    address: [a?.AddressLine1, a?.AddressLine2].filter(Boolean).join(', '),
    city: a?.Town || '',
    state: a?.StateOrProvince || '',
    location: { type: 'Point', coordinates: [lng, lat] },
    operator: poi.OperatorInfo?.Title || 'Unknown operator',
    usageCost: poi.UsageCost || null,
    numberOfPoints: typeof poi.NumberOfPoints === 'number' ? poi.NumberOfPoints : null,
    statusText: poi.StatusType?.Title || 'Status unknown',
    connectors,
    maxPowerKw: powers.length ? Math.max(...powers) : null,
    lastUpdated: poi.DateLastStatusUpdate || poi.DateLastVerified || null,
    directDistanceKm: Math.round(haversineKm(origin.lat, origin.lng, lat, lng) * 10) / 10,
  };
}

export async function fetchExternalStations(params: {
  lat: number;
  lng: number;
  radiusKm: number;
  connector?: string;
  minPowerKw?: number;
}): Promise<ExternalResult> {
  const apiKey = process.env.OPENCHARGEMAP_API_KEY;
  if (!apiKey) {
    return {
      status: 'NOT_CONFIGURED',
      message: 'External station data is not configured. Add OPENCHARGEMAP_API_KEY to .env.local.',
      stations: [],
    };
  }

  const { lat, lng, radiusKm, connector, minPowerKw } = params;
  const key = `${lat.toFixed(3)}|${lng.toFixed(3)}|${radiusKm}`;
  let stations: ExternalStation[];

  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) {
    stations = hit.data;
  } else {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10000);
    try {
      const qs = new URLSearchParams({
        output: 'json',
        latitude: String(lat),
        longitude: String(lng),
        distance: String(radiusKm),
        distanceunit: 'KM',
        countrycode: 'IN',
        maxresults: '60',
        compact: 'false',
        verbose: 'false',
      });
      const res = await fetch(`${OCM_BASE}?${qs}`, {
        headers: { 'X-API-Key': apiKey, 'User-Agent': 'ElectraPath/1.0' },
        signal: ctrl.signal,
        cache: 'no-store',
      });
      if (res.status === 401 || res.status === 403) {
        return { status: 'UNAVAILABLE', message: 'OpenChargeMap rejected the API key.', stations: [] };
      }
      if (res.status === 429) {
        return { status: 'UNAVAILABLE', message: 'OpenChargeMap rate limit reached. Try again shortly.', stations: [] };
      }
      if (!res.ok) throw new Error(`OCM ${res.status}`);
      const json = await res.json();
      stations = (Array.isArray(json) ? json : [])
        .map((p) => mapOcmPoi(p, { lat, lng }))
        .filter(Boolean) as ExternalStation[];
      cache.set(key, { at: Date.now(), data: stations });
      if (cache.size > 200) cache.delete(cache.keys().next().value as string);
    } catch {
      return { status: 'UNAVAILABLE', message: 'Live external station data temporarily unavailable.', stations: [] };
    } finally {
      clearTimeout(timer);
    }
  }

  let filtered = stations;
  if (connector) {
    filtered = filtered.filter((s) => s.connectors.some((c) => c.type === connector));
  }
  if (minPowerKw) {
    filtered = filtered.filter((s) => (s.maxPowerKw ?? 0) >= minPowerKw);
  }
  filtered = filtered
    .filter((s) => s.directDistanceKm <= radiusKm)
    .sort((a, b) => a.directDistanceKm - b.directDistanceKm);
  return { status: 'OK', stations: filtered };
}
