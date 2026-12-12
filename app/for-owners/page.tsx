'use client';

import React from 'react';
import Link from 'next/link';
import { Building2, TrendingUp, ShieldCheck, Zap, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function ForOwnersPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
      <div className="text-center space-y-4">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
          Station Owners & Operators
        </span>
        <h1 className="text-4xl font-black text-slate-900 dark:text-white">
          Maximize Your Charging Hub Revenue
        </h1>
        <p className="text-slate-600 dark:text-slate-300 text-base max-w-2xl mx-auto">
          List your charging stations on ElectraPath to eliminate idle bay time, accept advance bookings via Razorpay, and manage queues in real-time.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-3">
          <TrendingUp className="w-8 h-8 text-emerald-500" />
          <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Higher Utilization</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Eliminate idle charger downtime with automated slot scheduling and pre-booked EV arrivals.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-3">
          <ShieldCheck className="w-8 h-8 text-teal-500" />
          <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Guaranteed Revenue</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Payments are collected up front via Razorpay, reducing no-shows and ensuring reliable cashflow.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-3">
          <Building2 className="w-8 h-8 text-blue-500" />
          <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Owner Dashboard</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Real-time analytics, session status controls, queue length updates, and payout summaries.
          </p>
        </div>
      </div>

      <div className="text-center pt-6">
        <Link
          href="/register?role=OWNER"
          className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl font-extrabold text-sm text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:scale-105 shadow-xl transition-all"
        >
          <span>Register Your Charging Station</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
