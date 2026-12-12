'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useAuth } from '@/context/AuthContext';
import { PlaceSearch, PickedPlace } from '@/components/map/PlaceSearch';
import { directionsLink } from '@/lib/geo';
import {
  Award,
  Filter,
  ArrowRight,
  AlertTriangle,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  RefreshCw,
  Zap,
  Info,
} from 'lucide-react';

const ChargerMap = dynamic(() => import('@/components/map/ChargerMap'), {
  ssr: false,
  loading: () => <div className="h-[520px] rounded-3xl bg-slate-100 dark:bg-slate-800 animate-pulse" />,
});

const STORAGE_KEY = 'electrapath_search_place';

const SAFETY_STYLE: Record<string, string> = {
  SAFE_TO_REACH: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  REACHABLE_WITH_LOW_RESERVE: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  HIGH_RISK: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300',
  NOT_RECOMMENDED: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
};
const SAFETY_LABEL: Record<string, string> = {
  SAFE_TO_REACH: 'SAFE TO REACH',
  REACHABLE_WITH_LOW_RESERVE: 'REACHABLE - LOW RESERVE',
  HIGH_RISK: 'HIGH RISK',
  NOT_RECOMMENDED: 'NOT RECOMMENDED',
};

const selectCls =
  'w-full px-3 py-2 text-xs rounded-xl bg-slate-100 dark:bg-slate-800 border-0 outline-none text-slate-900 dark:text-white';

