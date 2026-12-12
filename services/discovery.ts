import { connectToDatabase } from '@/lib/db';
import { Station } from '@/models/Station';
import { Charger } from '@/models/Charger';
import { haversineKm } from '@/lib/geo';
import { fetchExternalStations, ExternalResult } from './openchargemap';

export interface DiscoveryParams {
  lat: number;
  lng: number;
  radiusKm: number;
  connector?: string;
  minPowerKw?: number;
}

/** Approved, public ElectraPath stations within the radius (nearest first), with their chargers. */
export async function discoverInternalStations(p: DiscoveryParams) {
  await connectToDatabase();

  const stations = await Station.find({
    verificationStatus: 'APPROVED',
    isPublic: true,
    location: {
      $nearSphere: {
        $geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
        $maxDistance: p.radiusKm * 1000,
      },
    },
  })
    .limit(100)
    .lean();

  if (stations.length === 0) return [];

  const chargers = await Charger.find({ stationId: { $in: stations.map((s) => s._id) } }).lean();
  const byStation = new Map<string, any[]>();
  for (const c of chargers) {
    const k = c.stationId.toString();
    byStation.set(k, [...(byStation.get(k) || []), c]);
  }

  return stations
    .map((s) => {
      const list = (byStation.get(s._id.toString()) || []).filter(
        (c) =>
          (!p.connector || c.connectorType === p.connector) && (!p.minPowerKw || c.powerKw >= p.minPowerKw)
      );
      return {
        ...s,
        _id: s._id.toString(),
        ownerId: undefined, // never leak owner id to public search
        directDistanceKm:
          Math.round(
            haversineKm(p.lat, p.lng, s.location.coordinates[1], s.location.coordinates[0]) * 10
          ) / 10,
        chargers: list.map((c) => ({ ...c, _id: c._id.toString(), stationId: c.stationId.toString() })),
      };
    })
    .filter((s) => s.chargers.length > 0 || (!p.connector && !p.minPowerKw));
}

export async function discoverAll(p: DiscoveryParams): Promise<{
  internal: Awaited<ReturnType<typeof discoverInternalStations>>;
  external: ExternalResult;
}> {
  const [internal, external] = await Promise.all([
    discoverInternalStations(p),
    fetchExternalStations(p),
  ]);
  return { internal, external };
}
