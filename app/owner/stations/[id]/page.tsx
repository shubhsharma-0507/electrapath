'use client';

import React, { useEffect, useState, use, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import dynamic from 'next/dynamic';
import {
  Building2,
  Zap,
  ShieldCheck,
  ArrowLeft,
  Plus,
  PowerOff,
  MapPin,
  AlertCircle,
  CheckCircle2,
  Edit3,
  Trash2,
  Sparkles,
  Phone,
  Clock,
  X,
  Info,
} from 'lucide-react';
import type { PickedPlace } from '@/components/map/PlaceSearch';
import { StatusBadge } from '@/components/StatusBadge';
import { ConnectorType, ChargerStatus } from '@/types';

const LocationPicker = dynamic(() => import('@/components/map/LocationPicker'), {
  ssr: false,
  loading: () => <div className="h-[340px] rounded-2xl bg-slate-100 dark:bg-slate-800" />,
});

export default function OwnerStationManagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { token, isLoading: authLoading } = useAuth();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [station, setStation] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  // Edit location state
  const [editLoc, setEditLoc] = useState(false);
  const [newPlace, setNewPlace] = useState<PickedPlace | null>(null);
  const [savingLoc, setSavingLoc] = useState(false);

  // Edit Station Details Modal State
  const [showEditStationModal, setShowEditStationModal] = useState(false);
  const [savingStation, setSavingStation] = useState(false);
  const [editName, setEditName] = useState('');
  const [editOperator, setEditOperator] = useState('');
  const [editContactPhone, setEditContactPhone] = useState('');
  const [editOperatingHours, setEditOperatingHours] = useState('24/7');
  const [editAddress, setEditAddress] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editAmenities, setEditAmenities] = useState('');

  // Add Charger Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [name, setName] = useState('Bay ');
  const [connectorType, setConnectorType] = useState<ConnectorType>('CCS2');
  const [powerKw, setPowerKw] = useState(60);
  const [pricingPerKwh, setPricingPerKwh] = useState(19);
  const [submitting, setSubmitting] = useState(false);

  // Edit Charger Modal State
  const [showEditChargerModal, setShowEditChargerModal] = useState(false);
  const [savingCharger, setSavingCharger] = useState(false);
  const [editingChargerId, setEditingChargerId] = useState('');
  const [editChargerName, setEditChargerName] = useState('');
  const [editChargerConnector, setEditChargerConnector] = useState<ConnectorType>('CCS2');
  const [editChargerPower, setEditChargerPower] = useState(60);
  const [editChargerPrice, setEditChargerPrice] = useState(19);
  const [editChargerFixedFee, setEditChargerFixedFee] = useState(0);
  const [editChargerStatus, setEditChargerStatus] = useState<ChargerStatus>('AVAILABLE');

  const authHeaders = useCallback(
    (): Record<string, string> => (token ? { Authorization: `Bearer ${token}` } : {}),
    [token]
  );

  const fetchStation = useCallback(() => {
    if (authLoading) return;
    fetch(`/api/stations/${id}`, { headers: authHeaders() })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Could not load station');
        setStation(d.station || null);
        if (d.station) {
          setEditName(d.station.name || '');
          setEditOperator(d.station.operator || '');
          setEditContactPhone(d.station.contactPhone || '');
          setEditOperatingHours(d.station.operatingHours || '24/7');
          setEditAddress(d.station.address || '');
          setEditCity(d.station.city || '');
          setEditAmenities((d.station.amenities || []).join(', '));
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id, authLoading, authHeaders]);

  useEffect(() => {
    fetchStation();
  }, [fetchStation]);

  const handleStatusToggle = async (chargerId: string, status: ChargerStatus) => {
    try {
      const res = await fetch('/api/owner/chargers', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ chargerId, status }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || 'Could not update charger status');
      fetchStation();
    } catch (e: any) {
      setError(e.message);
    }
  };

  const handleSaveLocation = async () => {
    if (!newPlace) return;
    setSavingLoc(true);
    setError('');
    try {
      const res = await fetch('/api/owner/stations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          stationId: id,
          latitude: newPlace.lat,
          longitude: newPlace.lng,
          ...(newPlace.address ? { address: newPlace.address } : {}),
          ...(newPlace.city ? { city: newPlace.city } : {}),
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || 'Could not update location');
      setNotice(
        d.sentForReverification
          ? 'Location updated. The station is back to PENDING until an admin re-verifies the new location.'
          : 'Location updated.'
      );
      setEditLoc(false);
      setNewPlace(null);
      fetchStation();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSavingLoc(false);
    }
  };

  const handleSaveStationDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingStation(true);
    setError('');
    try {
      const res = await fetch('/api/owner/stations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          stationId: id,
          name: editName,
          operator: editOperator,
          contactPhone: editContactPhone,
          operatingHours: editOperatingHours,
          address: editAddress,
          city: editCity,
          amenities: editAmenities.split(',').map((s) => s.trim()).filter(Boolean),
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || 'Could not update station details');
      setNotice(
        d.sentForReverification
          ? 'Station details updated! Your changes have been sent to Admin for approval and will appear as an update request.'
          : 'Station details updated successfully!'
      );
      setShowEditStationModal(false);
      fetchStation();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSavingStation(false);
    }
  };

  const handleAddCharger = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/owner/chargers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          stationId: id,
          name,
          connectorType,
          powerKw: Number(powerKw),
          pricingPerKwh: Number(pricingPerKwh),
          fixedFee: 0,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || 'Could not add charger');
      setShowAddModal(false);
      setName('Bay ');
      setNotice('New charger bay added successfully.');
      fetchStation();
    } catch (err: any) {
      setError(err.message);
      setShowAddModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditChargerModal = (c: any) => {
    setEditingChargerId(c._id);
    setEditChargerName(c.name || '');
    setEditChargerConnector(c.connectorType || 'CCS2');
    setEditChargerPower(c.powerKw || 60);
    setEditChargerPrice(c.pricingPerKwh || 18);
    setEditChargerFixedFee(c.fixedFee || 0);
    setEditChargerStatus(c.status || 'AVAILABLE');
    setShowEditChargerModal(true);
  };

  const handleSaveCharger = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCharger(true);
    setError('');
    try {
      const res = await fetch('/api/owner/chargers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          chargerId: editingChargerId,
          name: editChargerName,
          connectorType: editChargerConnector,
          powerKw: Number(editChargerPower),
          pricingPerKwh: Number(editChargerPrice),
          fixedFee: Number(editChargerFixedFee),
          status: editChargerStatus,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || 'Could not update charger');
      setNotice('Charger bay updated successfully.');
      setShowEditChargerModal(false);
      fetchStation();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSavingCharger(false);
    }
  };

  const handleDeleteCharger = async (chargerId: string, chargerName: string) => {
    if (!confirm(`Are you sure you want to delete charger bay "${chargerName}"?`)) return;
    setError('');
    try {
      const res = await fetch(`/api/owner/chargers?chargerId=${chargerId}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || 'Could not delete charger');
      setNotice(`Charger "${chargerName}" deleted.`);
      fetchStation();
    } catch (e: any) {
      setError(e.message);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Navigation Bar */}
      <div>
        <Link
          href="/owner/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-500 mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Owner Dashboard</span>
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-slate-900 dark:text-white">Manage Station Hub</h1>
            <p className="text-xs text-slate-500 mt-1">{station?.name}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <button
              onClick={() => setShowEditStationModal(true)}
              className="px-4 py-2.5 rounded-2xl font-extrabold text-xs text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-750 transition-all flex items-center gap-1.5"
            >
              <Edit3 className="w-4 h-4 text-emerald-500" />
              <span>Edit Station Details</span>
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2.5 rounded-2xl font-extrabold text-xs text-white bg-gradient-to-r from-emerald-500 to-teal-600 shadow-md hover:scale-105 transition-all flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Charger</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
        </div>
      )}
      {notice && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> {notice}
        </div>
      )}

      {/* Pending Update Request Banner */}
      {station?.updateRequest && station.updateRequest.status === 'PENDING' && (
        <div className="p-5 rounded-3xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 shadow-lg space-y-1.5 text-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2 font-black text-sm">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Update Request Sent to Admin for Approval</span>
          </div>
          <p className="text-[11px] opacity-90">
            <strong>Proposed Changes:</strong> {station.updateRequest.notes}
          </p>
          <p className="text-[10px] text-amber-700 dark:text-amber-400">
            The administrator will review your changes. Once verified, the updated information will immediately appear live to drivers.
          </p>
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl">Loading station...</div>
      ) : (
        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <StatusBadge status={station?.verificationStatus || 'PENDING'} />
                {station?.verificationStatus === 'PENDING' && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300">
                    Awaiting Admin Approval
                  </span>
                )}
              </div>
              <h3 className="font-black text-2xl text-slate-900 dark:text-white pt-1">{station?.name}</h3>
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                <span>{station?.address}, {station?.city} • Hours: {station?.operatingHours}</span>
              </p>
              <p className="text-xs text-slate-400 flex items-center gap-3 pt-0.5">
                <span>Operator: <strong>{station?.operator || 'Not set'}</strong></span>
                {station?.contactPhone && (
                  <span className="flex items-center gap-1">
                    <Phone className="w-3 h-3 text-slate-400" />
                    <span>{station.contactPhone}</span>
                  </span>
                )}
              </p>
              {station?.location?.coordinates && (
                <p className="text-[11px] text-slate-400 font-mono flex items-center gap-1.5 pt-1">
                  <MapPin className="w-3 h-3 text-emerald-500" />
                  {station.location.coordinates[1].toFixed(6)}, {station.location.coordinates[0].toFixed(6)}
                  <button onClick={() => setEditLoc((v) => !v)} className="ml-2 font-sans font-bold text-emerald-600 underline">
                    {editLoc ? 'Cancel' : 'Correct location on map'}
                  </button>
                </p>
              )}
              {station?.rejectionReason && station.verificationStatus !== 'APPROVED' && (
                <p className="text-[11px] text-rose-600 font-medium">Rejection Reason: {station.rejectionReason}</p>
              )}
              {station?.amenities && station.amenities.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {station.amenities.map((a: string, aIdx: number) => (
                    <span key={aIdx} className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-medium">
                      • {a}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => setShowEditStationModal(true)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 flex-shrink-0 self-start"
            >
              <Edit3 className="w-3.5 h-3.5 text-emerald-500" />
              <span>Edit Details</span>
            </button>
          </div>

          {/* Location Picker Inline Section */}
          {editLoc && (
            <div className="space-y-3 p-5 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Pick the correct location on the map</p>
              <LocationPicker
                value={newPlace ? { lat: newPlace.lat, lng: newPlace.lng } : null}
                onChange={setNewPlace}
                height={340}
              />
              {station?.verificationStatus === 'APPROVED' && (
                <p className="text-[11px] text-amber-700">Changing the GPS coordinates on an approved station submits an update request to Admin for re-verification.</p>
              )}
              <div className="flex gap-2">
                <button
                  onClick={handleSaveLocation}
                  disabled={!newPlace || savingLoc}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 disabled:opacity-50"
                >
                  {savingLoc ? 'Saving...' : 'Save New Location'}
                </button>
                <button
                  onClick={() => setEditLoc(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-500 bg-white dark:bg-slate-800 border"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Installed Charging Bays List */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                Installed Charging Bays ({station?.chargers?.length || 0})
              </h4>
              <button
                onClick={() => setShowAddModal(true)}
                className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Bay
              </button>
            </div>

            {station?.chargers?.length === 0 ? (
              <p className="text-xs text-slate-400">No chargers installed yet. Click "Add Charger" to configure bays.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {station?.chargers?.map((c: any) => (
                  <div
                    key={c._id}
                    className="p-5 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700/60 space-y-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-slate-900 dark:text-white">{c.name}</span>
                      <span className="font-black text-emerald-600 dark:text-emerald-400">{c.powerKw} kW DC</span>
                    </div>

                    <div className="flex justify-between text-slate-500">
                      <span>Connector: <strong>{c.connectorType}</strong></span>
                      <span className="font-extrabold text-slate-800 dark:text-slate-200">₹{c.pricingPerKwh} / kWh</span>
                    </div>

                    <div className="flex items-center justify-between pt-2.5 border-t border-slate-200 dark:border-slate-700">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${c.status === 'AVAILABLE' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                        <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Status: {c.status}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditChargerModal(c)}
                          className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 hover:bg-slate-100 flex items-center gap-1 shadow-sm"
                        >
                          <Edit3 className="w-3 h-3 text-emerald-500" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusToggle(c._id, c.status === 'AVAILABLE' ? 'MAINTENANCE' : 'AVAILABLE')}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold text-white ${c.status === 'AVAILABLE' ? 'bg-amber-600' : 'bg-emerald-600'}`}
                        >
                          {c.status === 'AVAILABLE' ? 'Set Maintenance' : 'Set Available'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCharger(c._id, c.name)}
                          className="p-1 rounded-lg text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-950/40"
                          title="Delete Bay"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* EDIT STATION DETAILS MODAL */}
      {/* ============================================================ */}
      {showEditStationModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-7 w-full max-w-lg shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-emerald-500" />
                <span>Edit Station Details</span>
              </h3>
              <button onClick={() => setShowEditStationModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-[11px] text-slate-500">
              Update your station details below. When you submit changes, an update request is sent to the Admin team for review and approval.
            </p>

            <form onSubmit={handleSaveStationDetails} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Station Hub Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="e.g. ElectraPath Freeganj Charging Point"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Operator Name</label>
                  <input
                    type="text"
                    value={editOperator}
                    onChange={(e) => setEditOperator(e.target.value)}
                    placeholder="e.g. Rajiv EV Services"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={editContactPhone}
                    onChange={(e) => setEditContactPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    placeholder="e.g. Ujjain"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Operating Hours</label>
                  <input
                    type="text"
                    value={editOperatingHours}
                    onChange={(e) => setEditOperatingHours(e.target.value)}
                    placeholder="e.g. 24/7 or 06:00 - 23:00"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Street Address</label>
                <input
                  type="text"
                  required
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  placeholder="e.g. Madhav Club Road, Freeganj"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Amenities (comma-separated)
                </label>
                <input
                  type="text"
                  value={editAmenities}
                  onChange={(e) => setEditAmenities(e.target.value)}
                  placeholder="Restroom, Tea Stall, Convenience Store, Waiting Lounge"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowEditStationModal(false)}
                  className="px-4 py-2.5 rounded-xl font-bold text-slate-500 bg-slate-100 dark:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingStation}
                  className="px-5 py-2.5 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-1.5"
                >
                  {savingStation ? 'Submitting...' : 'Submit Update Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* EDIT CHARGER BAY MODAL */}
      {/* ============================================================ */}
      {showEditChargerModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Zap className="w-4 h-4 text-emerald-500" />
                <span>Edit Charger Bay</span>
              </h3>
              <button onClick={() => setShowEditChargerModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCharger} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Bay Identifier</label>
                <input
                  type="text"
                  required
                  value={editChargerName}
                  onChange={(e) => setEditChargerName(e.target.value)}
                  placeholder="Bay 1 - DC Ultra Fast 60kW"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Connector</label>
                  <select
                    value={editChargerConnector}
                    onChange={(e) => setEditChargerConnector(e.target.value as ConnectorType)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                  >
                    <option value="CCS2">CCS2</option>
                    <option value="Type 2">Type 2</option>
                    <option value="CHAdeMO">CHAdeMO</option>
                    <option value="GB/T">GB/T</option>
                    <option value="Tesla Supercharger">Tesla</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Power (kW)</label>
                  <input
                    type="number"
                    required
                    value={editChargerPower}
                    onChange={(e) => setEditChargerPower(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Price / kWh (₹)</label>
                  <input
                    type="number"
                    required
                    value={editChargerPrice}
                    onChange={(e) => setEditChargerPrice(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Fixed Fee (₹)</label>
                  <input
                    type="number"
                    value={editChargerFixedFee}
                    onChange={(e) => setEditChargerFixedFee(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Bay Status</label>
                <select
                  value={editChargerStatus}
                  onChange={(e) => setEditChargerStatus(e.target.value as ChargerStatus)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                >
                  <option value="AVAILABLE">AVAILABLE</option>
                  <option value="MAINTENANCE">MAINTENANCE</option>
                  <option value="OFFLINE">OFFLINE</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowEditChargerModal(false)}
                  className="px-4 py-2 rounded-xl font-bold text-slate-500 bg-slate-100 dark:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCharger}
                  className="px-5 py-2 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
                >
                  {savingCharger ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* ADD CHARGER MODAL */}
      {/* ============================================================ */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">Add Charger Bay to Station</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddCharger} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Bay Identifier</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Bay 2 - Ultra-Fast DC 60kW"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Connector</label>
                  <select
                    value={connectorType}
                    onChange={(e) => setConnectorType(e.target.value as ConnectorType)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                  >
                    <option value="CCS2">CCS2</option>
                    <option value="Type 2">Type 2</option>
                    <option value="CHAdeMO">CHAdeMO</option>
                    <option value="GB/T">GB/T</option>
                    <option value="Tesla Supercharger">Tesla</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Power (kW)</label>
                  <input
                    type="number"
                    required
                    value={powerKw}
                    onChange={(e) => setPowerKw(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Price / kWh (INR)</label>
                <input
                  type="number"
                  required
                  value={pricingPerKwh}
                  onChange={(e) => setPricingPerKwh(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl font-bold text-slate-500 bg-slate-100 dark:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Add Charger'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}