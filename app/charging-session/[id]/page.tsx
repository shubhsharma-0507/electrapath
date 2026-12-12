'use client';

import React, { useEffect, useState, use, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  BatteryCharging,
  Zap,
  Clock,
  Car,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  PowerOff,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';

export default function ChargingSessionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { token } = useAuth();
  const [session, setSession] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [stopping, setStopping] = useState(false);

  const fetchSession = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`/api/sessions/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setSession(data.session || null);
      }
    } catch (e) {
      console.error('Failed to fetch session', e);
    } finally {
      setLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    fetchSession();
    // Live polling every 5 seconds for telemetry
    const interval = setInterval(fetchSession, 5000);
    return () => clearInterval(interval);
  }, [fetchSession]);

  const handleStopSession = async () => {
    if (!confirm('Are you sure you want to stop charging?')) return;
    setStopping(true);

    try {
      const res = await fetch(`/api/sessions/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: 'COMPLETED',
          currentBatteryPercent: Math.min(80, (session?.currentBatteryPercent || 40) + 15),
          energyConsumedKwh: session?.energyConsumedKwh || 18.5,
          currentCost: session?.currentCost || 390,
        }),
      });

      if (res.ok) {
        fetchSession();
      }
    } catch (e) {
      console.error('Failed to stop session', e);
    } finally {
      setStopping(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center text-slate-400 text-xs">
        Connecting to EV charging station telemetry...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-4">
        <h2 className="text-xl font-black text-slate-900 dark:text-white">Charging Session Not Found</h2>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Dashboard</span>
        </Link>
      </div>
    );
  }

  const isCompleted = session.status === 'COMPLETED';
  const batteryPct = session.currentBatteryPercent || 45;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Bar */}
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-500 mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Dashboard</span>
        </Link>
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-black text-slate-900 dark:text-white">
            {isCompleted ? 'Charging Session Finished' : 'Live EV Charging Session'}
          </h1>
          <span
            className={`px-3 py-0.5 rounded-full text-xs font-black uppercase ${
              isCompleted
                ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-700 animate-pulse'
            }`}
          >
            {session.status}
          </span>
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Connected at {session.stationId?.name} ({session.stationId?.address}, {session.stationId?.city})
        </p>
      </div>

      {/* Main Charging Dashboard Gauge Card */}
      <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border-2 border-slate-200 dark:border-slate-800 shadow-2xl space-y-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pb-6 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-3xl bg-emerald-50 dark:bg-emerald-950 text-emerald-500 flex items-center justify-center">
              <BatteryCharging className={`w-8 h-8 ${!isCompleted ? 'animate-bounce' : ''}`} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400">Current Battery State of Charge</p>
              <h2 className="text-4xl font-black text-slate-900 dark:text-white">{batteryPct}%</h2>
              <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
                Target: {session.targetBatteryPercent || 80}% • Initial: {session.initialBatteryPercent || 20}%
              </p>
            </div>
          </div>

          <div className="text-right">
            <span className="text-xs font-bold text-slate-400">Power Rate</span>
            <p className="text-2xl font-black text-blue-600 dark:text-blue-400">
              {session.chargerId?.powerKw || 50} kW
            </p>
            <p className="text-[10px] text-slate-400 font-mono">
              Bay: {session.chargerId?.name || 'DC Fast'}
            </p>
          </div>
        </div>

        {/* Animated Visual Battery Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs font-bold">
            <span className="text-slate-500">Charging Progress</span>
            <span className="text-emerald-600 dark:text-emerald-400">{batteryPct}%</span>
          </div>
          <div className="w-full h-4 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                isCompleted
                  ? 'bg-emerald-500'
                  : 'bg-gradient-to-r from-emerald-500 via-teal-400 to-blue-500 animate-pulse'
              }`}
              style={{ width: `${Math.min(100, batteryPct)}%` }}
            />
          </div>
        </div>

        {/* Telemetry Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80">
            <p className="text-slate-400 font-medium">Energy Delivered</p>
            <p className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
              {session.energyConsumedKwh?.toFixed(1) || 0} kWh
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80">
            <p className="text-slate-400 font-medium">Estimated Bill</p>
            <p className="text-lg font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
              ₹{session.currentCost || session.bookingId?.estimatedCost || 350}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80">
            <p className="text-slate-400 font-medium">Start Time</p>
            <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">
              {new Date(session.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80">
            <p className="text-slate-400 font-medium">Vehicle</p>
            <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">
              {session.vehicleId?.make} {session.vehicleId?.vehicleModel || 'Electric Vehicle'}
            </p>
          </div>
        </div>

        {/* Stop Button / Completed Confirmation */}
        <div className="pt-2">
          {!isCompleted ? (
            <button
              onClick={handleStopSession}
              disabled={stopping}
              className="w-full py-4 rounded-2xl font-extrabold text-sm text-white bg-rose-600 hover:bg-rose-700 shadow-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <PowerOff className="w-4 h-4" />
              <span>{stopping ? 'Stopping Charging Session...' : 'Stop Charging & Finish'}</span>
            </button>
          ) : (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <p className="font-bold text-sm text-emerald-800 dark:text-emerald-200">
                Session Completed Successfully!
              </p>
              <p className="text-xs text-emerald-600 dark:text-emerald-400">
                Thank you for using ElectraPath. Your bay has been cleared and payment finalized.
              </p>
              <div className="pt-2">
                <Link
                  href="/payments"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors"
                >
                  <span>View Payment Receipt</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
