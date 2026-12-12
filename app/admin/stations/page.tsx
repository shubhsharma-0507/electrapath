'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Check, X, MapPin, Phone, ExternalLink, AlertCircle, PauseCircle, User, Sparkles, Zap } from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { osmLink } from '@/lib/geo';

const FILTERS = ['PENDING', 'UPDATE_REQUESTS', 'APPROVED', 'REJECTED', 'SUSPENDED', 'ALL'] as const;

export default function AdminStationsPage() {
  const { token, isLoading: authLoading } = useAuth();
  const [stations, setStations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('PENDING');
  const [reasonFor, setReasonFor] = useState<{ id: string; status: 'REJECTED' | 'SUSPENDED' } | null>(null);
  const [reason, setReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchStations = useCallback(() => {
    if (authLoading) return;
    if (!token) {
      setLoading(false);
      return;
    }
    fetch('/api/admin/stations', { headers: { Authorization: `Bearer ${token}` } })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not load stations');
        setStations(data.stations || []);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [token, authLoading]);

  useEffect(() => {
    fetchStations();
  }, [fetchStations]);

  const update = async (stationId: string, verificationStatus: string, why?: string) => {
    setBusyId(stationId);
    setError('');
    try {
      const res = await fetch('/api/admin/stations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ stationId, verificationStatus, reason: why }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Update failed');
      setReasonFor(null);
      setReason('');
      fetchStations();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const visible = stations.filter((s) => {
    if (filter === 'ALL') return true;
    if (filter === 'UPDATE_REQUESTS') return s.updateRequest && s.updateRequest.status === 'PENDING';
    return s.verificationStatus === filter;
  });

  const count = (f: string) => {
    if (f === 'ALL') return stations.length;
    if (f === 'UPDATE_REQUESTS') return stations.filter((s) => s.updateRequest && s.updateRequest.status === 'PENDING').length;
    return stations.filter((s) => s.verificationStatus === f).length;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">Station Verification & Approvals</h1>
        <p className="text-xs text-slate-500 mt-1">
          Review station registrations and owner update requests before approving. Approved stations become public and bookable.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
              filter === f
                ? 'bg-emerald-600 text-white shadow-md'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
            }`}
          >
            {f === 'UPDATE_REQUESTS' ? 'Owner Update Requests' : f} ({count(f)})
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl">Loading stations...</div>
      ) : visible.length === 0 ? (
        <div className="p-8 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-sm">
          No stations found under this filter.
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((st) => {
            const [lng, lat] = st.location?.coordinates || [];
            const status = st.verificationStatus as string;
            const rf = reasonFor && reasonFor.id === st._id ? reasonFor : null;
            const hasPendingUpdate = st.updateRequest && st.updateRequest.status === 'PENDING';

            return (
              <div key={st._id} className="bg-white dark:bg-slate-900 p-6 sm:p-7 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={status} />
                      {hasPendingUpdate && (
                        <span className="px-3 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-700 flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-amber-500" />
                          <span>Owner Update Requested</span>
                        </span>
                      )}
                      <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">{st.name}</h3>
                    </div>

                    <p className="text-xs text-slate-500 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                      <span>{st.address}, {st.city}</span>
                    </p>

                    {typeof lat === 'number' && (
                      <p className="text-[11px] font-mono text-slate-400 flex items-center gap-2">
                        {lat.toFixed(6)}, {lng.toFixed(6)}
                        <a href={osmLink(lat, lng)} target="_blank" rel="noreferrer" className="font-sans font-semibold text-emerald-600 inline-flex items-center gap-0.5">
                          verify on map <ExternalLink className="w-3 h-3" />
                        </a>
                      </p>
                    )}

                    <p className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3 text-slate-400" />
                        <span>Owner: <strong>{st.owner?.name || 'Owner'}</strong> ({st.owner?.email || 'n/a'})</span>
                      </span>
                      {st.contactPhone && (
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{st.contactPhone}</span>
                        </span>
                      )}
                      <span>Operator: <strong>{st.operator || 'Not set'}</strong></span>
                      <span>Hours: {st.operatingHours || '24/7'}</span>
                    </p>

                    {st.rejectionReason && status !== 'APPROVED' && (
                      <p className="text-[11px] text-rose-600 font-medium">Rejection Reason: {st.rejectionReason}</p>
                    )}
                  </div>

                  {/* Admin Actions */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {status !== 'APPROVED' && (
                      <button
                        disabled={busyId === st._id}
                        onClick={() => update(st._id, 'APPROVED')}
                        className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-md flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Check className="w-4 h-4" />
                        <span>{hasPendingUpdate ? 'Approve & Publish Updates' : 'Approve & Publish'}</span>
                      </button>
                    )}
                    {status === 'PENDING' && (
                      <button
                        onClick={() => setReasonFor({ id: st._id, status: 'REJECTED' })}
                        className="px-4 py-2 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 flex items-center gap-1"
                      >
                        <X className="w-4 h-4" /> Reject
                      </button>
                    )}
                    {status === 'APPROVED' && (
                      <button
                        onClick={() => setReasonFor({ id: st._id, status: 'SUSPENDED' })}
                        className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 dark:bg-slate-800 dark:text-slate-200 hover:bg-slate-200 flex items-center gap-1"
                      >
                        <PauseCircle className="w-4 h-4" /> Suspend
                      </button>
                    )}
                  </div>
                </div>

                {/* Owner Update Request Details Alert */}
                {hasPendingUpdate && (
                  <div className="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 text-xs text-amber-950 dark:text-amber-200 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold flex items-center gap-1.5 text-amber-900 dark:text-amber-200">
                        <Sparkles className="w-4 h-4 text-amber-500" />
                        <span>Owner Update Request Notes</span>
                      </span>
                      {st.updateRequest.requestedAt && (
                        <span className="text-[10px] text-amber-700 dark:text-amber-400 font-mono">
                          Submitted: {new Date(st.updateRequest.requestedAt).toLocaleString()}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] leading-relaxed">
                      <strong>Proposed Changes:</strong> {st.updateRequest.notes}
                    </p>
                  </div>
                )}

                {/* Installed Charging Bays Summary */}
                {st.chargers && st.chargers.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <p className="font-bold text-slate-500 mb-1.5 flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Configured Charging Bays ({st.chargers.length}):</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {st.chargers.map((c: any) => (
                        <span
                          key={c._id}
                          className="px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-[11px] font-bold border border-slate-200 dark:border-slate-700"
                        >
                          {c.name} • {c.powerKw} kW DC ({c.connectorType}) • ₹{c.pricingPerKwh}/kWh
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Rejection / Suspension Modal / Textarea */}
                {rf && (
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 space-y-2 border border-slate-200 dark:border-slate-700">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Reason for {rf.status === 'REJECTED' ? 'rejection' : 'suspension'} (shown to the owner)
                    </label>
                    <textarea
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      rows={2}
                      placeholder="Enter minimum 5 characters reason..."
                      className="w-full px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 outline-none text-slate-900 dark:text-white"
                    />
                    <div className="flex gap-2">
                      <button
                        disabled={reason.trim().length < 5 || busyId === st._id}
                        onClick={() => update(st._id, rf.status, reason)}
                        className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 disabled:opacity-50"
                      >
                        Confirm {rf.status === 'REJECTED' ? 'Reject' : 'Suspend'}
                      </button>
                      <button
                        onClick={() => {
                          setReasonFor(null);
                          setReason('');
                        }}
                        className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 bg-slate-100 dark:bg-slate-800"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}