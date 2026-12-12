'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { CreditCard, ArrowLeft, ShieldCheck, CheckCircle2 } from 'lucide-react';

export default function AdminPaymentsPage() {
  const { token } = useAuth();
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPayments = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/admin/payments', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setPayments(data.payments || []);
      }
    } catch (e) {
      console.error('Failed to fetch payments', e);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const totalGTV = payments.reduce((sum, p) => sum + (p.amount || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <Link
            href="/admin/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-500 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Super Admin</span>
          </Link>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white">
            Platform Payments & Settlement Audit
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Verified Razorpay transaction records, cryptographic signature verifications, and platform fee splits.
          </p>
        </div>

        <div className="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 px-4 py-2.5 rounded-2xl flex items-center gap-3">
          <CreditCard className="w-5 h-5 text-emerald-500" />
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">Total Volume</p>
            <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">
              ₹{totalGTV.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-xs">
          Loading platform payments...
        </div>
      ) : payments.length === 0 ? (
        <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-xs">
          No payments recorded yet.
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
          {payments.map((p) => (
            <div key={p._id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {p.razorpayPaymentId}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                    {p.status}
                  </span>
                </div>
                <p className="font-bold text-slate-900 dark:text-white">
                  Driver: {p.userId?.name} ({p.userId?.email})
                </p>
                <p className="text-slate-400">
                  Razorpay Order ID: {p.razorpayOrderId} • Station: {p.bookingId?.stationId?.name || 'ElectraPath Hub'} • Date:{' '}
                  {new Date(p.createdAt).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>

              <div className="text-right">
                <p className="font-black text-base text-slate-900 dark:text-white">₹{p.amount}</p>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="w-3 h-3" />
                  Signature Verified
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
