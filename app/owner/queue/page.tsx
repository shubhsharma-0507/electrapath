'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  ListOrdered,
  ArrowLeft,
  UserCheck,
  Zap,
  BatteryCharging,
  Clock,
  Car,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

export default function OwnerQueuePage() {
  const router = useRouter();
  const { token } = useAuth();
  const [queue, setQueue] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchQueue = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/owner/queue', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setQueue(data.queue || []);
      }
    } catch (e) {
      console.error('Failed to fetch queue', e);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchQueue();
    // Real-time polling interval for live queue desk
    const interval = setInterval(fetchQueue, 10000);
    return () => clearInterval(interval);
  }, [fetchQueue]);

  const handleCheckIn = async (bookingId: string) => {
    setActionLoading(bookingId);
    try {
      const res = await fetch('/api/owner/queue', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ bookingId, status: 'CHECKED_IN' }),
      });

      if (res.ok) {
        fetchQueue();
      }
    } catch (e) {
      console.error('Failed to check in driver', e);
    } finally {
      setActionLoading(null);
    }
  };

  const handleStartSession = async (bookingId: string) => {
    setActionLoading(bookingId);
    try {
      const res = await fetch('/api/owner/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ bookingId }),
      });

      if (res.ok) {
        const data = await res.json();
        router.push(`/owner/sessions`);
      }
    } catch (e) {
      console.error('Failed to start session', e);
    } finally {
      setActionLoading(null);
    }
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
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-black text-slate-900 dark:text-white">
              Station Live Queue Desk
            </h1>
            <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 animate-pulse">
              ● Live Sync
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real reservations, arrived EV drivers, and bay allocation. Zero fabricated queue data.
          </p>
        </div>

        <div className="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 px-4 py-2.5 rounded-2xl flex items-center gap-3">
          <ListOrdered className="w-5 h-5 text-emerald-500" />
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">Total in Queue</p>
            <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">{queue.length} Vehicles</p>
          </div>
        </div>
      </div>

      {/* Queue Table */}
      {loading ? (
        <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
          Loading live queue...
        </div>
      ) : queue.length === 0 ? (
        <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-2">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
          <p className="font-bold text-slate-800 dark:text-slate-200">No Vehicles Waiting</p>
          <p className="text-xs">All charging bays currently open or upcoming reservations have not arrived yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {queue.map((entry, index) => {
            const isCharging = entry.status === 'CHARGING';
            const isCheckedIn = entry.status === 'CHECKED_IN';
            return (
              <div
                key={entry._id}
                className={`p-6 rounded-3xl border shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-6 transition-all ${
                  isCharging
                    ? 'bg-emerald-950/20 border-emerald-500/40'
                    : isCheckedIn
                    ? 'bg-amber-950/20 border-amber-500/40'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                }`}
              >
                {/* Position & Vehicle Info */}
                <div className="flex items-start gap-4">
                  <div
                    className={`w-12 h-12 rounded-2xl flex flex-col items-center justify-center font-black text-xs flex-shrink-0 ${
                      isCharging
                        ? 'bg-emerald-600 text-white'
                        : isCheckedIn
                        ? 'bg-amber-500 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <span>#{index + 1}</span>
                    <span className="text-[9px] font-medium uppercase">
                      {isCharging ? 'Plugged' : isCheckedIn ? 'Arrived' : 'Booked'}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        {entry.bookingId}
                      </span>
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                          isCharging
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : isCheckedIn
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {entry.status}
                      </span>
                    </div>

                    <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
                      {entry.userId?.name || 'EV Driver'} ({entry.userId?.email || 'driver'})
                    </h4>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <Car className="w-3.5 h-3.5 text-blue-500" />
                        {entry.vehicleId?.make} {entry.vehicleId?.vehicleModel || 'Electric Vehicle'}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Zap className="w-3.5 h-3.5 text-emerald-500" />
                        Bay: {entry.chargerId?.name} ({entry.chargerId?.powerKw}kW {entry.chargerId?.connectorType})
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-amber-500" />
                        Reserved: {new Date(entry.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-3 self-end lg:self-center">
                  {!isCheckedIn && !isCharging && (
                    <button
                      onClick={() => handleCheckIn(entry._id)}
                      disabled={actionLoading === entry._id}
                      className="px-4 py-2.5 rounded-xl font-bold text-xs text-white bg-amber-500 hover:bg-amber-600 transition-colors flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{actionLoading === entry._id ? 'Updating...' : 'Check-In Arrived Driver'}</span>
                    </button>
                  )}

                  {isCheckedIn && (
                    <button
                      onClick={() => handleStartSession(entry._id)}
                      disabled={actionLoading === entry._id}
                      className="px-5 py-2.5 rounded-xl font-extrabold text-xs text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Zap className="w-4 h-4" />
                      <span>{actionLoading === entry._id ? 'Starting...' : 'Plug In & Start Charging'}</span>
                    </button>
                  )}

                  {isCharging && (
                    <Link
                      href="/owner/sessions"
                      className="px-4 py-2.5 rounded-xl font-bold text-xs text-emerald-400 bg-emerald-950/80 border border-emerald-700/60 hover:bg-emerald-900 transition-colors flex items-center gap-1.5"
                    >
                      <BatteryCharging className="w-4 h-4 text-emerald-400 animate-pulse" />
                      <span>Session in Progress →</span>
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
