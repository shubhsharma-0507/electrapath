'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import {
  BarChart2,
  ArrowLeft,
  Activity,
  Zap,
  TrendingUp,
  Clock,
  BatteryCharging,
  PieChart,
} from 'lucide-react';

export default function OwnerAnalyticsPage() {
  const { token } = useAuth();
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/owner/analytics', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        setData(json.analytics || null);
      }
    } catch (e) {
      console.error('Failed to fetch analytics', e);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const stats = data || {
    totalStations: 0,
    totalChargers: 0,
    availableCount: 0,
    occupiedCount: 0,
    maintenanceCount: 0,
    totalBookings: 0,
    completedBookings: 0,
    cancelledBookings: 0,
    activeBookings: 0,
    totalEnergyDeliveredKwh: 0,
    averageSessionMinutes: 0,
    utilizationPercent: 0,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <Link
            href="/owner/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-500 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Owner Dashboard</span>
          </Link>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white">
            Operational Analytics
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Empirical bay utilization metrics, energy delivery volumes, and booking completion rates.
          </p>
        </div>

        <div className="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 px-4 py-2 rounded-2xl flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
          <Activity className="w-4 h-4 animate-pulse" />
          <span>Real Database Telemetry</span>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-2">
          <p className="text-xs font-bold text-slate-400">Bay Utilization Rate</p>
          <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
            {stats.utilizationPercent}%
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-2">
          <p className="text-xs font-bold text-slate-400">Energy Dispensed (Total)</p>
          <p className="text-3xl font-black text-slate-900 dark:text-white">
            {stats.totalEnergyDeliveredKwh} <span className="text-sm font-semibold text-slate-400">kWh</span>
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-2">
          <p className="text-xs font-bold text-slate-400">Avg Charge Duration</p>
          <p className="text-3xl font-black text-blue-600 dark:text-blue-400">
            {stats.averageSessionMinutes} <span className="text-sm font-semibold text-slate-400">mins</span>
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-2">
          <p className="text-xs font-bold text-slate-400">Booking Completion Rate</p>
          <p className="text-3xl font-black text-purple-600 dark:text-purple-400">
            {stats.totalBookings > 0
              ? Math.round((stats.completedBookings / stats.totalBookings) * 100)
              : 100}
            %
          </p>
        </div>
      </div>

      {/* Breakdown Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Charger Status Breakdown */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-5">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Zap className="w-4 h-4 text-emerald-500" />
            Live Charger Bay Status Distribution
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between font-bold mb-1">
                <span className="text-emerald-600 dark:text-emerald-400">Available Bays</span>
                <span>{stats.availableCount} / {stats.totalChargers}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full"
                  style={{
                    width: `${stats.totalChargers > 0 ? (stats.availableCount / stats.totalChargers) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-bold mb-1">
                <span className="text-amber-500">Occupied / In Session</span>
                <span>{stats.occupiedCount} / {stats.totalChargers}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full"
                  style={{
                    width: `${stats.totalChargers > 0 ? (stats.occupiedCount / stats.totalChargers) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-bold mb-1">
                <span className="text-rose-500">Maintenance / Offline</span>
                <span>{stats.maintenanceCount} / {stats.totalChargers}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-rose-500 rounded-full"
                  style={{
                    width: `${stats.totalChargers > 0 ? (stats.maintenanceCount / stats.totalChargers) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Reservations Lifecycle */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-5">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-500" />
            Reservations Lifecycle & Conversion
          </h3>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80">
              <span className="text-slate-500">Total Pre-Bookings Logged:</span>
              <span className="font-bold text-slate-900 dark:text-white">{stats.totalBookings}</span>
            </div>
            <div className="flex justify-between p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
              <span>Successfully Completed Sessions:</span>
              <span className="font-extrabold">{stats.completedBookings}</span>
            </div>
            <div className="flex justify-between p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400">
              <span>Upcoming / Active in Queue:</span>
              <span className="font-extrabold">{stats.activeBookings}</span>
            </div>
            <div className="flex justify-between p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400">
              <span>Cancelled Bookings:</span>
              <span className="font-extrabold">{stats.cancelledBookings}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
