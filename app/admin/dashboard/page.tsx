'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import {
  ShieldAlert,
  Users,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Activity,
  ArrowRight,
} from 'lucide-react';

export default function AdminDashboardPage() {
  const { user, token } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [stations, setStations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;

    Promise.all([
      fetch('/api/admin/users', { headers: { Authorization: `Bearer ${token}` } }),
      fetch('/api/admin/stations', { headers: { Authorization: `Bearer ${token}` } }),
    ])
      .then(async ([uRes, sRes]) => {
        if (uRes.ok) {
          const uData = await uRes.json();
          setUsers(uData.users || []);
        }
        if (sRes.ok) {
          const sData = await sRes.json();
          setStations(sData.stations || []);
        }
      })
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, [token]);

  const pendingStations = stations.filter((s) => s.verificationStatus === 'PENDING');
  const approvedStations = stations.filter((s) => s.verificationStatus === 'APPROVED');
  const totalOwners = users.filter((u) => u.role === 'OWNER').length;
  const totalDrivers = users.filter((u) => u.role === 'USER').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950 px-2.5 py-0.5 rounded-full border border-rose-200 dark:border-rose-800">
            Super Admin Control Center
          </span>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white mt-1">
            Platform Operations & Verification
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/stations"
            className="px-5 py-2.5 rounded-2xl font-extrabold text-xs text-white bg-gradient-to-r from-emerald-500 to-teal-600 shadow-md hover:scale-105 transition-all flex items-center gap-1.5"
          >
            <span>Review Pending Stations ({pendingStations.length})</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-2">
          <p className="text-xs font-bold text-slate-400">Total Registered Drivers</p>
          <p className="text-3xl font-black text-slate-900 dark:text-white">{totalDrivers}</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-2">
          <p className="text-xs font-bold text-slate-400">Station Operators</p>
          <p className="text-3xl font-black text-blue-600 dark:text-blue-400">{totalOwners}</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-2">
          <p className="text-xs font-bold text-slate-400">Verified Live Stations</p>
          <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400">{approvedStations.length}</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-2">
          <p className="text-xs font-bold text-slate-400">Pending Approvals</p>
          <p className="text-3xl font-black text-amber-500">{pendingStations.length}</p>
        </div>
      </div>

      {/* Pending Approval Table Preview */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
        <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
          Station Approvals Queue ({pendingStations.length})
        </h3>

        {pendingStations.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">No pending station submissions requiring review.</p>
        ) : (
          <div className="space-y-3">
            {pendingStations.map((st) => (
              <div key={st._id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{st.name}</p>
                  <p className="text-slate-500">{st.address}, {st.city}</p>
                </div>
                <Link
                  href="/admin/stations"
                  className="px-3.5 py-1.5 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700"
                >
                  Review & Approve
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
