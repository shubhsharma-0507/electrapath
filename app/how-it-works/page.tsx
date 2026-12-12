'use client';

import React from 'react';
import { BatteryCharging, MapPin, Clock, ShieldCheck, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function HowItWorksPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-black text-slate-900 dark:text-white">How ElectraPath Works</h1>
        <p className="text-slate-600 dark:text-slate-300 text-base max-w-xl mx-auto">
          A step-by-step breakdown of how our AI & Reachability Engine eliminates EV range anxiety and waiting queues.
        </p>
      </div>

      <div className="space-y-8">
        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl flex flex-col sm:flex-row items-start gap-6">
          <div className="p-4 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 font-black text-xl">
            01
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">EV Battery Reachability Calculation</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              We compute <code className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-emerald-600 dark:text-emerald-400">Current Energy = batteryCapacity × batteryPercent / 100</code> and evaluate actual road driving distance against your vehicle's efficiency rating.
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl flex flex-col sm:flex-row items-start gap-6">
          <div className="p-4 rounded-2xl bg-teal-100 dark:bg-teal-950 text-teal-600 dark:text-teal-400 font-black text-xl">
            02
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">Database Queue & Wait Time Prediction</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Unlike static map APIs, ElectraPath checks active charging sessions and confirmed reservations in our MongoDB database to calculate predicted arrival queue wait time.
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl flex flex-col sm:flex-row items-start gap-6">
          <div className="p-4 rounded-2xl bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 font-black text-xl">
            03
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">Explainable 100-Point Charger Recommendation</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Our scoring engine ranks chargers based on safe arrival reserve (+25), queue waiting time (+20), charger power speed (+18), reliability (+15), and detour distance (+13).
            </p>
          </div>
        </div>
      </div>

      <div className="text-center pt-6">
        <Link
          href="/find-charger"
          className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl font-extrabold text-sm text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:scale-105 shadow-xl transition-all"
        >
          <span>Find My Charger Now</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
