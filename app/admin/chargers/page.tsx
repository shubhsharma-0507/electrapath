'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { Zap, ArrowLeft, ShieldAlert, CheckCircle2, AlertTriangle, PowerOff } from 'lucide-react';
import { ChargerStatus } from '@/types';

export default function AdminChargersPage() {
  const { token } = useAuth();
  const [chargers, setChargers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');

  const fetchChargers = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/admin/chargers', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setChargers(data.chargers || []);
      }
    } catch (e) {
      console.error('Failed to fetch chargers', e);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchChargers();
  }, [fetchChargers]);

  const handleAdminStatusOverride = async (chargerId: string, status: ChargerStatus) => {
    try {
      const res = await fetch('/api/admin/chargers', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ chargerId, status }),
      });

      if (res.ok) {
        setChargers((prev) =>
          prev.map((c) => (c._id === chargerId ? { ...c, status } : c))
        );
      }
    } catch (e) {
      console.error('Failed to update charger status', e);
    }
  };

  const filteredChargers = chargers.filter((c) => {
    if (statusFilter === 'ALL') return true;
    return c.status === statusFilter;
  });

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
            Platform Charger Network ({chargers.length})
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time status inspection and administrative safety overrides.
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {['ALL', 'AVAILABLE', 'OCCUPIED', 'MAINTENANCE', 'OFFLINE'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              statusFilter === st
                ? 'bg-emerald-600 text-white shadow-md'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
            }`}
          >
            {st} ({st === 'ALL' ? chargers.length : chargers.filter((c) => c.status === st).length})
          </button>
        ))}
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-xs">
          Loading charger network...
        </div>
      ) : filteredChargers.length === 0 ? (
        <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-xs">
          No chargers found.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredChargers.map((ch) => (
            <div
              key={ch._id}
              className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span
                    className={`inline-block text-[10px] font-black px-2.5 py-0.5 rounded-full ${
                      ch.status === 'AVAILABLE'
                        ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                        : ch.status === 'OCCUPIED'
                        ? 'bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                        : 'bg-rose-50 text-rose-600 dark:bg-rose-950 dark:text-rose-400 border border-rose-200 dark:border-rose-800'
                    }`}
                  >
                    {ch.status}
                  </span>
                  <h3 className="font-black text-lg text-slate-900 dark:text-white mt-1.5">{ch.name}</h3>
                  <p className="text-xs text-slate-500">{ch.stationId?.name} ({ch.stationId?.city})</p>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-black text-xs">
                  {ch.powerKw}kW
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Connector:</span>
                  <span className="font-bold text-slate-900 dark:text-white">{ch.connectorType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Tariff:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">₹{ch.pricingPerKwh} / kWh</span>
                </div>
              </div>

              {/* Administrative Override Controls */}
              <div className="pt-2">
                <p className="text-[11px] font-bold text-slate-400 mb-1.5">Admin Safety Override:</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    onClick={() => handleAdminStatusOverride(ch._id, 'AVAILABLE')}
                    className="py-1.5 rounded-xl font-bold bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white transition-colors"
                  >
                    Force Available
                  </button>
                  <button
                    onClick={() => handleAdminStatusOverride(ch._id, 'MAINTENANCE')}
                    className="py-1.5 rounded-xl font-bold bg-slate-100 dark:bg-slate-800 hover:bg-rose-600 hover:text-white transition-colors"
                  >
                    Flag Maintenance
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
