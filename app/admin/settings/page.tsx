'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { Settings, ArrowLeft, CheckCircle2, AlertTriangle, ShieldCheck, Database, Bot, CreditCard, Globe } from 'lucide-react';

export default function AdminSettingsPage() {
  const { token } = useAuth();
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSettings = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/admin/settings', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        setData(json.settings || null);
      }
    } catch (e) {
      console.error('Failed to fetch admin settings', e);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const db = data?.database;
  const services = data?.services;
  const platform = data?.platform;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Bar */}
      <div>
        <Link
          href="/admin/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-500 mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Super Admin</span>
        </Link>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">
          System Diagnostics & Gateway Status
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Real-time health verification of database connectivity and external API integrations.
        </p>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-xs">
          Checking platform services...
        </div>
      ) : (
        <div className="space-y-6">
          {/* Database Health Card */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">MongoDB Primary Cluster</h3>
                  <p className="text-xs text-slate-500">Database: {db?.name} ({db?.host})</p>
                </div>
              </div>
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {db?.status}
              </span>
            </div>
          </div>

          {/* External Services Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Razorpay Gateway */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <CreditCard className="w-6 h-6 text-blue-500" />
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                    services?.razorpay?.configured
                      ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-200'
                      : 'bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400 border border-amber-200'
                  }`}
                >
                  {services?.razorpay?.mode}
                </span>
              </div>
              <h4 className="font-black text-sm text-slate-900 dark:text-white">Razorpay Payments</h4>
              <p className="text-[11px] text-slate-500">
                Key ID: {services?.razorpay?.keyId || 'Auto sandbox mode'}
              </p>
            </div>

            {/* OpenRouter AI */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <Bot className="w-6 h-6 text-purple-500" />
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                    services?.openRouterAI?.configured
                      ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-200'
                      : 'bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400 border border-blue-200'
                  }`}
                >
                  {services?.openRouterAI?.status}
                </span>
              </div>
              <h4 className="font-black text-sm text-slate-900 dark:text-white">OpenRouter AI Gateway</h4>
              <p className="text-[11px] text-slate-500">
                LLM: {services?.openRouterAI?.model}
              </p>
            </div>

            {/* OpenChargeMap */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <Globe className="w-6 h-6 text-emerald-500" />
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {services?.openChargeMap?.status}
                </span>
              </div>
              <h4 className="font-black text-sm text-slate-900 dark:text-white">Station Discovery Provider</h4>
              <p className="text-[11px] text-slate-500">
                OpenChargeMap / Internal Verified Nodes
              </p>
            </div>
          </div>

          {/* Platform Calculation Rules */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4 text-xs">
            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
              Deterministic Reachability & Calculation Engine Config
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80">
                <p className="text-slate-400">Default Safe Reserve</p>
                <p className="text-base font-bold text-slate-900 dark:text-white">
                  {platform?.defaultReservePercent || 15}% SOC
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80">
                <p className="text-slate-400">Base Reservation Fee</p>
                <p className="text-base font-bold text-slate-900 dark:text-white">
                  ₹{platform?.baseFeeInr || 50}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80">
                <p className="text-slate-400">Default Energy Tariff</p>
                <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                  ₹{platform?.kwhBasePriceInr || 18} / kWh
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
