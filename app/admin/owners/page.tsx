'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import {
  Users,
  ArrowLeft,
  Building2,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Zap,
} from 'lucide-react';

export default function AdminOwnersPage() {
  const { token } = useAuth();
  const [owners, setOwners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOwners = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/admin/owners', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setOwners(data.owners || []);
      }
    } catch (e) {
      console.error('Failed to fetch owners', e);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchOwners();
  }, [fetchOwners]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <Link
            href="/admin/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-500 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Super Admin</span>
          </Link>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white">
            Station Owners Management ({owners.length})
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Registered charging station operators and their associated hubs.
          </p>
        </div>

        <Link
          href="/admin/stations"
          className="px-4 py-2.5 rounded-2xl font-bold text-xs text-white bg-gradient-to-r from-emerald-500 to-teal-600 shadow-md hover:scale-105 transition-all"
        >
          Review Station Submissions →
        </Link>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-xs">
          Loading station owners...
        </div>
      ) : owners.length === 0 ? (
        <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-xs">
          No station owners registered yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {owners.map((owner) => (
            <div
              key={owner._id}
              className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-black uppercase text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950 px-2.5 py-0.5 rounded-full border border-blue-200 dark:border-blue-800">
                    Station Operator
                  </span>
                  <h3 className="font-black text-lg text-slate-900 dark:text-white mt-2">
                    {owner.name}
                  </h3>
                  <p className="text-xs text-slate-500">{owner.email}</p>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-black text-xs text-slate-700 dark:text-slate-300">
                  {owner.stationCount} Hubs
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <p className="text-[11px] font-bold text-slate-400">Associated Hubs:</p>
                {owner.stations?.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No stations submitted yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {owner.stations?.map((st: any) => (
                      <div
                        key={st._id}
                        className="flex items-center justify-between text-xs p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60"
                      >
                        <span className="font-bold text-slate-800 dark:text-slate-200 truncate max-w-[180px]">
                          {st.name}
                        </span>
                        <span
                          className={`text-[9px] font-black px-2 py-0.5 rounded-full ${
                            st.verificationStatus === 'APPROVED'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400'
                          }`}
                        >
                          {st.verificationStatus}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
