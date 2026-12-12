import assert from 'node:assert/strict';

// ---- mock network ----
const calls: string[] = [];
(globalThis as any).fetch = async (url: string, init?: any) => {
  calls.push(url);
  const ok = (body: any) => ({ ok: true, status: 200, json: async () => body });
  if (url.includes('/search?')) {
    return ok([{
      lat: '23.1765', lon: '75.7885', name: 'Freeganj', display_name: 'Freeganj, Ujjain, Madhya Pradesh, India',
      address: { suburb: 'Freeganj', city: 'Ujjain', state: 'Madhya Pradesh', postcode: '456010' },
    }]);
  }
  if (url.includes('/table/v1/driving')) {
    return ok({ code: 'Ok', distances: [[0, 6200, null]], durations: [[0, 780, null]] });
  }
  if (url.includes('api.openchargemap.io')) {
    assert.equal(init.headers['X-API-Key'], 'test-key');
    return ok([
      { ID: 1, AddressInfo: { Title: 'Ujjain Hub', Latitude: 23.18, Longitude: 75.79, Town: 'Ujjain' },
        Connections: [{ ConnectionType: { Title: 'CCS (Type 2)' }, PowerKW: 60, Quantity: 2 }], StatusType: { Title: 'Operational' } },
      { ID: 2, AddressInfo: { Title: 'Far', Latitude: 23.6, Longitude: 76.1 }, Connections: [{ ConnectionType: { Title: 'Type 2 (Socket Only)' }, PowerKW: 7 }] },
      { ID: 3, AddressInfo: { Title: 'Bad coords', Latitude: 0, Longitude: 0 } },
    ]);
  }
  throw new Error('unexpected url ' + url);
};

(async () => {
  const { searchPlaces } = await import('../services/geocoding');
  const places = await searchPlaces('Freeganj Ujjain');
  assert.equal(places[0].city, 'Ujjain');
  assert.equal(places[0].lat, 23.1765);
  assert.ok(places[0].address.includes('Freeganj'));
  console.log('geocoding OK ->', places[0].shortLabel, places[0].lat, places[0].lng);

  const { getRouteMatrix } = await import('../services/routing');
  const m = await getRouteMatrix([75.7885, 23.1765], [[75.79, 23.18], [75.8, 23.2]]);
  assert.equal(m.legs[0].source, 'ROUTED');
  assert.equal(m.legs[0].distanceKm, 6.2);
  assert.equal(m.legs[0].durationMin, 13);
  assert.equal(m.legs[1].source, 'ESTIMATED'); // unresolved leg is labelled, never silent
  assert.equal(m.routingAvailable, false);
  console.log('routing OK (routed + labelled estimate fallback)');

  process.env.OPENCHARGEMAP_API_KEY = 'test-key';
  const { fetchExternalStations } = await import('../services/openchargemap');
  const ext = await fetchExternalStations({ lat: 23.1765, lng: 75.7885, radiusKm: 25 });
  assert.equal(ext.status, 'OK');
  assert.equal(ext.stations.length, 1); // far one outside radius, 0,0 dropped
  assert.equal(ext.stations[0].connectors[0].type, 'CCS2');
  assert.equal(ext.stations[0].bookable, false);
  const filtered = await fetchExternalStations({ lat: 23.1765, lng: 75.7885, radiusKm: 100, connector: 'Type 2' });
  assert.equal(filtered.stations.length, 1);
  assert.equal(filtered.stations[0].name, 'Far');
  console.log('OpenChargeMap mapping/filter OK');

  delete process.env.OPENCHARGEMAP_API_KEY;
  const none = await fetchExternalStations({ lat: 23, lng: 75, radiusKm: 5 });
  assert.equal(none.status, 'NOT_CONFIGURED');
  console.log('missing key -> NOT_CONFIGURED OK');

  const { calculateBatteryReachability } = await import('../services/reachability');
  const r = calculateBatteryReachability({ batteryCapacityKwh: 40, currentBatteryPercent: 30, vehicleEfficiencyKmPerKwh: 7, distanceKm: 70, distanceSource: 'ROUTED', durationMinutes: 90 });
  assert.equal(r.arrivalBatteryPercent, 5); // spec 7.4 example
  assert.equal(r.etaMinutes, 90);
  const bad = calculateBatteryReachability({ batteryCapacityKwh: 40, currentBatteryPercent: 30, vehicleEfficiencyKmPerKwh: 7, distanceKm: 84.1 });
  assert.equal(bad.safetyLevel, 'NOT_RECOMMENDED'); // needs 12.01 kWh > 12 available
  console.log('reachability OK (spec example 5%, never safe when energy short)');

  const { isValidCoordinate, isInIndia } = await import('../lib/geo');
  assert.ok(!isValidCoordinate(0, 0) && !isValidCoordinate(91, 10) && isValidCoordinate(23.1765, 75.7885));
  assert.ok(isInIndia(23.1765, 75.7885) && !isInIndia(51.5, -0.12));
  console.log('coordinate validation OK');
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
