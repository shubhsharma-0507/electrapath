'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import {
  DollarSign,
  ArrowLeft,
  CreditCard,
  Building2,
  CheckCircle2,
  ArrowUpRight,
  TrendingUp,
} from 'lucide-react';

export default function OwnerRevenuePage() {
  const { token } = useAuth();
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchRevenue = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/owner/revenue', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {
      console.error('Failed to fetch revenue', e);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchRevenue();
  }, [fetchRevenue]);

  const metrics = data?.metrics || {
    totalGrossRevenue: 0,
    platformFee: 0,
    netPayout: 0,
    totalTransactions: 0,
    completedBookingsCount: 0,
  };

  const stationBreakdown = data?.stationBreakdown || [];
  const transactions = data?.transactions || [];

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
            Revenue & Settlements
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Audited financial ledger derived directly from verified Razorpay charging transactions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3.5 py-1.5 rounded-2xl text-xs font-bold bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
            Real Settlement Engine Active
          </span>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-2">
          <p className="text-xs font-bold text-slate-400">Gross Charging Revenue</p>
          <p className="text-3xl font-black text-slate-900 dark:text-white">
            ₹{metrics.totalGrossRevenue.toLocaleString()}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-2">
          <p className="text-xs font-bold text-slate-400">Platform Gateway Fee (5%)</p>
          <p className="text-3xl font-black text-slate-500">
            -₹{metrics.platformFee.toLocaleString()}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-2">
          <p className="text-xs font-bold text-slate-400">Net Owner Payout</p>
          <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
            ₹{metrics.netPayout.toLocaleString()}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-2">
          <p className="text-xs font-bold text-slate-400">Verified Transactions</p>
          <p className="text-3xl font-black text-blue-600 dark:text-blue-400">
            {metrics.totalTransactions}
          </p>
        </div>
      </div>

      {/* Hub Performance Breakdown */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-5">
        <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
          Revenue Breakdown by Charging Hub
        </h3>

        {stationBreakdown.length === 0 ? (
          <p className="text-xs text-slate-400">No station transaction records available yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {stationBreakdown.map((sb: any) => (
              <div
                key={sb.name}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 space-y-2"
              >
                <p className="font-black text-sm text-slate-900 dark:text-white">{sb.name}</p>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500">Completed Sessions:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{sb.bookingsCount}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500">Gross Volume:</span>
                  <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                    ₹{sb.revenue.toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Transactions Ledger */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-5">
        <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
          Verified Razorpay Payment Ledger
        </h3>

        {loading ? (
          <div className="p-8 text-center text-slate-400 text-xs">Loading payment transactions...</div>
        ) : transactions.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            No payments received yet. Drivers will pay via Razorpay checkout when reserving slots.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {transactions.map((tx: any) => (
              <div key={tx._id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {tx.razorpayPaymentId}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                      {tx.status}
                    </span>
                  </div>
                  <p className="text-slate-500 mt-0.5">
                    Order Ref: {tx.razorpayOrderId} • Date:{' '}
                    {new Date(tx.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-black text-sm text-slate-900 dark:text-white">₹{tx.amount}</p>
                  <p className="text-[10px] text-slate-400">Razorpay Verified</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
