'use client';

import React from 'react';
import Link from 'next/link';
import { Check, Zap } from 'lucide-react';

export default function PricingPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-black text-slate-900 dark:text-white">Transparent Pricing</h1>
        <p className="text-slate-600 dark:text-slate-300 text-base max-w-xl mx-auto">
          ElectraPath is free for all EV drivers. Charging fees are calculated transparently based on per kWh rates and fixed session fees.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto">
        {/* EV Driver Plan */}
        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-6">
          <div>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              For EV Drivers
            </span>
            <h3 className="text-3xl font-black text-slate-900 dark:text-white mt-1">Free Forever</h3>
            <p className="text-xs text-slate-500 mt-2">Pay only for the electricity consumed at station rates.</p>
          </div>

          <ul className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-500" />
              <span>Full Battery Reachability Engine</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-500" />
              <span>Real DB-Driven Queue Wait Prediction</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-500" />
              <span>100-Point Recommendation Scoring</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-500" />
              <span>Unlimited Razorpay Slot Reservations</span>
            </li>
          </ul>

          <Link
            href="/register"
            className="block w-full py-3 text-center rounded-xl font-extrabold text-xs text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-md"
          >
            Create Free Account
          </Link>
        </div>

        {/* Station Owner Plan */}
        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-emerald-500/50 shadow-xl space-y-6 relative overflow-hidden">
          <div className="absolute top-4 right-4 bg-emerald-500 text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">
            POPULAR
          </div>
          <div>
            <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              For Station Owners
            </span>
            <h3 className="text-3xl font-black text-slate-900 dark:text-white mt-1">5% Commission</h3>
            <p className="text-xs text-slate-500 mt-2">Only on completed paid charging reservations.</p>
          </div>

          <ul className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-500" />
              <span>Station & Charger Hub Management</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-500" />
              <span>Automated Queue & Session Controls</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-500" />
              <span>Automated Razorpay Payouts</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-500" />
              <span>Real-Time Revenue Analytics</span>
            </li>
          </ul>

          <Link
            href="/for-owners"
            className="block w-full py-3 text-center rounded-xl font-extrabold text-xs text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            List Your Station
          </Link>
        </div>
      </div>
    </div>
  );
}
