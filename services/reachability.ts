import { IReachabilityResult, ReachabilitySafetyLevel } from '@/types';

// Calculate Haversine distance in kilometers between two lat/lng pairs
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const straightLineDistance = R * c;

  // Road factor multiplier to simulate actual route driving distance (approx 1.25x)
  return Math.round(straightLineDistance * 1.25 * 10) / 10;
}

export function calculateBatteryReachability(params: {
  batteryCapacityKwh: number;
  currentBatteryPercent: number;
  vehicleEfficiencyKmPerKwh: number;
  distanceKm: number;
  minDesiredReservePercent?: number;
  /** Real routed duration in minutes, when available (otherwise a 50 km/h average is assumed) */
  durationMinutes?: number;
  distanceSource?: 'ROUTED' | 'ESTIMATED';
}): IReachabilityResult {
  const {
    batteryCapacityKwh,
    currentBatteryPercent,
    vehicleEfficiencyKmPerKwh,
    distanceKm,
    minDesiredReservePercent = 15,
    durationMinutes,
    distanceSource,
  } = params;

  // Formula: Current Energy = batteryCapacity * batteryPercentage / 100
  const currentEnergyKwh = (batteryCapacityKwh * currentBatteryPercent) / 100;

  // Energy Required = actual route distance / vehicle efficiency
  const estimatedEnergyRequiredKwh = distanceKm / vehicleEfficiencyKmPerKwh;

  const remainingEnergyKwh = currentEnergyKwh - estimatedEnergyRequiredKwh;

  // Arrival Battery % = remaining energy / battery capacity * 100
  const arrivalBatteryPercent = Math.round((remainingEnergyKwh / batteryCapacityKwh) * 100);

  // ETA: real routed duration when we have it, otherwise a 50 km/h average
  const etaMinutes =
    typeof durationMinutes === 'number' ? Math.round(durationMinutes) : Math.round((distanceKm / 50) * 60);

  const assumptions = [
    `Battery: ${batteryCapacityKwh} kWh at ${currentBatteryPercent}% = ${Math.round(currentEnergyKwh * 10) / 10} kWh`,
    `Efficiency: ${vehicleEfficiencyKmPerKwh} km/kWh (constant, no traffic/AC/slope adjustment)`,
    `Minimum safe reserve: ${minDesiredReservePercent + 5}% on arrival`,
    distanceSource === 'ROUTED'
      ? 'Distance: real road route from the routing service'
      : distanceSource === 'ESTIMATED'
      ? 'Distance: ESTIMATE (straight line x 1.25) - routing service unavailable'
      : 'Distance: as supplied',
  ];
  const warning =
    distanceSource === 'ESTIMATED'
      ? 'Route service unavailable: distance is an estimate. Treat reachability with extra caution.'
      : 'Actual consumption varies with speed, traffic, load and weather. Reachability is never guaranteed.';

  let safetyLevel: ReachabilitySafetyLevel;
  let safetyMessage: string;

  if (remainingEnergyKwh < 0) {
    // Energy required exceeds available energy: can never be marked reachable/safe
    safetyLevel = 'NOT_RECOMMENDED';
    safetyMessage = `Cannot reach this charger: it needs about ${Math.round(estimatedEnergyRequiredKwh * 10) / 10} kWh but only ${Math.round(currentEnergyKwh * 10) / 10} kWh is available.`;
  } else if (arrivalBatteryPercent >= minDesiredReservePercent + 5) {
    safetyLevel = 'SAFE_TO_REACH';
    safetyMessage = `Safe arrival expected with ${arrivalBatteryPercent}% battery remaining (${Math.round(remainingEnergyKwh)} kWh reserve).`;
  } else if (arrivalBatteryPercent >= 10) {
    safetyLevel = 'REACHABLE_WITH_LOW_RESERVE';
    safetyMessage = `Reachable with low reserve (${arrivalBatteryPercent}% battery on arrival). Drive economically.`;
  } else if (arrivalBatteryPercent >= 0) {
    safetyLevel = 'HIGH_RISK';
    safetyMessage = `High risk! Only ${arrivalBatteryPercent}% estimated battery on arrival. Extremely low safety buffer.`;
  } else {
    safetyLevel = 'NOT_RECOMMENDED';
    safetyMessage = `Cannot reach charger safely! Estimated arrival battery is -${Math.abs(arrivalBatteryPercent)}%. Battery will deplete before arrival.`;
  }

  return {
    currentEnergyKwh: Math.round(currentEnergyKwh * 10) / 10,
    estimatedEnergyRequiredKwh: Math.round(estimatedEnergyRequiredKwh * 10) / 10,
    remainingEnergyKwh: Math.round(remainingEnergyKwh * 10) / 10,
    arrivalBatteryPercent,
    safetyLevel,
    distanceKm,
    etaMinutes,
    safetyMessage,
    distanceSource,
    assumptions,
    warning,
  };
}
