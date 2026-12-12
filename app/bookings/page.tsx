'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { Calendar, Clock, MapPin, QrCode, ArrowRight } from 'lucide-react';

export default function BookingsHistoryPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;

    fetch('/api/bookings', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => setBookings(data.bookings || []))
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">My Reservations & History</h1>
        <p className="text-xs text-slate-500 mt-1">View active passes, upcoming slots, and past charging invoices.</p>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl">
          Loading booking history...
        </div>
      ) : bookings.length === 0 ? (
        <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
          No bookings found.
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div
              key={b._id}
              className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    {b.status}
                  </span>
                  <span className="text-xs font-mono text-slate-400">ID: {b.bookingId}</span>
                </div>
                <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">{b.stationId?.name}</h3>
                <p className="text-xs text-slate-500">
                  {b.chargerId?.name} ({b.chargerId?.powerKw} kW) • {new Date(b.startTime).toLocaleString()}
                </p>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-lg font-black text-slate-900 dark:text-white">₹{b.estimatedCost}</p>
                  <p className="text-[10px] text-slate-400">Paid via Razorpay</p>
                </div>
                <Link
                  href={`/booking/${b._id}`}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-600 shadow-md flex items-center gap-1"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>View Pass</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
