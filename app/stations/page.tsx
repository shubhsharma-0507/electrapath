'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { IStation } from '@/types';
import { MapPin, Zap, Star, ShieldCheck, ArrowRight } from 'lucide-react';

export default function StationsPage() {
  const [stations, setStations] = useState<IStation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/stations')
      .then((res) => res.json())
      .then((data) => setStations(data.stations || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">Charging Stations Directory</h1>
        <p className="text-xs text-slate-500 mt-1">Browse verified charging hubs, power kW ratings, and connector types.</p>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl">
          Fetching live station records...
        </div>
      ) : stations.length === 0 ? (
        <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
          No charging stations available yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {stations.map((st) => (
            <div
              key={st._id}
              className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl flex flex-col justify-between space-y-4 hover:border-emerald-500/50 transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                    <ShieldCheck className="w-3 h-3" /> VERIFIED
                  </span>
                  <span className="text-xs font-bold text-amber-500 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-lg">
                    ★ {st.rating} ({st.reviewCount})
                  </span>
                </div>

                <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">{st.name}</h3>
                <p className="text-xs text-slate-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                  {st.address}, {st.city}
                </p>

                {st.chargers && st.chargers.length > 0 && (
                  <div className="pt-2 flex flex-wrap gap-1.5 text-[10px]">
                    {st.chargers.map((c) => (
                      <span key={c._id} className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg font-medium">
                        {c.connectorType} ({c.powerKw} kW)
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400">{st.operatingHours}</span>
                <Link
                  href={`/stations/${st._id}`}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-600 shadow-md flex items-center gap-1"
                >
                  <span>View & Reserve</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
