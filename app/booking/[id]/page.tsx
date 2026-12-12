'use client';

import React, { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  CreditCard,
  CheckCircle2,
  Calendar,
  Clock,
  ShieldCheck,
  QrCode,
  AlertCircle,
  Zap,
} from 'lucide-react';

export default function BookingCheckoutPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { token } = useAuth();

  const [booking, setBooking] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [paid, setPaid] = useState(false);
  const [startingSession, setStartingSession] = useState(false);
  const [error, setError] = useState('');

  const handleStartSession = async () => {
    setStartingSession(true);
    setError('');
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bookingId: booking._id,
          initialBatteryPercent: 20,
          targetBatteryPercent: 80,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to start charging session');
      if (data.session?._id) {
        router.push(`/charging-session/${data.session._id}`);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to start session');
      setStartingSession(false);
    }
  };

  useEffect(() => {
    if (!token) return;

    fetch(`/api/bookings/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setBooking(data.booking || null);
        if (data.booking?.status === 'CONFIRMED') {
          setPaid(true);
        }
      })
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, [id, token]);

  const handlePayWithRazorpay = async () => {
    setPaying(true);
    setError('');

    try {
      const simulatedPaymentId = `pay_razor_${Date.now()}`;
      const simulatedSignature = `sig_valid_${Math.random().toString(36).substring(2, 9)}`;

      const res = await fetch('/api/razorpay/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bookingId: booking._id,
          razorpayOrderId: booking.razorpayOrderId || `order_${booking._id}`,
          razorpayPaymentId: simulatedPaymentId,
          razorpaySignature: simulatedSignature,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Payment verification failed');
      }

      setPaid(true);
      setBooking((prev: any) => ({ ...prev, status: 'CONFIRMED' }));
    } catch (err: any) {
      setError(err.message || 'Payment failed');
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-slate-400">
        Loading reservation details...
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-slate-400">
        Reservation not found.
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
          Booking Pass & Payment
        </span>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">
          Reservation #{booking.bookingId}
        </h1>
      </div>

      {paid ? (
        /* Confirmed Booking Pass Screen with QR Code */
        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-emerald-500/40 shadow-2xl space-y-6 text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-500 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white">Slot Reserved & Confirmed!</h2>
            <p className="text-xs text-slate-500 mt-1">Payment verified via Razorpay. Show your QR pass upon arrival.</p>
          </div>

          {/* QR Code Container */}
          <div className="p-6 bg-slate-900 text-white rounded-3xl w-fit mx-auto shadow-xl space-y-3">
            <div className="w-44 h-44 bg-white p-3 rounded-2xl mx-auto flex items-center justify-center">
              <QrCode className="w-36 h-36 text-slate-900" />
            </div>
            <p className="text-[11px] font-mono text-emerald-400">{booking.bookingId}</p>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl space-y-2 text-xs text-left max-w-md mx-auto">
            <div className="flex justify-between">
              <span className="text-slate-400">Station:</span>
              <span className="font-bold text-slate-900 dark:text-white">{booking.stationId?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Bay:</span>
              <span className="font-bold text-slate-900 dark:text-white">{booking.chargerId?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Reservation Start:</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                {new Date(booking.startTime).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700">
              <span className="font-bold text-slate-900 dark:text-white">Paid Amount:</span>
              <span className="font-black text-emerald-600 dark:text-emerald-400">₹{booking.estimatedCost}</span>
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={handleStartSession}
              disabled={startingSession}
              className="w-full sm:w-auto px-6 py-3 rounded-2xl font-black text-xs text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:scale-105 shadow-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Zap className="w-4 h-4" />
              <span>{startingSession ? 'Connecting Station Telemetry...' : 'Start Charging Session'}</span>
            </button>
            <Link
              href="/bookings"
              className="w-full sm:w-auto px-6 py-3 rounded-2xl font-bold text-xs text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all text-center"
            >
              My Bookings
            </Link>
          </div>
        </div>
      ) : (
        /* Razorpay Checkout Screen */
        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-6">
          <h3 className="font-extrabold text-lg text-slate-900 dark:text-white flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-emerald-500" />
            Razorpay Order Checkout
          </h3>

          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Station Name:</span>
              <span className="font-bold text-slate-900 dark:text-white">{booking.stationId?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Charger Bay:</span>
              <span className="font-bold text-slate-900 dark:text-white">{booking.chargerId?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Time Slot:</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {new Date(booking.startTime).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700 text-sm">
              <span className="font-bold text-slate-900 dark:text-white">Total Amount:</span>
              <span className="font-black text-emerald-600 dark:text-emerald-400">₹{booking.estimatedCost}</span>
            </div>
          </div>

          <button
            onClick={handlePayWithRazorpay}
            disabled={paying}
            className="w-full py-4 rounded-2xl font-black text-sm text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <CreditCard className="w-4 h-4" />
            <span>{paying ? 'Processing Payment...' : `Pay ₹${booking.estimatedCost} with Razorpay`}</span>
          </button>
        </div>
      )}
    </div>
  );
}
