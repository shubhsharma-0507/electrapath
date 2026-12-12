'use client';

import React from 'react';
import { ElectraPathLogo } from '@/components/Navbar';
import { ShieldCheck, Zap, Award, Target, Users, Server } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
      <div className="text-center space-y-4">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
          About ElectraPath
        </span>
        <h1 className="text-4xl font-black text-slate-900 dark:text-white">
          The Smarter Path to Your Charge
        </h1>
        <p className="text-slate-600 dark:text-slate-300 text-base max-w-2xl mx-auto">
          ElectraPath was founded to solve the core anxiety of electric vehicle drivers: "Can I actually reach this charger, and will it be ready when I arrive?"
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-lg space-y-3">
          <Target className="w-8 h-8 text-emerald-500" />
          <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Empirical Accuracy</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            We use actual road route geometry and deterministic vehicle consumption equations—never straight-line guesses or fake numbers.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-lg space-y-3">
          <Server className="w-8 h-8 text-teal-500" />
          <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Real DB-Driven Queue</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Queue waiting times are computed from actual active sessions and confirmed time slots in MongoDB.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-lg space-y-3">
          <ShieldCheck className="w-8 h-8 text-blue-500" />
          <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Guaranteed Reservations</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Instant Razorpay online payments lock your charging slot so you never arrive to a stolen charging bay.
          </p>
        </div>
      </div>
    </div>
  );
}
