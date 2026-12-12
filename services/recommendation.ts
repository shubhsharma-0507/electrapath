import { calculateBatteryReachability } from './reachability';
import { calculateChargerQueue } from './queue';
import { calculateChargerReliability } from './reliability';
import { IRecommendationScore, ConnectorType } from '@/types';

export async function scoreChargerForTrip(params: {
  station: any;
  charger: any;
  userLocation: [number, number]; // [lng, lat]
  destinationLocation?: [number, number];
  batteryCapacityKwh: number;
  currentBatteryPercent: number;
  vehicleEfficiencyKmPerKwh: number;
  preferredConnector?: ConnectorType | string;
  distanceKm: number;
  durationMinutes?: number;
  distanceSource?: 'ROUTED' | 'ESTIMATED';
}): Promise<IRecommendationScore> {
  const {
    station,
    charger,
    batteryCapacityKwh,
    currentBatteryPercent,
    vehicleEfficiencyKmPerKwh,
    preferredConnector,
    distanceKm,
    durationMinutes,
    distanceSource,
  } = params;

  // 1. Calculate Reachability
  const reachability = calculateBatteryReachability({
    batteryCapacityKwh,
    currentBatteryPercent,
    vehicleEfficiencyKmPerKwh,
    distanceKm,
    durationMinutes,
    distanceSource,
  });

  // 2. Calculate Queue & Wait
  const queue = await calculateChargerQueue(charger._id.toString(), charger.powerKw);

  // 3. Calculate Reliability
  const reliability = await calculateChargerReliability(charger._id.toString());

  // Scoring weights:
  let reachabilityScore = 0;
  if (reachability.safetyLevel === 'SAFE_TO_REACH') reachabilityScore = 25;
  else if (reachability.safetyLevel === 'REACHABLE_WITH_LOW_RESERVE') reachabilityScore = 15;
  else if (reachability.safetyLevel === 'HIGH_RISK') reachabilityScore = 5;
  else reachabilityScore = 0;

  // Queue Wait (max 20)
  let queueWaitScore = 20;
  if (queue.predictedWaitMinutes > 45) queueWaitScore = 2;
  else if (queue.predictedWaitMinutes > 30) queueWaitScore = 6;
  else if (queue.predictedWaitMinutes > 15) queueWaitScore = 12;
  else if (queue.predictedWaitMinutes > 0) queueWaitScore = 16;

  // Charging Speed (max 18)
  let speedScore = 10;
  if (charger.powerKw >= 150) speedScore = 18;
  else if (charger.powerKw >= 60) speedScore = 15;
  else if (charger.powerKw >= 22) speedScore = 12;

  // Reliability (max 15). With no operational history we use a neutral mid value so a
  // brand-new station is not punished, but the UI shows "Insufficient reliability data".
  let reliabilityScore = 8;
  if (reliability.scorePercent !== null) {
    reliabilityScore = Math.round((reliability.scorePercent / 100) * 15);
  }

  // Detour / Distance (max 13)
  let detourScore = 13;
  if (distanceKm > 50) detourScore = 4;
  else if (distanceKm > 25) detourScore = 8;
  else if (distanceKm > 10) detourScore = 11;

  // Connector Match (max 9)
  let connectorScore = 9;
  const compatible = !preferredConnector || charger.connectorType === preferredConnector;
  if (!compatible) {
    connectorScore = 0;
  }

  const totalScore = Math.min(
    100,
    reachabilityScore + queueWaitScore + speedScore + reliabilityScore + detourScore + connectorScore
  );

  const reasons: string[] = [];
  if (reachabilityScore >= 20) reasons.push(`Safe arrival expected (+${reachabilityScore})`);
  else if (reachabilityScore > 0) reasons.push(`Reachable with reserve warning (+${reachabilityScore})`);
  else reasons.push(`HIGH RISK: Battery insufficient for destination (-0)`);

  if (queueWaitScore >= 16) reasons.push(`No/low queue waiting (+${queueWaitScore})`);
  else reasons.push(`Predicted queue wait ${queue.predictedWaitMinutes} mins (+${queueWaitScore})`);

  if (speedScore >= 15) reasons.push(`Fast DC charger (${charger.powerKw} kW) (+${speedScore})`);
  if (reliability.hasSufficientData) {
    reasons.push(`High reliability score ${reliability.scorePercent}% (+${reliabilityScore})`);
  } else {
    reasons.push('Insufficient reliability data (neutral score used)');
  }
  if (detourScore >= 10) reasons.push(`Low route detour (${distanceKm} km) (+${detourScore})`);
  if (!compatible) reasons.unshift(`INCOMPATIBLE: connector is ${charger.connectorType}, your vehicle needs ${preferredConnector}`);
  if (distanceSource === 'ESTIMATED') reasons.push('Distance is an estimate (route service unavailable)');

  // Estimated charging duration for 30 kWh top-up
  const estimatedChargingMinutes = Math.round((30 / Math.max(charger.powerKw, 15)) * 60);

  // Estimated cost: 30 kWh * pricingPerKwh + fixedFee
  const estimatedCostInr = Math.round(30 * (charger.pricingPerKwh || 18) + (charger.fixedFee || 15));

  return {
    stationId: station._id.toString(),
    chargerId: charger._id.toString(),
    totalScore,
    breakdown: {
      reachability: reachabilityScore,
      queueWait: queueWaitScore,
      chargingSpeed: speedScore,
      reliability: reliabilityScore,
      detourDistance: detourScore,
      connectorMatch: connectorScore,
    },
    reasons,
    reachability,
    predictedWaitMinutes: queue.predictedWaitMinutes,
    estimatedChargingMinutes,
    estimatedCostInr,
    reliabilityScorePercent: reliability.scorePercent ?? null,
    compatible,
    eligible: compatible && reachability.safetyLevel !== 'NOT_RECOMMENDED',
  };
}
