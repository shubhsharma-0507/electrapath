import { haversineKm } from '@/lib/geo';

// OSRM routing. The public demo server is for light use only; set OSRM_BASE_URL
// to your own OSRM instance (or another provider) for production traffic.
const OSRM_BASE = process.env.OSRM_BASE_URL || 'https://router.project-osrm.org';

export interface RouteLeg {
  distanceKm: number;
  durationMin: number;
  /** ROUTED = real road route from the routing service; ESTIMATED = straight line x 1.25 fallback */
  source: 'ROUTED' | 'ESTIMATED';
}

async function osrm(path: string): Promise<any> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 9000);
  try {
    const res = await fetch(`${OSRM_BASE}${path}`, { signal: ctrl.signal, cache: 'no-store' });
    if (!res.ok) throw new Error(`OSRM ${res.status}`);
    const json = await res.json();
    if (json.code && json.code !== 'Ok') throw new Error(`OSRM ${json.code}`);
    return json;
  } finally {
    clearTimeout(timer);
  }
}

export function estimateLeg(from: [number, number], to: [number, number]): RouteLeg {
  const km = haversineKm(from[1], from[0], to[1], to[0]) * 1.25;
  return {
    distanceKm: Math.round(km * 10) / 10,
    durationMin: Math.round((km / 40) * 60), // 40 km/h average city/highway mix
    source: 'ESTIMATED',
  };
}

/**
 * Road distance + duration from one origin to many destinations in a single call.
 * Points are [lng, lat]. Any leg the router cannot resolve falls back to an
 * explicitly-labelled ESTIMATED leg so the UI can warn the user (never silent).
 */
export async function getRouteMatrix(
  origin: [number, number],
  destinations: [number, number][]
): Promise<{ legs: RouteLeg[]; routingAvailable: boolean }> {
  if (destinations.length === 0) return { legs: [], routingAvailable: true };

  const MAX = 90; // public OSRM limit is ~100 coordinates per request
  const legs: RouteLeg[] = [];
  let routingAvailable = true;

  for (let i = 0; i < destinations.length; i += MAX) {
    const chunk = destinations.slice(i, i + MAX);
    try {
      const coords = [origin, ...chunk].map((p) => `${p[0].toFixed(6)},${p[1].toFixed(6)}`).join(';');
      const json = await osrm(`/table/v1/driving/${coords}?sources=0&annotations=distance,duration`);
      const dist: (number | null)[] = json.distances?.[0] || [];
      const dur: (number | null)[] = json.durations?.[0] || [];
      chunk.forEach((dest, idx) => {
        const m = dist[idx + 1];
        const s = dur[idx + 1];
        if (typeof m === 'number' && typeof s === 'number') {
          legs.push({
            distanceKm: Math.round((m / 1000) * 10) / 10,
            durationMin: Math.max(1, Math.round(s / 60)),
            source: 'ROUTED',
          });
        } else {
          routingAvailable = false;
          legs.push(estimateLeg(origin, dest));
        }
      });
    } catch {
      routingAvailable = false;
      chunk.forEach((dest) => legs.push(estimateLeg(origin, dest)));
    }
  }
  return { legs, routingAvailable };
}

export interface RouteGeometry {
  distanceKm: number;
  durationMin: number;
  /** [lat, lng] pairs ready for Leaflet */
  path: [number, number][];
}

export async function getRouteGeometry(
  origin: [number, number],
  dest: [number, number]
): Promise<RouteGeometry> {
  const coords = `${origin[0].toFixed(6)},${origin[1].toFixed(6)};${dest[0].toFixed(6)},${dest[1].toFixed(6)}`;
  const json = await osrm(`/route/v1/driving/${coords}?overview=full&geometries=geojson`);
  const route = json.routes?.[0];
  if (!route) throw new Error('No route found');
  return {
    distanceKm: Math.round((route.distance / 1000) * 10) / 10,
    durationMin: Math.max(1, Math.round(route.duration / 60)),
    path: (route.geometry.coordinates as [number, number][]).map(([lng, lat]) => [lat, lng]),
  };
}