function SafetyBadge({ level }: { level: string }) {
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${SAFETY_STYLE[level] || ''}`}>
      {SAFETY_LABEL[level] || level}
    </span>
  );
}

export default function FindChargerPage() {
  const { token } = useAuth();

  // Search area (user's real location - no hardcoded city)
  const [place, setPlace] = useState<PickedPlace | null>(null);
  const [radiusKm, setRadiusKm] = useState(25);

  // Vehicle / battery
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [batteryPercent, setBatteryPercent] = useState(50);
  const [batteryCapacity, setBatteryCapacity] = useState(40);
  const [efficiency, setEfficiency] = useState(6);
  const [connector, setConnector] = useState('CCS2');
  const [minPower, setMinPower] = useState(0);

  // Results
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [externalStations, setExternalStations] = useState<any[]>([]);
  const [meta, setMeta] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);
  const [tab, setTab] = useState<'internal' | 'external'>('internal');

  // Selection + route
  const [selected, setSelected] = useState<{ id: string; kind: 'internal' | 'external' } | null>(null);
  const [route, setRoute] = useState<[number, number][] | null>(null);
  const [routeMsg, setRouteMsg] = useState('');

  // Restore last searched place
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setPlace(JSON.parse(saved));
    } catch {}
  }, []);

  // Load the user's saved vehicles (optional - guests can type values)
  useEffect(() => {
    if (!token) return;
    fetch('/api/vehicles', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : { vehicles: [] }))
      .then((d) => setVehicles(d.vehicles || []))
      .catch(() => {});
  }, [token]);

  const applyVehicle = (id: string) => {
    const v = vehicles.find((x) => x._id === id);
    if (!v) return;
    setBatteryCapacity(v.batteryCapacityKwh);
    setEfficiency(v.vehicleEfficiencyKmPerKwh);
    if (v.connectorTypes?.[0]) setConnector(v.connectorTypes[0]);
    // Battery % is deliberately NOT copied: it must be re-entered for every journey (spec 4.3)
  };

  const runSearch = useCallback(
    async (p: PickedPlace | null = place) => {
      if (!p) {
        setError('Search an area or tap "My location" first.');
        return;
      }
      setLoading(true);
      setError('');
      setSelected(null);
      setRoute(null);
      setRouteMsg('');
      try {
        const res = await fetch('/api/recommendations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userLocation: [p.lng, p.lat],
            radiusKm,
            batteryCapacityKwh: batteryCapacity,
            currentBatteryPercent: batteryPercent,
            vehicleEfficiencyKmPerKwh: efficiency,
            preferredConnector: connector || undefined,
            minPowerKw: minPower || undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Search failed');
        setRecommendations(data.recommendations || []);
        setExternalStations(data.externalStations || []);
        setMeta(data.meta);
        setSearched(true);
        if ((data.recommendations || []).length) {
          setTab('internal');
          setSelected({ id: data.recommendations[0].station._id, kind: 'internal' });
        } else if ((data.externalStations || []).length) {
          setTab('external');
        }
      } catch (e: any) {
        setError(e.message || 'Could not search for chargers. Please retry.');
      } finally {
        setLoading(false);
      }
    },
    [place, radiusKm, batteryCapacity, batteryPercent, efficiency, connector, minPower]
  );

  const handlePlace = (p: PickedPlace) => {
    setPlace(p);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    } catch {}
    runSearch(p);
  };

  // Draw the real road route for the selected station
  useEffect(() => {
    if (!selected || !place) {
      setRoute(null);
      return;
    }
    const st =
      selected.kind === 'internal'
        ? recommendations.find((r) => r.station._id === selected.id)?.station
        : externalStations.find((x) => x.station._id === selected.id)?.station;
    if (!st) return;
    const [lng, lat] = st.location.coordinates;
    let cancelled = false;
    setRouteMsg('');
    fetch(`/api/routes?fromLat=${place.lat}&fromLng=${place.lng}&toLat=${lat}&toLng=${lng}`)
      .then(async (r) => {
        const d = await r.json();
        if (cancelled) return;
        if (!r.ok) {
          setRoute(null);
          setRouteMsg('Route information unavailable right now.');
        } else {
          setRoute(d.route.path);
        }
      })
      .catch(() => !cancelled && setRouteMsg('Route information unavailable right now.'));
    return () => {
      cancelled = true;
    };
  }, [selected, place, recommendations, externalStations]);

  const mapInternal = useMemo(() => {
    const seen = new Set<string>();
    return recommendations.map((r) => r.station).filter((s) => !seen.has(s._id) && seen.add(s._id));
  }, [recommendations]);
  const mapExternal = useMemo(() => externalStations.map((x) => x.station), [externalStations]);

  const onMapSelect = (id: string, kind: 'internal' | 'external') => {
    setSelected({ id, kind });
    setTab(kind);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-6">
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">Find My Charger</h1>
        <p className="text-xs text-slate-500 mt-1">
          Search any area, see real charging stations around it, and check if your battery can reach them.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Parameters */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-5">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-500" /> Where are you?
          </h3>
          <PlaceSearch onSelect={handlePlace} initialText={place?.shortLabel || ''} key={place ? 'p' : 'n'} />
          {place && (
            <p className="text-[11px] text-slate-500 -mt-2">
              Searching around <b>{place.shortLabel || place.label}</b>
              <span className="font-mono"> ({place.lat.toFixed(4)}, {place.lng.toFixed(4)})</span>
            </p>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Search radius</label>
            <select value={radiusKm} onChange={(e) => setRadiusKm(Number(e.target.value))} className={selectCls}>
              {[5, 10, 25, 50, 100].map((r) => (
                <option key={r} value={r}>{r} km</option>
              ))}
            </select>
          </div>

          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Filter className="w-4 h-4 text-emerald-500" /> Vehicle & battery
          </h3>

          {vehicles.length > 0 && (
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">My vehicle</label>
              <select defaultValue="" onChange={(e) => applyVehicle(e.target.value)} className={selectCls}>
                <option value="" disabled>Choose a saved vehicle</option>
                {vehicles.map((v) => (
                  <option key={v._id} value={v._id}>{v.make} {v.vehicleModel}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Current battery ({batteryPercent}%) - update for every trip
            </label>
            <input type="range" min="1" max="100" value={batteryPercent} onChange={(e) => setBatteryPercent(parseInt(e.target.value))} className="w-full accent-emerald-500" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Battery capacity ({batteryCapacity} kWh)</label>
            <input type="range" min="10" max="120" step="0.5" value={batteryCapacity} onChange={(e) => setBatteryCapacity(parseFloat(e.target.value))} className="w-full accent-emerald-500" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Efficiency ({efficiency} km/kWh)</label>
            <input type="range" min="2" max="12" step="0.1" value={efficiency} onChange={(e) => setEfficiency(parseFloat(e.target.value))} className="w-full accent-emerald-500" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Connector</label>
              <select value={connector} onChange={(e) => setConnector(e.target.value)} className={selectCls}>
                <option value="CCS2">CCS2 (DC Fast)</option>
                <option value="Type 2">Type 2 (AC)</option>
                <option value="CHAdeMO">CHAdeMO</option>
                <option value="GB/T">GB/T</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Min power</label>
              <select value={minPower} onChange={(e) => setMinPower(Number(e.target.value))} className={selectCls}>
                <option value={0}>Any</option>
                <option value={7}>7 kW+</option>
                <option value={22}>22 kW+</option>
                <option value={50}>50 kW+</option>
                <option value={100}>100 kW+</option>
              </select>
            </div>
          </div>

          <button
            onClick={() => runSearch()}
            disabled={loading}
            className="w-full py-3 rounded-xl font-bold text-xs text-white bg-gradient-to-r from-emerald-500 to-teal-600 shadow-md disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            {loading ? 'Searching...' : 'Search chargers'}
          </button>
        </div>

        {/* Map + results */}
        <div className="lg:col-span-8 space-y-6">
          {error && (
            <div role="alert" className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
              <span className="flex items-center gap-2"><AlertTriangle className="w-4 h-4 flex-shrink-0" /> {error}</span>
              {place && <button onClick={() => runSearch()} className="font-bold underline whitespace-nowrap">Retry</button>}
            </div>
          )}

          <ChargerMap
            userLocation={place}
            internal={mapInternal}
            external={mapExternal}
            selectedId={selected?.id}
            onSelect={onMapSelect}
            route={route}
            radiusKm={searched ? radiusKm : undefined}
          />
          {routeMsg && <p className="text-[11px] text-amber-600 flex items-center gap-1"><Info className="w-3 h-3" /> {routeMsg}</p>}

          {!place && (
            <div className="p-8 text-center text-slate-500 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-sm">
              Enter your area (for example <b>Freeganj, Ujjain</b>) or tap <b>My location</b> to find chargers near you.
            </div>
          )}

          {meta && (
            <>
              {meta.routingAvailable === false && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  Route service unavailable: some distances are straight-line estimates (x1.25). Battery results are less reliable.
                </div>
              )}
              {meta.externalStatus !== 'OK' && meta.externalMessage && (
                <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-2">
                  <Info className="w-4 h-4 flex-shrink-0" /> {meta.externalMessage}
                </div>
              )}

              <div className="flex gap-2">
                <button onClick={() => setTab('internal')} className={`px-4 py-2 rounded-xl text-xs font-bold ${tab === 'internal' ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'}`}>
                  ElectraPath - bookable ({recommendations.length})
                </button>
                <button onClick={() => setTab('external')} className={`px-4 py-2 rounded-xl text-xs font-bold ${tab === 'external' ? 'bg-blue-600 text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'}`}>
                  Other stations ({externalStations.length})
                </button>
              </div>
            </>
          )}

          {/* ElectraPath (internal) results */}
          {searched && tab === 'internal' && (
            <div className="space-y-4">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-emerald-500" /> Ranked recommendations
              </h3>
              {recommendations.length === 0 ? (
                <div className="p-8 text-center text-slate-500 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-sm">
                  No ElectraPath stations within {radiusKm} km yet. Try a larger radius{externalStations.length ? ' or check "Other stations"' : ''}.
                </div>
              ) : (
                recommendations.map((rec, idx) => {
                  const isSel = selected?.kind === 'internal' && selected.id === rec.station._id;
                  const best = idx === 0 && rec.eligible;
                  return (
                    <div
                      key={`${rec.station._id}-${rec.charger._id}`}
                      onClick={() => setSelected({ id: rec.station._id, kind: 'internal' })}
                      className={`p-6 rounded-3xl border transition-all cursor-pointer bg-white dark:bg-slate-900 ${isSel ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-xl' : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'} ${!rec.eligible ? 'opacity-75' : ''}`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {best && <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500 text-white">BEST CHARGER FOR YOU</span>}
                            <SafetyBadge level={rec.reachability.safetyLevel} />
                            {!rec.compatible && <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800">CONNECTOR MISMATCH</span>}
                            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Score {rec.totalScore}/100</span>
                          </div>
                          <h4 className="font-extrabold text-lg text-slate-900 dark:text-white">{rec.station.name} - {rec.charger.name}</h4>
                          <p className="text-xs text-slate-500">
                            {rec.station.address}, {rec.station.city} - {rec.charger.connectorType} ({rec.charger.powerKw} kW)
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xl font-black text-slate-900 dark:text-white">Rs {rec.estimatedCostInr}</p>
                          <p className="text-[11px] text-slate-400">est. 30 kWh top-up (about {rec.estimatedChargingMinutes} min)</p>
                        </div>
                      </div>

                      <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl">
                          <p className="text-slate-400">Arrival battery</p>
                          <p className="font-bold text-slate-900 dark:text-white">{rec.reachability.arrivalBatteryPercent}%</p>
                        </div>
                        <div className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl">
                          <p className="text-slate-400">{rec.reachability.distanceSource === 'ROUTED' ? 'Road distance' : 'Distance (estimate)'}</p>
                          <p className="font-bold text-slate-900 dark:text-white">{rec.reachability.distanceKm} km - {rec.reachability.etaMinutes} min</p>
                        </div>
                        <div className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl">
                          <p className="text-slate-400">Queue wait (from bookings)</p>
                          <p className="font-bold text-slate-900 dark:text-white">{rec.predictedWaitMinutes} min</p>
                        </div>
                        <div className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl">
                          <p className="text-slate-400">Reliability</p>
                          <p className="font-bold text-slate-900 dark:text-white">
                            {rec.reliabilityScorePercent === null ? 'Insufficient data' : `${rec.reliabilityScorePercent}%`}
                          </p>
                        </div>
                      </div>

                      <p className="mt-3 text-[11px] text-slate-500">{rec.reachability.safetyMessage}</p>
                      <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-500">
                        {rec.reasons.map((r: string, i: number) => (
                          <span key={i} className="bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg font-medium">{r}</span>
                        ))}
                      </div>
                      {rec.reachability.warning && (
                        <p className="mt-2 text-[10px] text-slate-400 flex items-start gap-1"><Info className="w-3 h-3 mt-0.5 flex-shrink-0" /> {rec.reachability.warning}</p>
                      )}

                      <div className="mt-4 flex justify-end">
                        <Link
                          href={`/stations/${rec.station._id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="px-5 py-2.5 rounded-xl font-bold text-xs text-white bg-gradient-to-r from-emerald-500 to-teal-600 shadow-md flex items-center gap-1.5"
                        >
                          <span>View & reserve slot</span> <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* External (OpenChargeMap) results */}
          {searched && tab === 'external' && (
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-[11px] text-blue-800 dark:text-blue-300 flex items-start gap-2">
                <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                These stations come from OpenChargeMap. Live availability and queues are not tracked for them and they cannot be reserved here - call ahead or use the operator's app.
              </div>
              {externalStations.length === 0 ? (
                <div className="p-8 text-center text-slate-500 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-sm">
                  {meta?.externalStatus === 'OK' ? `No other charging stations found within ${radiusKm} km.` : 'External station data is unavailable right now.'}
                </div>
              ) : (
                externalStations.map(({ station: st, reachability }) => {
                  const isSel = selected?.kind === 'external' && selected.id === st._id;
                  const [lng, lat] = st.location.coordinates;
                  return (
                    <div
                      key={st._id}
                      onClick={() => setSelected({ id: st._id, kind: 'external' })}
                      className={`p-5 rounded-3xl border cursor-pointer bg-white dark:bg-slate-900 ${isSel ? 'border-blue-500 ring-2 ring-blue-500/20 shadow-xl' : 'border-slate-200 dark:border-slate-800'}`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <SafetyBadge level={reachability.safetyLevel} />
                            <span className="text-[10px] font-bold text-slate-400">{st.statusText}</span>
                          </div>
                          <h4 className="font-extrabold text-base text-slate-900 dark:text-white">{st.name}</h4>
                          <p className="text-xs text-slate-500">{[st.address, st.city, st.state].filter(Boolean).join(', ') || 'Address not listed'}</p>
                          <p className="text-[11px] text-slate-400">Operator: {st.operator}{st.usageCost ? ` - ${st.usageCost}` : ''}</p>
                        </div>
                        <div className="text-right text-xs">
                          <p className="font-black text-slate-900 dark:text-white">{reachability.distanceKm} km - {reachability.etaMinutes} min</p>
                          <p className="text-slate-400">arrive with {reachability.arrivalBatteryPercent}%</p>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                        {st.connectors.map((c: any, i: number) => (
                          <span key={i} className="bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg font-medium text-slate-600 dark:text-slate-300">
                            {c.type}{c.powerKw ? ` - ${c.powerKw} kW` : ''}{c.quantity ? ` x${c.quantity}` : ''}
                          </span>
                        ))}
                        {st.connectors.length === 0 && <span className="text-slate-400">Connector details not listed</span>}
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-[10px] text-slate-400">Source: OpenChargeMap{st.lastUpdated ? ` - updated ${new Date(st.lastUpdated).toLocaleDateString()}` : ''}</span>
                        <a
                          href={directionsLink(lat, lng)}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 flex items-center gap-1.5"
                        >
                          <Navigation className="w-3.5 h-3.5" /> Directions <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {loading && (
            <div className="p-6 text-center text-slate-400 animate-pulse bg-white dark:bg-slate-900 rounded-3xl text-sm">
              Finding stations and calculating real road routes...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
