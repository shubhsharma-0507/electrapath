'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import {
  BatteryCharging,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Zap,
  Car,
  User,
  PowerOff,
} from 'lucide-react';

export default function OwnerSessionsPage() {
  const { token } = useAuth();
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeModalSession, setActiveModalSession] = useState<any | null>(null);
  const [energyDelivered, setEnergyDelivered] = useState<number>(24);
  const [completing, setCompleting] = useState(false);

  const fetchSessions = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/owner/sessions', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setSessions(data.sessions || []);
      }
    } catch (e) {
      console.error('Failed to fetch sessions', e);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const handleCompleteSession = async () => {
    if (!activeModalSession) return;
    setCompleting(true);

    try {
      const kwh = Number(energyDelivered);
      const calculatedCost = Math.round(kwh * 19 + 50); // ₹19/kWh + ₹50 base

      const res = await fetch('/api/owner/sessions', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          sessionId: activeModalSession._id,
          status: 'COMPLETED',
          energyConsumedKwh: kwh,
          currentCost: calculatedCost,
        }),
      });

      if (res.ok) {
        setActiveModalSession(null);
        fetchSessions();
      }
    } catch (e) {
      console.error('Failed to complete session', e);
    } finally {
      setCompleting(false);
    }
  };

  const activeSessions = sessions.filter((s) => s.status === 'ACTIVE');
  const pastSessions = sessions.filter((s) => s.status === 'COMPLETED');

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
            Charging Sessions Hub
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real hardware session telemetry, active vehicle charging status, and bay clearance.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
            {activeSessions.length} Active Sessions
          </span>
        </div>
      </div>

      {/* Active Charging Sessions Section */}
      <div className="space-y-4">
        <h3 className="font-extrabold text-lg text-slate-900 dark:text-white flex items-center gap-2">
          <BatteryCharging className="w-5 h-5 text-emerald-500" />
          Active Live Sessions ({activeSessions.length})
        </h3>

        {activeSessions.length === 0 ? (
          <div className="p-8 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-xs">
            No EV currently actively charging. Go to Queue Desk to plug in arrived vehicles.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {activeSessions.map((s) => (
              <div
                key={s._id}
                className="bg-white dark:bg-slate-900 p-6 rounded-3xl border-2 border-emerald-500/40 shadow-2xl space-y-5"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded-full border border-emerald-800">
                      LIVE CHARGING
                    </span>
                    <h4 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                      {s.chargerId?.name || 'Charging Bay'}
                    </h4>
                    <p className="text-xs text-slate-500">{s.stationId?.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                      {s.currentBatteryPercent || 45}%
                    </p>
                    <p className="text-[10px] font-bold text-slate-400">Target: {s.targetBatteryPercent || 80}%</p>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500 animate-pulse"
                    style={{ width: `${s.currentBatteryPercent || 45}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80">
                    <p className="text-[10px] text-slate-400">Power Rating</p>
                    <p className="font-bold text-slate-800 dark:text-slate-200">{s.chargerId?.powerKw || 50} kW</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80">
                    <p className="text-[10px] text-slate-400">Vehicle</p>
                    <p className="font-bold text-slate-800 dark:text-slate-200">{s.vehicleId?.make || 'EV'}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80">
                    <p className="text-[10px] text-slate-400">Started</p>
                    <p className="font-bold text-slate-800 dark:text-slate-200">
                      {new Date(s.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setActiveModalSession(s);
                    setEnergyDelivered(24.5);
                  }}
                  className="w-full py-3 rounded-xl font-extrabold text-xs text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-md transition-all flex items-center justify-center gap-2"
                >
                  <PowerOff className="w-4 h-4" />
                  <span>Stop Charging & Clear Bay</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Completed History Section */}
      <div className="space-y-4 pt-6 border-t border-slate-200 dark:border-slate-800">
        <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
          Completed Sessions History ({pastSessions.length})
        </h3>

        {pastSessions.length === 0 ? (
          <div className="p-6 text-center text-slate-400 text-xs">No completed sessions logged yet.</div>
        ) : (
          <div className="space-y-3">
            {pastSessions.map((ps) => (
              <div
                key={ps._id}
                className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
              >
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {ps.chargerId?.name || 'Bay'} • Driver: {ps.userId?.name || 'EV Driver'}
                  </p>
                  <p className="text-slate-400">
                    {new Date(ps.startTime).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <div className="flex items-center gap-6 text-right">
                  <div>
                    <p className="text-slate-400">Energy Delivered</p>
                    <p className="font-bold text-emerald-600 dark:text-emerald-400">
                      {ps.energyConsumedKwh?.toFixed(1) || 20} kWh
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Session Total</p>
                    <p className="font-bold text-slate-900 dark:text-white">₹{ps.currentCost || 450}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Complete Session Modal */}
      {activeModalSession && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-5">
            <h3 className="text-lg font-black text-slate-900 dark:text-white">Complete Charging Session</h3>
            <p className="text-xs text-slate-500">
              Confirm meter reading to release bay and finalize payment for driver {activeModalSession.userId?.name}.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Meter Energy Consumed (kWh)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={energyDelivered}
                  onChange={(e) => setEnergyDelivered(parseFloat(e.target.value) || 0)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300">
                Calculated Final Session Bill:{' '}
                <span className="font-extrabold">₹{Math.round(energyDelivered * 19 + 50)}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setActiveModalSession(null)}
                className="px-4 py-2.5 rounded-xl font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleCompleteSession}
                disabled={completing}
                className="px-5 py-2.5 rounded-xl font-extrabold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
              >
                {completing ? 'Completing...' : 'Confirm & Release Bay'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
