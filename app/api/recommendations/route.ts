import { NextRequest, NextResponse } from 'next/server';
import { scoreChargerForTrip } from '@/services/recommendation';
import { calculateBatteryReachability } from '@/services/reachability';
import { getRouteMatrix } from '@/services/routing';
import { discoverAll } from '@/services/discovery';
import { isValidCoordinate } from '@/lib/geo';

const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // userLocation is [lng, lat]. There is deliberately NO default city: the caller
    // must send the user's real (GPS / searched / pinned) location.
    const loc = body.userLocation;
    if (!Array.isArray(loc) || !isValidCoordinate(loc[1], loc[0])) {
      return NextResponse.json(
        { error: 'A valid userLocation [longitude, latitude] is required. Search a place or use your current location.' },
        { status: 400 }
      );
    }
    const userLocation: [number, number] = [loc[0], loc[1]];

    const batteryCapacityKwh = num(body.batteryCapacityKwh, NaN);
    const currentBatteryPercent = num(body.currentBatteryPercent, NaN);
    const vehicleEfficiencyKmPerKwh = num(body.vehicleEfficiencyKmPerKwh, NaN);
    if (
      !(batteryCapacityKwh > 0 && batteryCapacityKwh <= 300) ||
      !(currentBatteryPercent >= 0 && currentBatteryPercent <= 100) ||
      !(vehicleEfficiencyKmPerKwh > 0 && vehicleEfficiencyKmPerKwh <= 20)
    ) {
      return NextResponse.json(
        { error: 'Valid batteryCapacityKwh, currentBatteryPercent (0-100) and vehicleEfficiencyKmPerKwh are required.' },
        { status: 400 }
      );
    }

    const radiusKm = Math.min(Math.max(num(body.radiusKm, 25), 1), 100);
    const preferredConnector: string | undefined = body.preferredConnector || undefined;
    const minPowerKw: number | undefined = body.minPowerKw > 0 ? Number(body.minPowerKw) : undefined;

    const { internal, external } = await discoverAll({
      lat: userLocation[1],
      lng: userLocation[0],
      radiusKm,
      // connector filter is applied to external; for internal we keep incompatible chargers
      // visible-but-flagged so users understand why they are not recommended (spec 8.2 step 5)
      minPowerKw,
    });

    // One routing call for every candidate (real road distance + duration)
    const internalPoints = internal.map((s) => s.location.coordinates as [number, number]);
    const externalFiltered = preferredConnector
      ? external.stations.filter((s) => s.connectors.some((c) => c.type === preferredConnector))
      : external.stations;
    const externalPoints = externalFiltered.map((s) => s.location.coordinates as [number, number]);
    const { legs, routingAvailable } = await getRouteMatrix(userLocation, [
      ...internalPoints,
      ...externalPoints,
    ]);
    const internalLegs = legs.slice(0, internal.length);
    const externalLegs = legs.slice(internal.length);

    const recommendations: any[] = [];
    for (let i = 0; i < internal.length; i++) {
      const station = internal[i];
      const leg = internalLegs[i];
      for (const charger of station.chargers) {
        // Rule 6: chargers under maintenance / offline are never offered
        if (charger.status === 'MAINTENANCE' || charger.status === 'OFFLINE') continue;
        const score = await scoreChargerForTrip({
          station,
          charger,
          userLocation,
          batteryCapacityKwh,
          currentBatteryPercent,
          vehicleEfficiencyKmPerKwh,
          preferredConnector,
          distanceKm: leg.distanceKm,
          durationMinutes: leg.durationMin,
          distanceSource: leg.source,
        });
        recommendations.push({ station, charger, ...score });
      }
    }

    // Eligible (compatible + reachable) first, then by score, then nearest
    recommendations.sort(
      (a, b) =>
        Number(b.eligible) - Number(a.eligible) ||
        b.totalScore - a.totalScore ||
        a.reachability.distanceKm - b.reachability.distanceKm
    );

    const externalStations = externalFiltered.map((s, i) => {
      const leg = externalLegs[i];
      const reachability = calculateBatteryReachability({
        batteryCapacityKwh,
        currentBatteryPercent,
        vehicleEfficiencyKmPerKwh,
        distanceKm: leg.distanceKm,
        durationMinutes: leg.durationMin,
        distanceSource: leg.source,
      });
      return { station: s, reachability };
    });
    externalStations.sort((a, b) => a.reachability.distanceKm - b.reachability.distanceKm);

    return NextResponse.json({
      recommendations,
      externalStations,
      meta: {
        userLocation,
        radiusKm,
        routingAvailable,
        externalStatus: external.status,
        externalMessage: external.message || null,
        internalCount: internal.length,
        externalCount: externalStations.length,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to calculate recommendations' }, { status: 500 });
  }
}
