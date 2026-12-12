'use client';

import React from 'react';
import { Zap, ShieldCheck, Cpu, CreditCard, Sparkles, Navigation, Layers, CheckCircle } from 'lucide-react';

export default function FeaturesPage() {
  const featureList = [
    {
      icon: <Zap className="w-6 h-6 text-emerald-500" />,
      title: 'EV Battery Reachability Engine',
      desc: 'Deterministic energy calculation evaluating road distance, vehicle efficiency, and safety reserve thresholds.',
    },
    {
      icon: <Layers className="w-6 h-6 text-teal-500" />,
      title: 'DB-Driven Queue System',
      desc: 'Real-time queue tracking computed from active sessions, upcoming reservations, and occupied charger bays.',
    },
    {
      icon: <Cpu className="w-6 h-6 text-blue-500" />,
      title: 'Explainable Recommendation Scoring',
      desc: '100-point algorithm giving clear human-readable reasons why a specific charging station was chosen for your vehicle.',
    },
    {
      icon: <CreditCard className="w-6 h-6 text-indigo-500" />,
      title: 'Razorpay Online Payments',
      desc: 'Instant server-side order creation, HMAC signature verification, and QR code slot confirmations.',
    },
    {
      icon: <Sparkles className="w-6 h-6 text-amber-500" />,
      title: 'OpenRouter AI EV Travel Assistant',
      desc: 'Natural language insights anchored on verified database context—AI never hallucinates station availability.',
    },
    {
      icon: <ShieldCheck className="w-6 h-6 text-rose-500" />,
      title: 'Charger Reliability Score',
      desc: 'Statistical reliability score computed from completed vs failed sessions and maintenance logs.',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-black text-slate-900 dark:text-white">ElectraPath Platform Features</h1>
        <p className="text-slate-600 dark:text-slate-300 text-base max-w-xl mx-auto">
          Built from the ground up for production-grade EV charging intelligence and slot reservations.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {featureList.map((f, idx) => (
          <div
            key={idx}
            className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-3 hover:border-emerald-500/50 transition-all"
          >
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 w-fit">{f.icon}</div>
            <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">{f.title}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
