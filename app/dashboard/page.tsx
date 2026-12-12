'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import {
  Zap,
  Car,
  BatteryCharging,
  Calendar,
  Clock,
  Navigation,
  ShieldCheck,
  CreditCard,
  Plus,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';

export default function UserDashboardPage() {
  const { user, token } = useAuth();
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;

    const fetchData = async () => {
      try {
        const [vRes, bRes] = await Promise.all([
          fetch('/api/vehicles', { headers: { Authorization: `Bearer ${token}` } }),
          fetch('/api/bookings', { headers: { Authorization: `Bearer ${token}` } }),
        ]);

        if (vRes.ok) {
          const vData = await vRes.json();
          setVehicles(vData.vehicles || []);
        }
        if (bRes.ok) {
          const bData = await bRes.json();
          setBookings(bData.bookings || []);
        }
      } catch (e) {
        console.error('Dashboard fetch error', e);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [token]);

  const defaultVehicle = vehicles.find((v) => v.isDefault) || vehicles[0];
  const upcomingBooking = bookings.find((b) => ['CONFIRMED', 'UPCOMING', 'CHARGING'].includes(b.status));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white">
            Welcome, {user?.name || 'EV Driver'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time battery reachability, active reservations, and vehicle metrics.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/find-charger"
            className="px-5 py-2.5 rounded-2xl font-extrabold text-xs text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:scale-105 shadow-md transition-all flex items-center gap-2"
          >
            <Zap className="w-4 h-4" />
            <span>Find Charger Now</span>
          </Link>
        </div>
      </div>

      {/* Main Grid Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Vehicle & Battery Card */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
              <Car className="w-4 h-4" />
              Active EV Vehicle
            </span>
            <Link href="/vehicles" className="text-[11px] font-bold text-slate-400 hover:text-emerald-500">
              Manage Vehicles
            </Link>
          </div>

          {defaultVehicle ? (
            <div className="space-y-3">
              <div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">
                  {defaultVehicle.make} {defaultVehicle.vehicleModel || defaultVehicle.model}
                </h3>
                <p className="text-xs text-slate-500">
                  {defaultVehicle.batteryCapacityKwh} kWh • {defaultVehicle.vehicleEfficiencyKmPerKwh} km/kWh
                </p>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Current Battery State</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {defaultVehicle.currentBatteryPercent}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{ width: `${defaultVehicle.currentBatteryPercent}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-6 space-y-2 text-slate-400">
              <Car className="w-8 h-8 mx-auto" />
              <p className="text-xs">No EV vehicles added yet.</p>
              <Link
                href="/vehicles"
                className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500 hover:underline"
              >
                <Plus className="w-3.5 h-3.5" /> Add First Vehicle
              </Link>
            </div>
          )}
        </div>

        {/* Upcoming Booking Card */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-4 h-4" />
              Upcoming Reservation
            </span>
            <Link href="/bookings" className="text-[11px] font-bold text-slate-400 hover:text-blue-500">
              History
            </Link>
          </div>

          {upcomingBooking ? (
            <div className="space-y-3">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                {upcomingBooking.status}
              </span>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  {upcomingBooking.stationId?.name || 'Charging Hub'}
                </h3>
                <p className="text-xs text-slate-500">
                  ID: {upcomingBooking.bookingId} • ₹{upcomingBooking.estimatedCost}
                </p>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-blue-500" />
                  {new Date(upcomingBooking.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                <Link
                  href={`/booking/${upcomingBooking._id}`}
                  className="font-bold text-blue-500 hover:underline flex items-center gap-1"
                >
                  <span>View Pass</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="text-center py-6 space-y-2 text-slate-400">
              <Calendar className="w-8 h-8 mx-auto" />
              <p className="text-xs">No active reservations.</p>
              <Link
                href="/find-charger"
                className="inline-flex items-center gap-1 text-xs font-bold text-blue-500 hover:underline"
              >
                Reserve Charging Slot
              </Link>
            </div>
          )}
        </div>

        {/* Quick Quick Intelligence Tool Card */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-950 text-white p-6 rounded-3xl border border-slate-800 shadow-xl flex flex-col justify-between">
          <div className="space-y-2">
            <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1">
              <Zap className="w-4 h-4 text-amber-400" />
              Quick Reachability Check
            </span>
            <p className="text-xs text-slate-300">
              Calculate whether your battery can safely reach your next destination.
            </p>
          </div>

          <div className="pt-4">
            <Link
              href="/find-charger"
              className="block w-full py-3 text-center rounded-2xl font-bold text-xs text-slate-900 bg-emerald-400 hover:bg-emerald-300 transition-colors shadow-md"
            >
              Launch Reachability Engine
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
