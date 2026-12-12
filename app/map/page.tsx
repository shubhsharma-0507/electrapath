'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { PlaceSearch, PickedPlace } from '@/components/map/PlaceSearch';
import { AlertTriangle, Info, ArrowRight } from 'lucide-react';

const ChargerMap = dynamic(() => import('@/components/map/ChargerMap'), {
  ssr: false,
  loading: () => <div className="h-[600px] rounded-3xl bg-slate-100 dark:bg-slate-800 animate-pulse" />,
});

export default function MapPage() {
  const [place, setPlace] = useState<PickedPlace | null>(null);
  const [radiusKm, setRadiusKm] = useState(25);
  const [internal, setInternal] = useState<any[]>([]);
  const [external, setExternal] = useState<any[]>([]);
  const [meta, setMeta] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<{ id: string; kind: 'internal' | 'external' } | null>(null);

  const load = useCallback(async (p: PickedPlace | null, radius: number) => {
    setLoading(true);
    setError('');
    setSelected(null);
    try {
      if (p) {
        const res = await fetch(`/api/stations/search?lat=${p.lat}&lng=${p.lng}&radiusKm=${radius}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Search failed');
        setInternal(data.internal || []);
        setExternal(data.external || []);
        setMeta(data.meta);
      } else {
        // No area chosen yet: show every approved ElectraPath station
        const res = await fetch('/api/stations');
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not load stations');
        setInternal(data.stations || []);
        setExternal([]);
        setMeta(null);
      }
    } catch (e: any) {
      setError(e.message || 'Live station data temporarily unavailable.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(place, radiusKm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place, radiusKm]);

  const active =
    selected?.kind === 'internal'
      ? internal.find((s) => s._id === selected.id)
      : selected?.kind === 'external'
      ? external.find((s) => s._id === selected.id)
      : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">EV Charging Map</h1>
        <p className="text-xs text-slate-500 mt-1">Search an area to see verified ElectraPath stations and other charging points around it.</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <PlaceSearch onSelect={setPlace} />
        </div>
        <select
          value={radiusKm}
          onChange={(e) => setRadiusKm(Number(e.target.value))}
          className="px-3 py-2.5 text-xs rounded-xl bg-slate-100 dark:bg-slate-800 border-0 outline-none text-slate-900 dark:text-white"
        >
          {[5, 10, 25, 50, 100].map((r) => <option key={r} value={r}>{r} km radius</option>)}
        </select>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" /> {error}
        </div>
      )}
      {meta?.externalStatus && meta.externalStatus !== 'OK' && meta.externalMessage && (
        <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-2">
          <Info className="w-4 h-4" /> {meta.externalMessage}
        </div>
      )}

      <ChargerMap
        userLocation={place}
        internal={internal}
        external={external}
        selectedId={selected?.id}
        onSelect={(id, kind) => setSelected({ id, kind })}
        radiusKm={place ? radiusKm : undefined}
        height={600}
      />

      <p className="text-xs text-slate-500">
        {loading
          ? 'Loading stations...'
          : `${internal.length} ElectraPath station(s)${place ? ` and ${external.length} other station(s) within ${radiusKm} km` : ' on the network'}.`}
        {!loading && place && internal.length === 0 && ' No ElectraPath stations in this area yet - owners can register one from the Owner portal.'}
      </p>

      {active && (
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white">{active.name}</h3>
            <p className="text-xs text-slate-500">{[active.address, active.city].filter(Boolean).join(', ')}</p>
            <p className="text-[11px] text-slate-400 mt-1">
              {selected?.kind === 'internal' ? 'Verified ElectraPath station - bookable' : 'OpenChargeMap listing - availability not tracked'}
            </p>
          </div>
          {selected?.kind === 'internal' && (
            <Link href={`/stations/${active._id}`} className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-600 flex items-center gap-1.5 self-start">
              View details & reserve <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
