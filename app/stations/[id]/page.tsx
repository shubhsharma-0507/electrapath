'use client';

import React, { useEffect, useState, use, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { calculateDistanceKm, calculateBatteryReachability } from '@/services/reachability';
import {
  Zap,
  MapPin,
  Clock,
  ShieldCheck,
  Calendar,
  CreditCard,
  ArrowRight,
  AlertCircle,
  BatteryCharging,
  Heart,
  Star,
  MessageSquare,
  Send,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Navigation,
  Compass,
  Car,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';

const ChargerMap = dynamic(() => import('@/components/map/ChargerMap'), {
  ssr: false,
  loading: () => (
    <div className="h-64 bg-slate-900/60 animate-pulse rounded-2xl flex items-center justify-center text-slate-500 text-xs">
      Loading interactive map...
    </div>
  ),
});

const PRESET_VEHICLES = [
  { _id: 'tiago', make: 'Tata', model: 'Tiago EV', batteryCapacityKwh: 19.2, vehicleEfficiencyKmPerKwh: 7.8, maxChargingPowerKw: 50 },
  { _id: 'nexon', make: 'Tata', model: 'Nexon EV', batteryCapacityKwh: 40.5, vehicleEfficiencyKmPerKwh: 7.2, maxChargingPowerKw: 60 },
  { _id: 'mgzs', make: 'MG', model: 'ZS EV', batteryCapacityKwh: 50.3, vehicleEfficiencyKmPerKwh: 6.8, maxChargingPowerKw: 60 },
  { _id: 'curvv', make: 'Tata', model: 'Curvv EV', batteryCapacityKwh: 55.0, vehicleEfficiencyKmPerKwh: 7.0, maxChargingPowerKw: 70 },
  { _id: 'xuv400', make: 'Mahindra', model: 'XUV400', batteryCapacityKwh: 39.4, vehicleEfficiencyKmPerKwh: 6.9, maxChargingPowerKw: 60 },
];

interface IChargerBooking {
  startTime: string;
  endTime: string;
  status: string;
}

interface ICharger {
  _id: string;
  name: string;
  powerKw: number;
  connectorType: string;
  pricingPerKwh: number;
  fixedFee: number;
  status: string;
  realtimeStatus?: 'AVAILABLE' | 'IN_USE' | 'RESERVED_SOON' | 'MAINTENANCE';
  isCurrentlyBusy?: boolean;
  busyUntil?: string | null;
  freeUntil?: string | null;
  nextAvailableTime?: string;
  upcomingBookings?: IChargerBooking[];
  queue?: any;
  reliability?: any;
}

export default function StationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { user, token } = useAuth();
  const { language } = useLanguage();

  const [station, setStation] = useState<any | null>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [userActiveBookings, setUserActiveBookings] = useState<any[]>([]);
  const [isFavorite, setIsFavorite] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedCharger, setSelectedCharger] = useState<ICharger | null>(null);
  const [bookingTime, setBookingTime] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [error, setError] = useState('');

  // Vehicle reachability & location state
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<any | null>(null);
  const [currentBatteryPercent, setCurrentBatteryPercent] = useState<number>(50);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [copiedCoords, setCopiedCoords] = useState(false);

  // Review form state
  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Helper formatters
  const formatTimeStr = (isoString?: string | null) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const formatDateStr = (isoString?: string | null) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const toLocalDateTimeInputValue = (d: Date) => {
    const pad = (n: number) => String(n).padStart(2, '0');
    const year = d.getFullYear();
    const month = pad(d.getMonth() + 1);
    const day = pad(d.getDate());
    const hours = pad(d.getHours());
    const mins = pad(d.getMinutes());
    return `${year}-${month}-${day}T${hours}:${mins}`;
  };

  const fetchStationData = useCallback(async () => {
    try {
      const [sRes, rRes] = await Promise.all([
        fetch(`/api/stations/${id}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }),
        fetch(`/api/reviews?stationId=${id}`),
      ]);

      if (sRes.ok) {
        const sData = await sRes.json();
        setStation(sData.station || null);
        setUserActiveBookings(sData.userActiveBookings || []);

        if (sData.station?.chargers?.length > 0) {
          const first = sData.station.chargers[0];
          setSelectedCharger((prev) => {
            if (prev) {
              const updated = sData.station.chargers.find((c: any) => c._id === prev._id);
              return updated || first;
            }
            return first;
          });

          // Set default booking time to next available time of first charger
          const initialTime = first.nextAvailableTime
            ? new Date(first.nextAvailableTime)
            : new Date(Date.now() + 10 * 60000);
          setBookingTime(toLocalDateTimeInputValue(initialTime));
        }
      }

      if (rRes.ok) {
        const rData = await rRes.json();
        setReviews(rData.reviews || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    fetchStationData();
  }, [fetchStationData]);

  // Fetch user vehicles for reachability math
  useEffect(() => {
    if (!token) return;
    fetch('/api/vehicles', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => {
        if (data.vehicles && data.vehicles.length > 0) {
          setVehicles(data.vehicles);
          const def = data.vehicles.find((v: any) => v.isDefault) || data.vehicles[0];
          setSelectedVehicle(def);
          if (typeof def.currentBatteryPercent === 'number') {
            setCurrentBatteryPercent(def.currentBatteryPercent);
          }
        }
      })
      .catch((e) => console.error(e));
  }, [token]);

  // Geolocation lookup
  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        (err) => {
          console.log('Location not shared, using default simulated coordinates');
        },
        { timeout: 6000 }
      );
    }
  }, []);

  // When selected charger changes, update time if there is an active conflict
  const handleSelectCharger = (charger: ICharger) => {
    setSelectedCharger(charger);
    setError('');

    // If charger is busy right now, suggest its next free time
    if (charger.nextAvailableTime) {
      const nextTime = new Date(charger.nextAvailableTime);
      if (nextTime > new Date()) {
        setBookingTime(toLocalDateTimeInputValue(nextTime));
      }
    }
  };

  // Check favorite status
  useEffect(() => {
    if (!token) return;
    fetch('/api/favorites', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => {
        const favs = data.favorites || [];
        setIsFavorite(favs.some((f: any) => f._id === id));
      })
      .catch((e) => console.error(e));
  }, [id, token]);

  const toggleFavorite = async () => {
    if (!token) {
      router.push('/login');
      return;
    }
    try {
      const res = await fetch('/api/favorites', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ stationId: id }),
      });
      if (res.ok) {
        const data = await res.json();
        setIsFavorite(data.isFavorite);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handlePostReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      router.push('/login');
      return;
    }
    if (!commentInput.trim()) return;
    setSubmittingReview(true);

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          stationId: id,
          rating: ratingInput,
          comment: commentInput,
        }),
      });

      if (res.ok) {
        setCommentInput('');
        fetchStationData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmittingReview(false);
    }
  };

  // Real-time client-side slot conflict computation
  const getSlotConflictInfo = () => {
    if (!selectedCharger || !bookingTime) return null;

    const start = new Date(bookingTime);
    if (isNaN(start.getTime())) return null;
    const end = new Date(start.getTime() + 30 * 60000);

    const bookings = selectedCharger.upcomingBookings || [];

    // Find conflicting booking
    const conflict = bookings.find((b) => {
      const bStart = new Date(b.startTime);
      const bEnd = new Date(b.endTime);
      return (start < bEnd && end > bStart);
    });

    if (conflict) {
      // Find next available free slot by scanning forward past chained bookings
      let candidate = new Date(conflict.endTime);
      for (let i = 0; i < 20; i++) {
        const cEnd = new Date(candidate.getTime() + 30 * 60000);
        const nextOverlap = bookings.find((b) => {
          const bs = new Date(b.startTime);
          const be = new Date(b.endTime);
          return candidate < be && cEnd > bs;
        });
        if (!nextOverlap) break;
        candidate = new Date(nextOverlap.endTime);
      }

      return {
        hasConflict: true,
        conflictStart: conflict.startTime,
        conflictEnd: conflict.endTime,
        suggestedNextTime: candidate.toISOString(),
      };
    }

    return {
      hasConflict: false,
      slotStart: start.toISOString(),
      slotEnd: end.toISOString(),
    };
  };

  const conflictInfo = getSlotConflictInfo();

  const handleApplyNextFreeSlot = (nextTimeIso?: string) => {
    if (!nextTimeIso) return;
    const d = new Date(nextTimeIso);
    setBookingTime(toLocalDateTimeInputValue(d));
    setError('');
  };

  const handleBookSlot = async () => {
    if (!user) {
      router.push('/login');
      return;
    }

    if (!selectedCharger) {
      setError(language === 'hi' ? 'कृपया पहले चार्जर बे चुनें।' : 'Please select a charger bay first.');
      return;
    }

    if (conflictInfo?.hasConflict) {
      setError(
        language === 'hi'
          ? `यह समय पहले से आरक्षित है! कृपया अगला उपलब्ध समय (${formatTimeStr(conflictInfo.suggestedNextTime)}) चुनें।`
          : `This slot is already booked! Please select the next available time (${formatTimeStr(conflictInfo.suggestedNextTime)}).`
      );
      return;
    }

    setBookingLoading(true);
    setError('');

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          stationId: id,
          chargerId: selectedCharger._id,
          startTime: new Date(bookingTime).toISOString(),
          durationMinutes: 30,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409 && data.nextAvailableTime) {
          setError(
            language === 'hi'
              ? `यह समय किसी अन्य चालक ने बुक कर लिया है। अगला उपलब्ध समय: ${formatTimeStr(data.nextAvailableTime)}`
              : `This slot has been booked by another driver. Next available at ${formatTimeStr(data.nextAvailableTime)}`
          );
        } else {
          throw new Error(data.error || 'Booking reservation failed');
        }
        return;
      }

      router.push(`/booking/${data.booking._id}`);
    } catch (err: any) {
      setError(err.message || 'Booking failed');
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 text-center text-slate-400 text-xs">
        <BatteryCharging className="w-8 h-8 text-[#00D084] mx-auto animate-pulse mb-2" />
        {language === 'hi' ? 'स्टेशन का विवरण लोड हो रहा है...' : 'Loading station details...'}
      </div>
    );
  }

  if (!station) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 text-center text-slate-400 text-xs">
        {language === 'hi' ? 'स्टेशन नहीं मिला।' : 'Station not found.'}
      </div>
    );
  }

  const stationLng = station.location?.coordinates?.[0];
  const stationLat = station.location?.coordinates?.[1];

  const distanceKm =
    userLocation && stationLat && stationLng
      ? calculateDistanceKm(userLocation.lat, userLocation.lng, stationLat, stationLng)
      : 3.2;

  const driveMinutes = Math.max(3, Math.round((distanceKm / 40) * 60));

  const activeVehicle =
    selectedVehicle || (vehicles.length > 0 ? vehicles[0] : PRESET_VEHICLES[0]);

  const reachability = calculateBatteryReachability({
    batteryCapacityKwh: activeVehicle?.batteryCapacityKwh || 19.2,
    currentBatteryPercent: currentBatteryPercent,
    vehicleEfficiencyKmPerKwh: activeVehicle?.vehicleEfficiencyKmPerKwh || 7.5,
    distanceKm: distanceKm,
  });

  const topUpKwh = Math.round((activeVehicle?.batteryCapacityKwh || 20) * 0.7) || 30;
  const estChargingPrice = selectedCharger
    ? Math.round(topUpKwh * selectedCharger.pricingPerKwh + selectedCharger.fixedFee)
    : 470;

  // Dynamic recommendation score calculation out of 100
  let recScore = 25; // base reserve
  if (reachability.safetyLevel === 'SAFE_TO_REACH') recScore += 25;
  else if (reachability.safetyLevel === 'REACHABLE_WITH_LOW_RESERVE') recScore += 10;

  const waitMins = selectedCharger?.queue?.estimatedWaitMinutes ?? 0;
  if (waitMins === 0) recScore += 20;
  else if (waitMins <= 15) recScore += 10;

  if ((selectedCharger?.powerKw || 0) >= 50) recScore += 15;
  else recScore += 8;

  const rel = selectedCharger?.reliability?.score ?? 0.85;
  recScore += Math.round(rel * 10);

  if (distanceKm <= 5) recScore += 13;
  else if (distanceKm <= 15) recScore += 8;
  else recScore += 4;

  recScore = Math.min(100, Math.max(30, recScore));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Station Header Card */}
      <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-3.5 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-800">
            <ShieldCheck className="w-4 h-4" /> VERIFIED ELECTRAPATH HUB
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleFavorite}
              className={`px-3 py-1.5 rounded-xl border transition-colors flex items-center gap-1.5 text-xs font-bold ${
                isFavorite
                  ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 border-rose-300 dark:border-rose-800'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFavorite ? 'fill-rose-500 text-rose-500' : ''}`} />
              <span>{isFavorite ? 'Saved Favorite' : 'Save'}</span>
            </button>
            <span className="text-xs font-bold text-amber-500 bg-amber-50 dark:bg-amber-950/40 px-3 py-1.5 rounded-xl border border-amber-200/50 flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>{station.rating || '4.5'} ({station.reviewCount || reviews.length} Reviews)</span>
            </span>
          </div>
        </div>

        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white">{station.name}</h1>
          <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
            <MapPin className="w-4 h-4 text-emerald-500 flex-shrink-0" />
            <span>{station.address}, {station.city} • Operator: {station.operator} • Hours: {station.operatingHours}</span>
          </p>
        </div>

        {station.amenities && (
          <div className="flex flex-wrap gap-2 text-xs pt-2">
            {station.amenities.map((a: string, aIdx: number) => (
              <span key={aIdx} className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-3 py-1 rounded-full font-medium">
                • {a}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Active User Bookings Banner at this Station */}
      {userActiveBookings.length > 0 && (
        <div className="space-y-3">
          {userActiveBookings.map((b: any) => (
            <div
              key={b._id}
              className="p-6 rounded-3xl bg-gradient-to-r from-emerald-950/70 via-slate-900 to-slate-900 border-2 border-emerald-500/50 shadow-2xl space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-xs font-black tracking-wider uppercase text-emerald-400 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    <span>{language === 'hi' ? 'इस स्टेशन पर आपकी सक्रिय बुकिंग' : 'Your Active Reservation at this Station'}</span>
                  </span>
                </div>
                <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  Ref #{b.bookingId || b._id.slice(-6).toUpperCase()}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800">
                  <p className="text-[10px] text-slate-400 font-bold uppercase">{language === 'hi' ? 'आरक्षित बे' : 'Reserved Bay'}</p>
                  <p className="font-black text-sm text-white mt-0.5">{b.chargerId?.name || 'Fast Charger'}</p>
                  <p className="text-[11px] text-slate-400">{b.chargerId?.connectorType} • {b.chargerId?.powerKw} kW DC</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800">
                  <p className="text-[10px] text-slate-400 font-bold uppercase">{language === 'hi' ? 'समय स्लॉट' : 'Scheduled Time'}</p>
                  <p className="font-black text-sm text-emerald-400 mt-0.5">
                    {formatTimeStr(b.startTime)} - {formatTimeStr(b.endTime)}
                  </p>
                  <p className="text-[11px] text-slate-400">{formatDateStr(b.startTime)}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between">
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase">{language === 'hi' ? 'बुकिंग स्थिति एवं शुल्क' : 'Booking Status & Cost'}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                        {b.status}
                      </span>
                      <span className="text-xs font-black text-white">₹{b.estimatedCost}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                <p className="text-[11px] text-slate-400">
                  {language === 'hi'
                    ? '✅ आपके पास पहले से इस स्टेशन का स्लॉट बुक है। अतिरिक्त समय के लिए आप नीचे दूसरा स्लॉट बुक कर सकते हैं।'
                    : '✅ You have an active bay reserved here. If you need more charging time, you may book another slot below.'}
                </p>
                <Link
                  href="/bookings"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-md transition-colors flex items-center gap-1.5"
                >
                  <span>{language === 'hi' ? 'पास / क्यूआर टिकट देखें' : 'View Pass / QR Ticket'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Booking & Charger Selection Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Available Charger Bays */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
              {language === 'hi' ? 'उपलब्ध चार्जर बे' : 'Available Charger Bays'} ({station.chargers?.length || 0})
            </h3>
            <span className="text-[11px] text-slate-400">
              {language === 'hi' ? 'रीयल-टाइम स्लॉट स्थिति' : 'Real-Time Bay Availability'}
            </span>
          </div>

          <div className="space-y-4">
            {station.chargers?.map((c: ICharger) => {
              const isSelected = selectedCharger?._id === c._id;
              const hasActiveBookings = (c.upcomingBookings || []).length > 0;

              return (
                <div
                  key={c._id}
                  onClick={() => handleSelectCharger(c)}
                  className={`p-6 rounded-3xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-white dark:bg-slate-900 border-emerald-500 ring-2 ring-emerald-500/20 shadow-xl'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-black text-base text-slate-900 dark:text-white">
                          {c.name}
                        </span>

                        {/* Real-time Dynamic Status Badge */}
                        {c.isCurrentlyBusy ? (
                          <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950 dark:text-rose-400 border border-rose-200 dark:border-rose-800 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                            <span>IN USE {c.busyUntil ? `(Free at ${formatTimeStr(c.busyUntil)})` : ''}</span>
                          </span>
                        ) : c.realtimeStatus === 'RESERVED_SOON' ? (
                          <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400 border border-amber-200 dark:border-amber-800 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-amber-500" />
                            <span>RESERVED SOON {c.freeUntil ? `(at ${formatTimeStr(c.freeUntil)})` : ''}</span>
                          </span>
                        ) : (
                          <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            <span>AVAILABLE {c.freeUntil ? `(Free until ${formatTimeStr(c.freeUntil)})` : ''}</span>
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-500">
                        {c.connectorType} • Power: {c.powerKw} kW DC
                      </p>

                      {/* Next Available Free Time indicator */}
                      {c.nextAvailableTime && (
                        <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                          <Clock className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                          <span>
                            {language === 'hi' ? 'अगला खाली समय: ' : 'Next Open Slot: '}
                            <strong className="text-slate-800 dark:text-slate-200">
                              {formatTimeStr(c.nextAvailableTime)}
                            </strong>
                            {' '}({formatDateStr(c.nextAvailableTime)})
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="text-right flex-shrink-0">
                      <p className="text-lg font-black text-slate-900 dark:text-white">
                        ₹{c.pricingPerKwh}/kWh
                      </p>
                      <p className="text-[11px] text-slate-400">+ ₹{c.fixedFee} Session Fee</p>
                    </div>
                  </div>

                  {/* Upcoming Bookings Pill List for this Charger */}
                  {hasActiveBookings && (
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                      <p className="font-bold text-slate-400 mb-1 flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        <span>Reserved Times:</span>
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {c.upcomingBookings?.map((b, bIdx) => (
                          <span
                            key={bIdx}
                            className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-[10px] border border-slate-200/50 dark:border-slate-700"
                          >
                            {formatTimeStr(b.startTime)} - {formatTimeStr(b.endTime)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* ============================================================ */}
          {/* RANKED RECOMMENDATIONS & VEHICLE REACHABILITY MATH (Mockup) */}
          {/* ============================================================ */}
          <div className="pt-2 space-y-4">
            <div className="bg-[#0B1528] dark:bg-[#070F1E] p-6 sm:p-7 rounded-3xl border border-slate-800 shadow-2xl space-y-5 text-white">
              
              {/* Top Header Pill Bar */}
              <div className="flex items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                <div className="flex items-center gap-2 text-emerald-400 font-black text-xs tracking-wider uppercase">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <span>{language === 'hi' ? 'वाहन अनुकूलता एवं सिफ़ारिश' : 'Ranked recommendations'}</span>
                </div>
                <span className="text-[11px] font-bold text-slate-400">
                  {language === 'hi' ? 'रीचबिलिटी स्कोर' : 'Live Reachability Math'}
                </span>
              </div>

              {/* Status Badges & Price Tag */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 uppercase tracking-wide">
                    BEST CHARGER FOR YOU
                  </span>

                  {reachability.safetyLevel === 'SAFE_TO_REACH' ? (
                    <span className="px-3 py-1 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 uppercase tracking-wide">
                      SAFE TO REACH
                    </span>
                  ) : reachability.safetyLevel === 'REACHABLE_WITH_LOW_RESERVE' ? (
                    <span className="px-3 py-1 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-400 border border-amber-500/40 uppercase tracking-wide">
                      LOW RESERVE WARNING
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full text-[10px] font-black bg-rose-500/20 text-rose-400 border border-rose-500/40 uppercase tracking-wide">
                      OUT OF RANGE
                    </span>
                  )}

                  <span className="px-3 py-1 rounded-full text-[10px] font-black bg-teal-500/20 text-teal-300 border border-teal-500/40">
                    Score {recScore}/100
                  </span>
                </div>

                <div className="text-right">
                  <p className="text-xl font-black text-white">Rs {estChargingPrice}</p>
                  <p className="text-[10px] text-slate-400 font-medium">est. {topUpKwh} kWh top-up (~30 min)</p>
                </div>
              </div>

              {/* Station and Bay Title */}
              <div>
                <h4 className="text-base sm:text-lg font-black text-white">
                  {station.name} - {selectedCharger?.name || 'Bay 1 - DC Ultra Fast 60kW'}
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  {station.address}, {station.city} - {selectedCharger?.connectorType || 'CCS2'} ({selectedCharger?.powerKw || 60} kW)
                </p>
              </div>

              {/* 4 Metric Tiles Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800">
                  <p className="text-[11px] text-slate-400 font-bold mb-1">
                    {language === 'hi' ? 'पहुंचने पर बैटरी' : 'Arrival battery'}
                  </p>
                  <p className={`text-xl font-black ${reachability.arrivalBatteryPercent >= 20 ? 'text-emerald-400' : reachability.arrivalBatteryPercent >= 10 ? 'text-amber-400' : 'text-rose-500'}`}>
                    {reachability.arrivalBatteryPercent}%
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800">
                  <p className="text-[11px] text-slate-400 font-bold mb-1">
                    {language === 'hi' ? 'सड़क दूरी' : 'Road distance'}
                  </p>
                  <p className="text-xl font-black text-white">
                    {distanceKm} km <span className="text-xs font-bold text-slate-400">- {driveMinutes} min</span>
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800">
                  <p className="text-[11px] text-slate-400 font-bold mb-1">
                    {language === 'hi' ? 'कतार प्रतीक्षा' : 'Queue wait (from bookings)'}
                  </p>
                  <p className="text-xl font-black text-white">
                    {selectedCharger?.queue?.estimatedWaitMinutes || 0} min
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800">
                  <p className="text-[11px] text-slate-400 font-bold mb-1">
                    {language === 'hi' ? 'विश्वसनीयता' : 'Reliability'}
                  </p>
                  <p className="text-xl font-black text-white">
                    {selectedCharger?.reliability?.score ? Math.round(selectedCharger.reliability.score * 100) : 96}%
                  </p>
                </div>
              </div>

              {/* Safety Message / Reserves */}
              <p className="text-xs text-slate-300">
                {reachability.safetyMessage}
              </p>

              {/* Score Breakdown Pill List */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="px-2.5 py-1 rounded-lg bg-slate-800/80 text-slate-300 text-[10px] font-bold border border-slate-700/60">
                  Safe arrival expected (+25)
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-800/80 text-slate-300 text-[10px] font-bold border border-slate-700/60">
                  No/low queue waiting (+20)
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-800/80 text-slate-300 text-[10px] font-bold border border-slate-700/60">
                  Fast DC charger ({selectedCharger?.powerKw || 60} kW) (+15)
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-800/80 text-slate-300 text-[10px] font-bold border border-slate-700/60">
                  High reliability score {selectedCharger?.reliability?.score ? Math.round(selectedCharger.reliability.score * 100) : 96}% (+10)
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-800/80 text-slate-300 text-[10px] font-bold border border-slate-700/60">
                  Low route detour ({distanceKm} km) (+13)
                </span>
              </div>

              {/* Subtext Disclaimer */}
              <p className="text-[10px] text-slate-400 flex items-center gap-1.5 pt-1">
                <AlertCircle className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                <span>
                  {language === 'hi'
                    ? 'वास्तविक खपत गति, ट्रैफ़िक, लोड और मौसम के अनुसार बदल सकती है। पहुंच क्षमता की पूर्ण गारंटी नहीं है।'
                    : 'Actual consumption varies with speed, traffic, load and weather. Reachability is never guaranteed.'}
                </span>
              </p>
            </div>

            {/* Vehicle & Battery Customizer Controls */}
            <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Car className="w-4 h-4 text-emerald-500" />
                  <span className="text-xs font-black text-slate-900 dark:text-white">
                    {language === 'hi' ? 'वाहन क्षमता व बैटरी स्तर बदलें' : 'Customize EV Capacity & Current Battery'}
                  </span>
                </div>
                <Link href="/vehicles" className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline">
                  {language === 'hi' ? '+ नया वाहन जोड़ें' : '+ Manage Vehicles'}
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="text-[11px] text-slate-500 dark:text-slate-400 font-bold block mb-1">
                    {language === 'hi' ? 'वाहन मॉडल (EV Vehicle)' : 'Active Vehicle'}
                  </label>
                  <select
                    value={activeVehicle._id}
                    onChange={(e) => {
                      const v = [...vehicles, ...PRESET_VEHICLES].find((x) => x._id === e.target.value);
                      if (v) setSelectedVehicle(v);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 text-xs font-bold outline-none"
                  >
                    {vehicles.length > 0 && (
                      <optgroup label="My Saved Garage">
                        {vehicles.map((v) => (
                          <option key={v._id} value={v._id}>
                            {v.make} {v.model || v.vehicleModel} ({v.batteryCapacityKwh} kWh) {v.isDefault ? '★ Default' : ''}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="Popular EV Models">
                      {PRESET_VEHICLES.map((v) => (
                        <option key={v._id} value={v._id}>
                          {v.make} {v.model} ({v.batteryCapacityKwh} kWh)
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] text-slate-500 dark:text-slate-400 font-bold">
                      {language === 'hi' ? 'वर्तमान बैटरी प्रतिशत' : 'Current Battery SoC'}
                    </label>
                    <span className="text-xs font-black text-emerald-500 font-mono">{currentBatteryPercent}%</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={100}
                    step={5}
                    value={currentBatteryPercent}
                    onChange={(e) => setCurrentBatteryPercent(Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer h-2 bg-slate-200 dark:bg-slate-700 rounded-lg"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 font-mono mt-1">
                    <span>5% (Low)</span>
                    <span>50%</span>
                    <span>100% (Full)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* ============================================================ */}
            {/* STATION LOCATION & INTERACTIVE MAP WITH 1-CLICK NAVIGATION */}
            {/* ============================================================ */}
            <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                    <Compass className="w-5 h-5 text-blue-500" />
                    <span>{language === 'hi' ? 'स्टेशन का नक्शा एवं दिशा-निर्देश' : 'Station Location & Live Directions'}</span>
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {language === 'hi'
                      ? 'गूगल मैप्स पर सटीक रूट देखें और आसानी से स्टेशन तक नेविगेट करें।'
                      : 'Live GPS location on map and 1-click Google Maps turn-by-turn navigation.'}
                  </p>
                </div>

                {/* 1-Click Get Directions on Google Maps */}
                {stationLat && stationLng && (
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${stationLat},${stationLng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-extrabold text-xs shadow-lg hover:shadow-blue-500/25 transition-all flex items-center gap-2"
                  >
                    <Navigation className="w-4 h-4" />
                    <span>{language === 'hi' ? 'गूगल मैप्स पर दिशा-निर्देश' : 'Get Directions (Google Maps)'}</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                  </a>
                )}
              </div>

              {/* Embedded Leaflet Map */}
              <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 relative z-0">
                <ChargerMap
                  userLocation={userLocation}
                  internal={
                    station?.location?.coordinates
                      ? [
                          {
                            _id: station._id,
                            name: station.name,
                            location: station.location,
                          },
                        ]
                      : []
                  }
                  selectedId={station?._id}
                  height={280}
                />
              </div>

              {/* Station Address & Distance Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">
                    {language === 'hi' ? 'ड्राइव दूरी एवं समय' : 'Route Distance & ETA'}
                  </span>
                  <span className="font-extrabold text-slate-900 dark:text-white mt-0.5 block">
                    {distanceKm} km • ~{driveMinutes} min drive
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">
                    {language === 'hi' ? 'सटीक पता' : 'Station Address'}
                  </span>
                  <span className="font-bold text-slate-700 dark:text-slate-300 mt-0.5 block truncate">
                    {station.address}, {station.city}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">
                      {language === 'hi' ? 'जीपीएस निर्देशांक' : 'GPS Coordinates'}
                    </span>
                    <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300 block">
                      {stationLat?.toFixed(4)}, {stationLng?.toFixed(4)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (stationLat && stationLng) {
                        navigator.clipboard.writeText(`${stationLat}, ${stationLng}`);
                        setCopiedCoords(true);
                        setTimeout(() => setCopiedCoords(false), 2000);
                      }
                    }}
                    className="p-2 rounded-lg bg-white dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600 transition-colors"
                    title="Copy GPS Coordinates"
                  >
                    {copiedCoords ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* User Reviews Section */}
          <div className="pt-6 space-y-4">
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-500" />
              Community Driver Reviews ({reviews.length})
            </h3>

            {/* Post Review Form */}
            <form onSubmit={handlePostReview} className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-md space-y-3 text-xs">
              <p className="font-bold text-slate-900 dark:text-white">Leave Verified Station Review</p>
              <div className="flex items-center gap-2">
                <span className="text-slate-400">Rating:</span>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRatingInput(star)}
                    className="text-base text-amber-400"
                  >
                    {star <= ratingInput ? '★' : '☆'}
                  </button>
                ))}
              </div>
              <input
                type="text"
                required
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Share your charging speed, connector cleanliness, or parking experience..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 outline-none text-slate-900 dark:text-white"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-4 py-2 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
                >
                  {submittingReview ? 'Posting...' : 'Submit Review'}
                </button>
              </div>
            </form>

            {/* Reviews List */}
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div key={rev._id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-900 dark:text-white">{rev.userName || 'EV Driver'}</span>
                    <span className="text-amber-500 font-bold">{'★'.repeat(rev.rating)}</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 italic">&quot;{rev.comment}&quot;</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Slot Reservation Card */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-6 sm:p-7 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-5">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-emerald-500" />
              <span>{language === 'hi' ? 'चार्जिंग टाइम स्लॉट बुक करें' : 'Reserve Charging Time Slot'}</span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {language === 'hi'
                ? 'अपनी सुविधानुसार समय चुनें या अगला खाली स्लॉट बुक करें।'
                : 'Select your time or jump directly to the next free window.'}
            </p>
          </div>

          {/* Conflict or Availability Instant Alert */}
          {conflictInfo?.hasConflict ? (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 space-y-2.5">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">
                    {language === 'hi' ? 'यह समय पहले से बुक है!' : 'This Time Slot is Already Booked!'}
                  </p>
                  <p className="text-[11px] opacity-90 mt-0.5">
                    {language === 'hi'
                      ? `यह चार्जर ${formatTimeStr(conflictInfo.conflictStart)} से ${formatTimeStr(conflictInfo.conflictEnd)} तक आरक्षित है।`
                      : `Reserved from ${formatTimeStr(conflictInfo.conflictStart)} to ${formatTimeStr(conflictInfo.conflictEnd)}.`}
                  </p>
                </div>
              </div>

              {/* One-Click Action to Jump to Next Free Time */}
              <button
                type="button"
                onClick={() => handleApplyNextFreeSlot(conflictInfo.suggestedNextTime)}
                className="w-full py-2 px-3 rounded-xl bg-white dark:bg-slate-800 text-rose-700 dark:text-rose-300 font-extrabold text-[11px] border border-rose-200 dark:border-rose-700 shadow-sm hover:bg-rose-100 dark:hover:bg-slate-700 transition-colors flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-rose-500" />
                <span>
                  {language === 'hi' ? '👉 अगला उपलब्ध समय चुनें: ' : '👉 Book Next Available: '}
                  {formatTimeStr(conflictInfo.suggestedNextTime)}
                </span>
              </button>
            </div>
          ) : (
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#00D084] flex-shrink-0" />
              <div>
                <span className="font-bold">{language === 'hi' ? 'स्लॉट उपलब्ध है!' : 'Slot is Available!'}</span>
                <span className="text-[11px] opacity-90 block">
                  {bookingTime ? `${formatDateStr(bookingTime)}, ${formatTimeStr(bookingTime)} (30 Mins)` : ''}
                </span>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-4 text-xs">
            {/* Datetime Selection Input */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">
                  {language === 'hi' ? 'आरक्षण समय चुनें' : 'Select Reservation Time'}
                </label>
                {selectedCharger?.nextAvailableTime && (
                  <button
                    type="button"
                    onClick={() => handleApplyNextFreeSlot(selectedCharger.nextAvailableTime)}
                    className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    <span>{language === 'hi' ? 'पहला खाली समय' : 'Next Free'}</span>
                    <span>({formatTimeStr(selectedCharger.nextAvailableTime)})</span>
                  </button>
                )}
              </div>

              <input
                type="datetime-local"
                value={bookingTime}
                onChange={(e) => {
                  setBookingTime(e.target.value);
                  setError('');
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl border font-mono outline-none text-slate-900 dark:text-white transition-colors ${
                  conflictInfo?.hasConflict
                    ? 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-300 dark:border-rose-800'
                    : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-emerald-500'
                }`}
              />
            </div>

            {/* Quick Time Shift Buttons (+30m, +1h, Tomorrow) */}
            <div className="flex items-center gap-2 text-[10px] text-slate-500">
              <span className="font-bold">{language === 'hi' ? 'त्वरित समय:' : 'Quick Shift:'}</span>
              <button
                type="button"
                onClick={() => {
                  const curr = new Date(bookingTime || Date.now());
                  curr.setMinutes(curr.getMinutes() + 30);
                  setBookingTime(toLocalDateTimeInputValue(curr));
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-bold"
              >
                +30m
              </button>
              <button
                type="button"
                onClick={() => {
                  const curr = new Date(bookingTime || Date.now());
                  curr.setHours(curr.getHours() + 1);
                  setBookingTime(toLocalDateTimeInputValue(curr));
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-bold"
              >
                +1 Hour
              </button>
              <button
                type="button"
                onClick={() => {
                  const curr = new Date(bookingTime || Date.now());
                  curr.setDate(curr.getDate() + 1);
                  setBookingTime(toLocalDateTimeInputValue(curr));
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-bold"
              >
                +1 Day
              </button>
            </div>

            {/* Selected Bay Summary */}
            {selectedCharger && (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Selected Bay:</span>
                  <span className="font-bold text-slate-900 dark:text-white">{selectedCharger.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Power Rating:</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400">{selectedCharger.powerKw} kW DC</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Slot Duration:</span>
                  <span className="font-bold text-slate-900 dark:text-white">30 Minutes</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700 text-sm">
                  <span className="font-bold text-slate-900 dark:text-white">Payable Pre-Booking Amount:</span>
                  <span className="font-black text-emerald-600 dark:text-emerald-400">
                    ₹{Math.round(15 * selectedCharger.pricingPerKwh + selectedCharger.fixedFee)}
                  </span>
                </div>
              </div>
            )}

            {/* Submit Reservation Action */}
            <button
              onClick={handleBookSlot}
              disabled={bookingLoading || Boolean(conflictInfo?.hasConflict)}
              className={`w-full py-3.5 rounded-2xl font-extrabold text-sm text-white shadow-xl transition-all flex items-center justify-center gap-2 ${
                conflictInfo?.hasConflict
                  ? 'bg-slate-400 dark:bg-slate-700 cursor-not-allowed opacity-60'
                  : 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 hover:scale-[1.01] active:scale-95'
              }`}
            >
              <span>
                {bookingLoading
                  ? 'Reserving...'
                  : conflictInfo?.hasConflict
                  ? language === 'hi'
                    ? 'स्लॉट अनुपलब्ध (अन्य समय चुनें)'
                    : 'Slot Unavailable (Select Another Time)'
                  : language === 'hi'
                  ? 'रेज़रपे चेकआउट पर जाएं'
                  : 'Proceed to Razorpay Checkout'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
