'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import {
  Zap,
  Plus,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  PowerOff,
  Filter,
} from 'lucide-react';
import { ChargerStatus, ConnectorType } from '@/types';

export default function OwnerChargersPage() {
  const { token } = useAuth();
  const [chargers, setChargers] = useState<any[]>([]);
  const [stations, setStations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);

  // New Charger form
  const [selectedStationId, setSelectedStationId] = useState('');
  const [chargerName, setChargerName] = useState('Bay ');
  const [connectorType, setConnectorType] = useState<ConnectorType>('CCS2');
  const [powerKw, setPowerKw] = useState(60);
  const [pricingPerKwh, setPricingPerKwh] = useState(19);
  const [fixedFee, setFixedFee] = useState(50);
  const [submitting, setSubmitting] = useState(false);

  const fetchChargers = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/owner/chargers', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setChargers(data.chargers || []);
        setStations(data.stations || []);
        if (data.stations?.length > 0 && !selectedStationId) {
          setSelectedStationId(data.stations[0]._id);
        }
      }
    } catch (e) {
      console.error('Failed to fetch chargers', e);
    } finally {
      setLoading(false);
    }
  }, [token, selectedStationId]);

  useEffect(() => {
    fetchChargers();
  }, [fetchChargers]);

  const handleStatusChange = async (chargerId: string, newStatus: ChargerStatus) => {
    try {
      const res = await fetch('/api/owner/chargers', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ chargerId, status: newStatus }),
      });

      if (res.ok) {
        setChargers((prev) =>
          prev.map((c) => (c._id === chargerId ? { ...c, status: newStatus } : c))
        );
      }
    } catch (e) {
      console.error('Failed to update charger status', e);
    }
  };

  const handleCreateCharger = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStationId) return;
    setSubmitting(true);

    try {
      const res = await fetch('/api/owner/chargers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          stationId: selectedStationId,
          name: chargerName,
          connectorType,
          powerKw: Number(powerKw),
          pricingPerKwh: Number(pricingPerKwh),
          fixedFee: Number(fixedFee),
        }),
      });

      if (res.ok) {
        setShowAddModal(false);
        setChargerName('Bay ');
        fetchChargers();
      }
    } catch (e) {
      console.error('Failed to create charger', e);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredChargers = chargers.filter((c) => {
    if (statusFilter === 'ALL') return true;
    return c.status === statusFilter;
  });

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
            Operational Charging Bays ({chargers.length})
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time control over power status, maintenance flags, and bay availability.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-5 py-2.5 rounded-2xl font-extrabold text-xs text-white bg-gradient-to-r from-emerald-500 to-teal-600 shadow-md hover:scale-105 transition-all flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Charger Bay</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {['ALL', 'AVAILABLE', 'OCCUPIED', 'MAINTENANCE', 'OFFLINE'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              statusFilter === st
                ? 'bg-emerald-600 text-white shadow-md'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
            }`}
          >
            {st} ({st === 'ALL' ? chargers.length : chargers.filter((c) => c.status === st).length})
          </button>
        ))}
      </div>

      {/* Chargers Grid */}
      {loading ? (
        <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
          Loading chargers...
        </div>
      ) : filteredChargers.length === 0 ? (
        <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
          No chargers match the selected filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredChargers.map((ch) => (
            <div
              key={ch._id}
              className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span
                    className={`inline-block text-[10px] font-black px-2.5 py-0.5 rounded-full ${
                      ch.status === 'AVAILABLE'
                        ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                        : ch.status === 'OCCUPIED'
                        ? 'bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                        : 'bg-rose-50 text-rose-600 dark:bg-rose-950 dark:text-rose-400 border border-rose-200 dark:border-rose-800'
                    }`}
                  >
                    {ch.status}
                  </span>
                  <h3 className="font-black text-lg text-slate-900 dark:text-white mt-1.5">{ch.name}</h3>
                  <p className="text-xs text-slate-500">{ch.stationId?.name || 'Assigned Station'}</p>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-black text-xs">
                  {ch.powerKw}kW
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Connector:</span>
                  <span className="font-bold text-slate-900 dark:text-white">{ch.connectorType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Price per kWh:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">₹{ch.pricingPerKwh} / kWh</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Base Session Fee:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">₹{ch.fixedFee || 50}</span>
                </div>
              </div>

              {/* Status Toggle Buttons */}
              <div>
                <p className="text-[11px] font-bold text-slate-400 mb-2">Change Live Status:</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    onClick={() => handleStatusChange(ch._id, 'AVAILABLE')}
                    className={`py-1.5 rounded-xl font-bold border transition-colors ${
                      ch.status === 'AVAILABLE'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-emerald-50 dark:hover:bg-emerald-950'
                    }`}
                  >
                    Available
                  </button>
                  <button
                    onClick={() => handleStatusChange(ch._id, 'OCCUPIED')}
                    className={`py-1.5 rounded-xl font-bold border transition-colors ${
                      ch.status === 'OCCUPIED'
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-amber-50 dark:hover:bg-amber-950'
                    }`}
                  >
                    Occupied
                  </button>
                  <button
                    onClick={() => handleStatusChange(ch._id, 'MAINTENANCE')}
                    className={`py-1.5 rounded-xl font-bold border transition-colors ${
                      ch.status === 'MAINTENANCE'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950'
                    }`}
                  >
                    Maintenance
                  </button>
                  <button
                    onClick={() => handleStatusChange(ch._id, 'OFFLINE')}
                    className={`py-1.5 rounded-xl font-bold border transition-colors ${
                      ch.status === 'OFFLINE'
                        ? 'bg-slate-700 text-white border-slate-700'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    Offline
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Charger Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">Add Charger Bay</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateCharger} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Assign to Station
                </label>
                <select
                  value={selectedStationId}
                  onChange={(e) => setSelectedStationId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                >
                  {stations.map((st) => (
                    <option key={st._id} value={st._id}>
                      {st.name} ({st.city})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Bay Name / Identifier
                </label>
                <input
                  type="text"
                  required
                  value={chargerName}
                  onChange={(e) => setChargerName(e.target.value)}
                  placeholder="Bay 1 (Fast DC)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Connector Type
                  </label>
                  <select
                    value={connectorType}
                    onChange={(e) => setConnectorType(e.target.value as ConnectorType)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                  >
                    <option value="CCS2">CCS2 (DC Fast)</option>
                    <option value="Type 2">Type 2 (AC)</option>
                    <option value="CHAdeMO">CHAdeMO</option>
                    <option value="GB/T">GB/T</option>
                    <option value="Tesla Supercharger">Tesla Supercharger</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Power Output (kW)
                  </label>
                  <input
                    type="number"
                    required
                    value={powerKw}
                    onChange={(e) => setPowerKw(Number(e.target.value))}
                    min="3"
                    max="350"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Price / kWh (INR)
                  </label>
                  <input
                    type="number"
                    required
                    value={pricingPerKwh}
                    onChange={(e) => setPricingPerKwh(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Base Booking Fee (INR)
                  </label>
                  <input
                    type="number"
                    required
                    value={fixedFee}
                    onChange={(e) => setFixedFee(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 rounded-xl font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl font-extrabold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
                >
                  {submitting ? 'Creating...' : 'Save Charger'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
