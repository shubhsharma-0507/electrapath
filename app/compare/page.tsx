'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Zap,
  BatteryCharging,
  Clock,
  Navigation,
  ShieldCheck,
  Star,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export default function CompareStationsPage() {
  const [stations, setStations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const fetchStations = useCallback(async () => {
    try {
      const res = await fetch('/api/stations');
      if (res.ok) {
        const data = await res.json();
        const list = data.stations || [];
        setStations(list);
        if (list.length >= 2) {
          setSelectedIds([list[0]._id, list[1]._id]);
        } else if (list.length === 1) {
          setSelectedIds([list[0]._id]);
        }
      }
    } catch (e) {
      console.error('Failed to fetch stations for comparison', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStations();
  }, [fetchStations]);

  const selectedStations = stations.filter((s) => selectedIds.includes(s._id));

  const toggleSelectStation = (id: string) => {
    if (selectedIds.includes(id)) {
      if (selectedIds.length > 1) {
        setSelectedIds(selectedIds.filter((sId) => sId !== id));
      }
    } else {
      if (selectedIds.length < 3) {
        setSelectedIds([...selectedIds, id]);
      } else {
        setSelectedIds([selectedIds[1], selectedIds[2], id]);
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Bar */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-6">
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">
          Compare Charging Stations
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Side-by-side comparison of charging speed, tariff, bay availability, and reachability.
        </p>
      </div>

      {/* Station Selector Pills */}
      <div>
        <p className="text-xs font-bold text-slate-400 mb-2">Select up to 3 stations to compare:</p>
        <div className="flex flex-wrap items-center gap-2">
          {stations.map((st) => {
            const isSelected = selectedIds.includes(st._id);
            return (
              <button
                key={st._id}
                onClick={() => toggleSelectStation(st._id)}
                className={`px-3.5 py-1.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-emerald-600 text-white shadow-md ring-2 ring-emerald-400'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
                }`}
              >
                <Zap className="w-3.5 h-3.5 text-emerald-400" />
                <span>{st.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Comparison Grid */}
      {loading ? (
        <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-xs">
          Loading comparison matrix...
        </div>
      ) : selectedStations.length === 0 ? (
        <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-xs">
          Please select at least one charging station above.
        </div>
      ) : (
        <div className={`grid grid-cols-1 md:grid-cols-${selectedStations.length} gap-6`}>
          {selectedStations.map((st) => {
            const chargers = st.chargers || [];
            const maxPower = chargers.reduce((max: number, c: any) => Math.max(max, c.powerKw || 0), 0);
            const availableCount = chargers.filter((c: any) => c.status === 'AVAILABLE').length;
            const minTariff = chargers.reduce((min: number, c: any) => Math.min(min, c.pricingPerKwh || 18), 18);

            return (
              <div
                key={st._id}
                className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-5 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div>
                    <span className="inline-block text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                      {st.city} Hub
                    </span>
                    <h3 className="font-black text-xl text-slate-900 dark:text-white mt-2">
                      {st.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">{st.address}</p>
                  </div>

                  {/* Rating */}
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-500">
                    <Star className="w-4 h-4 fill-amber-500" />
                    <span>{st.rating} ({st.reviewCount || 0} reviews)</span>
                  </div>

                  {/* Specs List */}
                  <div className="space-y-2.5 text-xs pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/80">
                      <span className="text-slate-400">Peak Fast Charge:</span>
                      <span className="font-extrabold text-blue-600 dark:text-blue-400">{maxPower} kW</span>
                    </div>

                    <div className="flex justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/80">
                      <span className="text-slate-400">Available Bays:</span>
                      <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                        {availableCount} of {chargers.length} Free
                      </span>
                    </div>

                    <div className="flex justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/80">
                      <span className="text-slate-400">Energy Tariff:</span>
                      <span className="font-extrabold text-slate-900 dark:text-white">
                        ₹{minTariff} / kWh
                      </span>
                    </div>

                    <div className="flex justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/80">
                      <span className="text-slate-400">Operating Hours:</span>
                      <span className="font-bold text-slate-900 dark:text-white">{st.operatingHours}</span>
                    </div>

                    <div className="flex justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/80">
                      <span className="text-slate-400">Supported Connectors:</span>
                      <span className="font-bold text-slate-900 dark:text-white truncate max-w-[150px]">
                        {Array.from(new Set(chargers.map((c: any) => c.connectorType))).join(', ') || 'CCS2'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                  <Link
                    href={`/stations/${st._id}`}
                    className="w-full py-3 rounded-2xl font-extrabold text-xs text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-md flex items-center justify-center gap-2 transition-all"
                  >
                    <span>View & Reserve Slot</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
