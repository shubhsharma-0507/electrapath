'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import {
  BarChart2,
  ArrowLeft,
  Users,
  Building2,
  Zap,
  TrendingUp,
  CreditCard,
  BatteryCharging,
} from 'lucide-react';

export default function AdminAnalyticsPage() {
  const { token } = useAuth();
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/admin/analytics', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        setData(json.metrics || null);
      }
    } catch (e) {
      console.error('Failed to fetch admin analytics', e);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const m = data || {
    totalUsers: 0,
    totalDrivers: 0,
    totalOwners: 0,
    totalStations: 0,
    approvedStations: 0,
    pendingStations: 0,
    totalChargers: 0,
    availableChargers: 0,
    occupiedChargers: 0,
    totalBookings: 0,
    completedBookings: 0,
    grossTransactionValue: 0,
    platformRevenue: 0,
    totalEnergyKwh: 0,
  };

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
            Platform Intelligence Analytics
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real MongoDB aggregation of users, verified charging stations, gross volume, and energy throughput.
          </p>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-2">
          <p className="text-xs font-bold text-slate-400">Gross Transaction Volume</p>
          <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
            ₹{m.grossTransactionValue.toLocaleString()}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-2">
          <p className="text-xs font-bold text-slate-400">ElectraPath Net Revenue (5%)</p>
          <p className="text-3xl font-black text-blue-600 dark:text-blue-400">
            ₹{m.platformRevenue.toLocaleString()}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-2">
          <p className="text-xs font-bold text-slate-400">Verified Energy Delivered</p>
          <p className="text-3xl font-black text-slate-900 dark:text-white">
            {m.totalEnergyKwh} <span className="text-sm text-slate-400 font-semibold">kWh</span>
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-2">
          <p className="text-xs font-bold text-slate-400">Completed Sessions</p>
          <p className="text-3xl font-black text-purple-600 dark:text-purple-400">
            {m.completedBookings} / {m.totalBookings}
          </p>
        </div>
      </div>

      {/* Platform Proportions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-500" />
            User Ecosystem Distribution
          </h3>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80">
              <span className="text-slate-500">Registered EV Drivers:</span>
              <span className="font-bold text-slate-900 dark:text-white">{m.totalDrivers}</span>
            </div>
            <div className="flex justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80">
              <span className="text-slate-500">Station Operators / Owners:</span>
              <span className="font-bold text-slate-900 dark:text-white">{m.totalOwners}</span>
            </div>
            <div className="flex justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80">
              <span className="text-slate-500">Total Accounts:</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">{m.totalUsers}</span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-4 h-4 text-emerald-500" />
            Infrastructure Verification Health
          </h3>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
              <span>Verified Live Stations:</span>
              <span className="font-extrabold">{m.approvedStations}</span>
            </div>
            <div className="flex justify-between p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400">
              <span>Pending Admin Review:</span>
              <span className="font-extrabold">{m.pendingStations}</span>
            </div>
            <div className="flex justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80">
              <span>Total Charging Bays:</span>
              <span className="font-bold text-slate-900 dark:text-white">{m.totalChargers}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
