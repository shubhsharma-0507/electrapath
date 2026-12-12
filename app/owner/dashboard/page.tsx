'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import {
  Zap,
  TrendingUp,
  Clock,
  Plus,
  ArrowRight,
  ShieldCheck,
  BarChart2,
  ListOrdered,
  BatteryCharging,
  Settings,
  DollarSign,
} from 'lucide-react';

export default function OwnerDashboardPage() {
  const { user, token } = useAuth();
  const [stations, setStations] = useState<any[]>([]);
  const [revenue, setRevenue] = useState<number>(0);
  const [activeQueueCount, setActiveQueueCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    if (!token) return;
    try {
      const [sRes, rRes, qRes] = await Promise.all([
        fetch('/api/owner/stations', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/owner/revenue', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/owner/queue', { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (sRes.ok) {
        const sData = await sRes.json();
        setStations(sData.stations || []);
      }
      if (rRes.ok) {
        const rData = await rRes.json();
        setRevenue(rData.metrics?.netPayout || 0);
      }
      if (qRes.ok) {
        const qData = await qRes.json();
        setActiveQueueCount(qData.queue?.length || 0);
      }
    } catch (e) {
      console.error('Owner dashboard fetch error', e);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const totalChargers = stations.reduce((sum, s) => sum + (s.chargers?.length || 0), 0);
  const availableChargers = stations.reduce(
    (sum, s) => sum + (s.chargers?.filter((c: any) => c.status === 'AVAILABLE').length || 0),
    0
  );
  const occupiedChargers = totalChargers - availableChargers;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
            Station Operator Portal
          </span>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white mt-1">
            Owner Dashboard — {user?.name || 'Charging Hub'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/owner/queue"
            className="px-4 py-2 rounded-2xl font-bold text-xs text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center gap-1.5"
          >
            <ListOrdered className="w-4 h-4 text-emerald-500" />
            <span>Manage Queue ({activeQueueCount})</span>
          </Link>
          <Link
            href="/owner/stations/new"
            className="px-4 py-2 rounded-2xl font-extrabold text-xs text-white bg-gradient-to-r from-emerald-500 to-teal-600 shadow-md hover:scale-105 transition-all flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Register New Station</span>
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-2">
          <p className="text-xs font-bold text-slate-400">Total Charging Hubs</p>
          <p className="text-3xl font-black text-slate-900 dark:text-white">{stations.length}</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-2">
          <p className="text-xs font-bold text-slate-400">Available Charging Bays</p>
          <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400">{availableChargers}</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-2">
          <p className="text-xs font-bold text-slate-400">Occupied / Active Queue</p>
          <p className="text-3xl font-black text-amber-500">{occupiedChargers}</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-2">
          <p className="text-xs font-bold text-slate-400">Verified Net Revenue (INR)</p>
          <p className="text-3xl font-black text-blue-600 dark:text-blue-400">₹{revenue.toLocaleString()}</p>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Link
          href="/owner/chargers"
          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-all text-center space-y-1.5 shadow-sm"
        >
          <Zap className="w-5 h-5 text-emerald-500 mx-auto" />
          <p className="text-xs font-bold text-slate-900 dark:text-white">My Chargers</p>
        </Link>
        <Link
          href="/owner/bookings"
          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-all text-center space-y-1.5 shadow-sm"
        >
          <Clock className="w-5 h-5 text-blue-500 mx-auto" />
          <p className="text-xs font-bold text-slate-900 dark:text-white">Reservations</p>
        </Link>
        <Link
          href="/owner/queue"
          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-all text-center space-y-1.5 shadow-sm"
        >
          <ListOrdered className="w-5 h-5 text-amber-500 mx-auto" />
          <p className="text-xs font-bold text-slate-900 dark:text-white">Queue Desk</p>
        </Link>
        <Link
          href="/owner/sessions"
          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-all text-center space-y-1.5 shadow-sm"
        >
          <BatteryCharging className="w-5 h-5 text-teal-500 mx-auto" />
          <p className="text-xs font-bold text-slate-900 dark:text-white">Live Sessions</p>
        </Link>
        <Link
          href="/owner/revenue"
          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-all text-center space-y-1.5 shadow-sm"
        >
          <DollarSign className="w-5 h-5 text-emerald-600 mx-auto" />
          <p className="text-xs font-bold text-slate-900 dark:text-white">Revenue</p>
        </Link>
        <Link
          href="/owner/analytics"
          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-all text-center space-y-1.5 shadow-sm"
        >
          <BarChart2 className="w-5 h-5 text-purple-500 mx-auto" />
          <p className="text-xs font-bold text-slate-900 dark:text-white">Analytics</p>
        </Link>
      </div>

      {/* Stations List */}
      <div className="space-y-4">
        <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Registered Charging Stations</h3>

        {loading ? (
          <div className="p-8 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl">Loading stations...</div>
        ) : stations.length === 0 ? (
          <div className="p-8 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
            No charging stations registered under your owner profile yet. Click "Register New Station" above.
          </div>
        ) : (
          <div className="space-y-4">
            {stations.map((st) => (
              <div
                key={st._id}
                className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${
                        st.verificationStatus === 'APPROVED'
                          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                      }`}
                    >
                      {st.verificationStatus}
                    </span>
                    <h4 className="font-bold text-base text-slate-900 dark:text-white">{st.name}</h4>
                  </div>
                  <p className="text-xs text-slate-500">
                    {st.address}, {st.city} • Operator: {st.operator} • Hours: {st.operatingHours}
                  </p>
                  <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {st.chargers?.length || 0} Total Charging Bays Configured
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <Link
                    href={`/owner/stations/${st._id}`}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors"
                  >
                    Manage Chargers
                  </Link>
                  <Link
                    href={`/stations/${st._id}`}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 transition-colors"
                  >
                    Public View
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
