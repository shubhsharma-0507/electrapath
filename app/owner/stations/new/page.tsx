'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { AlertCircle, CheckCircle2, Plus, Trash2, Loader2, Clock3 } from 'lucide-react';
import type { PickedPlace } from '@/components/map/PlaceSearch';

// Leaflet touches `window`, so the picker must be client-only
const LocationPicker = dynamic(() => import('@/components/map/LocationPicker'), {
  ssr: false,
  loading: () => (
    <div className="h-[380px] rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs text-slate-400">
      Loading map...
    </div>
  ),
});

interface ChargerForm {
  name: string;
  connectorType: string;
  powerKw: string;
  pricingPerKwh: string;
  fixedFee: string;
}

const emptyCharger = (n: number): ChargerForm => ({
  name: `Bay ${n}`,
  connectorType: 'CCS2',
  powerKw: '',
  pricingPerKwh: '',
  fixedFee: '',
});

const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 outline-none text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500/40';
const labelCls = 'block font-bold mb-1 text-slate-700 dark:text-slate-300';

export default function NewStationPage() {
  const router = useRouter();
  const { user, token, isLoading } = useAuth();

  const [name, setName] = useState('');
  const [operator, setOperator] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [operatingHours, setOperatingHours] = useState('24/7');

  // Location always comes from the map picker - there is no default city/coordinates
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');

  const [chargers, setChargers] = useState<ChargerForm[]>([emptyCharger(1)]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handlePlace = (p: PickedPlace) => {
    setCoords({ lat: p.lat, lng: p.lng });
    // Auto-fill from the map, but the owner can always correct the text
    if (p.address) setAddress(p.address);
    if (p.city) setCity(p.city);
  };

  const updateCharger = (i: number, patch: Partial<ChargerForm>) =>
    setChargers((list) => list.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));

  const validate = (): string => {
    if (!name.trim()) return 'Enter the station name.';
    if (!coords) return 'Pick the station location on the map first (search the area, use My location, or drop the pin).';
    if (!address.trim()) return 'Enter the street address / landmark.';
    if (!city.trim()) return 'Enter the city.';
    if (!/^[+\d][\d\s-]{6,17}$/.test(contactPhone.trim())) return 'Enter a valid contact phone number.';
    for (let i = 0; i < chargers.length; i++) {
      const c = chargers[i];
      const label = `Charger ${i + 1}`;
      if (!c.name.trim()) return `${label}: enter a bay name.`;
      if (!(Number(c.powerKw) > 0)) return `${label}: enter the power rating in kW.`;
      if (!(Number(c.pricingPerKwh) > 0)) return `${label}: enter the price per kWh (INR).`;
    }
    return '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Previously this silently returned when the token was not ready, so "Save" looked dead.
    if (isLoading) {
      setError('Still checking your login session. Please wait a second and try again.');
      return;
    }
    if (!user) {
      setError('You are not logged in. Please log in as a Station Owner first.');
      return;
    }
    if (user.role !== 'OWNER' && user.role !== 'ADMIN') {
      setError('Only Station Owner accounts can register stations.');
      return;
    }
    const problem = validate();
    if (problem) {
      setError(problem);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/owner/stations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: name.trim(),
          address: address.trim(),
          city: city.trim(),
          latitude: coords!.lat,
          longitude: coords!.lng,
          operator: operator.trim(),
          contactPhone: contactPhone.trim(),
          operatingHours: operatingHours.trim() || '24/7',
          chargers: chargers.map((c) => ({
            name: c.name.trim(),
            connectorType: c.connectorType,
            powerKw: Number(c.powerKw),
            pricingPerKwh: Number(c.pricingPerKwh),
            fixedFee: c.fixedFee === '' ? 0 : Number(c.fixedFee),
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Station registration failed (${res.status})`);

      setSuccess(true);
      setTimeout(() => router.push('/owner/stations'), 2500);
    } catch (err: any) {
      setError(err.message || 'Registration failed');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Station submitted</h1>
        <p className="text-sm text-slate-500">
          <b>{name}</b> is now <span className="font-bold text-amber-600">PENDING</span> admin verification. It will
          appear to EV drivers and become bookable once approved. You will get a notification with the result.
        </p>
        <Link href="/owner/stations" className="inline-block px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600">
          Go to My Stations
        </Link>
      </div>
    );
  }

  const notOwner = !isLoading && (!user || (user.role !== 'OWNER' && user.role !== 'ADMIN'));

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">Register Charging Station</h1>
        <p className="text-xs text-slate-500 mt-1">
          Pin your exact location and add your chargers. An admin verifies every station before it goes live.
        </p>
      </div>

      {notOwner && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
          You need to be logged in as a <b>Station Owner</b> to submit a station.{' '}
          <Link href="/login" className="underline font-bold">Log in</Link> or{' '}
          <Link href="/register" className="underline font-bold">register as an owner</Link>.
        </div>
      )}

      {error && (
        <div role="alert" className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-8 text-xs">
        {/* 1. Station details */}
        <section className="space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2">
            1. Station Details
          </h3>
          <div>
            <label className={labelCls}>Station name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name your customers will see" className={inputCls} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Operator / business name <span className="font-normal text-slate-400">(optional)</span></label>
              <input type="text" value={operator} onChange={(e) => setOperator(e.target.value)} placeholder={user?.name || 'Your business name'} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Contact phone</label>
              <input type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="+91 ..." className={inputCls} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Operating hours</label>
            <input type="text" value={operatingHours} onChange={(e) => setOperatingHours(e.target.value)} placeholder="24/7 or 06:00 - 22:00" className={inputCls} />
          </div>
        </section>

        {/* 2. Location */}
        <section className="space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2">
            2. Station Location
          </h3>
          <LocationPicker value={coords} onChange={handlePlace} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className={labelCls}>Street address / landmark</label>
              <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Auto-filled from the map - edit if needed" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>City</label>
              <input type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Auto-filled" className={inputCls} />
            </div>
          </div>
        </section>

        {/* 3. Chargers */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">3. Charger Bays</h3>
            <button
              type="button"
              onClick={() => setChargers((l) => [...l, emptyCharger(l.length + 1)])}
              className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 hover:text-emerald-700"
            >
              <Plus className="w-3.5 h-3.5" /> Add another bay
            </button>
          </div>

          {chargers.map((c, i) => (
            <div key={i} className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3 bg-slate-50/60 dark:bg-slate-800/30">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700 dark:text-slate-200">Charger {i + 1}</span>
                {chargers.length > 1 && (
                  <button type="button" onClick={() => setChargers((l) => l.filter((_, idx) => idx !== i))} className="text-rose-500 hover:text-rose-600" aria-label="Remove charger">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Bay name</label>
                  <input type="text" value={c.name} onChange={(e) => updateCharger(i, { name: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Connector type</label>
                  <select value={c.connectorType} onChange={(e) => updateCharger(i, { connectorType: e.target.value })} className={inputCls}>
                    <option value="CCS2">CCS2 (DC Fast)</option>
                    <option value="Type 2">Type 2 (AC)</option>
                    <option value="CHAdeMO">CHAdeMO</option>
                    <option value="GB/T">GB/T</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Power rating (kW)</label>
                  <input type="number" min="1" step="any" value={c.powerKw} onChange={(e) => updateCharger(i, { powerKw: e.target.value })} placeholder="e.g. your charger's rated kW" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Price per kWh (INR)</label>
                  <input type="number" min="0" step="any" value={c.pricingPerKwh} onChange={(e) => updateCharger(i, { pricingPerKwh: e.target.value })} placeholder="Your tariff" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Fixed session fee (INR) <span className="font-normal text-slate-400">(optional)</span></label>
                  <input type="number" min="0" step="any" value={c.fixedFee} onChange={(e) => updateCharger(i, { fixedFee: e.target.value })} placeholder="0" className={inputCls} />
                </div>
              </div>
            </div>
          ))}
        </section>

        <div className="space-y-3">
          <div className="flex items-start gap-2 text-[11px] text-slate-500">
            <Clock3 className="w-3.5 h-3.5 mt-0.5 text-amber-500 flex-shrink-0" />
            <span>After you submit, the station stays <b>PENDING</b> until an admin approves it. Only approved stations are visible and bookable.</span>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-2xl font-extrabold text-sm text-white bg-gradient-to-r from-emerald-500 to-teal-600 shadow-xl transition-all disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {submitting ? 'Submitting...' : 'Submit Station for Admin Approval'}
          </button>
        </div>
      </form>
    </div>
  );
}
