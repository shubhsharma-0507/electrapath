'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { Plus, MapPin, ExternalLink, AlertCircle } from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { osmLink } from '@/lib/geo';

export default function OwnerStationsListPage() {
  const { token, isLoading } = useAuth();
  const [stations, setStations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isLoading) return;
    if (!token) {
      setLoading(false);
      return;
    }
    fetch('/api/owner/stations', { headers: { Authorization: `Bearer ${token}` } })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Could not load stations');
        setStations(d.stations || []);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [token, isLoading]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white">My Charging Stations</h1>
          <p className="text-xs text-slate-500 mt-1">Track approval status and manage chargers.</p>
        </div>
        <Link href="/owner/stations/new" className="px-4 py-2.5 rounded-xl font-bold text-xs text-white bg-gradient-to-r from-emerald-500 to-teal-600 flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> Add Station
        </Link>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4" /> {error}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-slate-400">Loading stations...</div>
      ) : stations.length === 0 && !error ? (
        <div className="p-10 text-center text-slate-500 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-sm">
          You have not registered any station yet.{' '}
          <Link href="/owner/stations/new" className="text-emerald-600 font-bold underline">Register your first station</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {stations.map((s) => {
            const [lng, lat] = s.location?.coordinates || [];
            return (
              <div key={s._id} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={s.verificationStatus} />
                    <h3 className="font-extrabold text-base text-slate-900 dark:text-white">{s.name}</h3>
                  </div>
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-500" /> {s.address}, {s.city}
                  </p>
                  <p className="text-[11px] text-slate-400 font-mono flex items-center gap-2">
                    {typeof lat === 'number' && (
                      <>
                        {lat.toFixed(6)}, {lng.toFixed(6)}
                        <a href={osmLink(lat, lng)} target="_blank" rel="noreferrer" className="text-emerald-600 inline-flex items-center gap-0.5 font-sans font-semibold">
                          verify on map <ExternalLink className="w-3 h-3" />
                        </a>
                      </>
                    )}
                    <span className="font-sans">- {s.chargers?.length || 0} charger(s)</span>
                  </p>
                  {s.verificationStatus === 'PENDING' && (
                    <p className="text-[11px] text-amber-600">Waiting for admin approval - not visible to drivers yet.</p>
                  )}
                  {(s.verificationStatus === 'REJECTED' || s.verificationStatus === 'SUSPENDED') && s.rejectionReason && (
                    <p className="text-[11px] text-rose-600">Reason: {s.rejectionReason}</p>
                  )}
                </div>
                <Link href={`/owner/stations/${s._id}`} className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 self-start sm:self-auto">
                  Manage
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
