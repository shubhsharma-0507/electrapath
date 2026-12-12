'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { Settings, ArrowLeft, CheckCircle2, ShieldCheck, Clock, DollarSign } from 'lucide-react';

export default function OwnerSettingsPage() {
  const { user } = useAuth();
  const [operatorName, setOperatorName] = useState(user?.name || '');
  const [defaultHours, setDefaultHours] = useState('24/7');
  const [defaultRate, setDefaultRate] = useState(19);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Bar */}
      <div>
        <Link
          href="/owner/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-500 mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Owner Dashboard</span>
        </Link>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">
          Station Operator Settings
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Configure default operating hours, standard pricing models, and payout preferences.
        </p>
      </div>

      {saved && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          <span>Settings updated successfully!</span>
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-6 text-xs">
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            Operator Name
          </label>
          <input
            type="text"
            value={operatorName}
            onChange={(e) => setOperatorName(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
          />
        </div>

        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            Registered Email (Account Identity)
          </label>
          <input
            type="email"
            disabled
            value={user?.email || 'owner@electrapath.app'}
            className="w-full px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-800/50 border-0 text-slate-400 outline-none cursor-not-allowed"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Standard Operating Hours
            </label>
            <input
              type="text"
              value={defaultHours}
              onChange={(e) => setDefaultHours(e.target.value)}
              placeholder="24/7 or 06:00 AM - 11:00 PM"
              className="w-full px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Default Tariff (INR / kWh)
            </label>
            <input
              type="number"
              value={defaultRate}
              onChange={(e) => setDefaultRate(Number(e.target.value))}
              className="w-full px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            type="submit"
            className="px-6 py-3 rounded-xl font-extrabold text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-md transition-all"
          >
            Save Configuration
          </button>
        </div>
      </form>
    </div>
  );
}
