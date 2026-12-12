'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Search, LocateFixed, Loader2, MapPin, AlertCircle } from 'lucide-react';

export interface PickedPlace {
  lat: number;
  lng: number;
  label: string;
  shortLabel: string;
  address: string;
  city: string;
  state: string;
  postcode: string;
  source: 'SEARCH' | 'GPS' | 'PIN';
}

export async function reverseGeocode(lat: number, lng: number): Promise<Partial<PickedPlace> | null> {
  try {
    const res = await fetch(`/api/geocode?lat=${lat}&lng=${lng}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.place || null;
  } catch {
    return null;
  }
}

export function getCurrentPosition(): Promise<{ lat: number; lng: number; accuracy: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Your browser does not support location access. Please search for your area instead.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }),
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Location permission denied. Please allow location access, or search your area manually.'));
        } else if (err.code === err.TIMEOUT) {
          reject(new Error('Getting your location timed out. Please try again or search manually.'));
        } else {
          reject(new Error('Could not detect your location. Please search your area manually.'));
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  });
}

interface Props {
  onSelect: (place: PickedPlace) => void;
  placeholder?: string;
  initialText?: string;
  showGps?: boolean;
}

export function PlaceSearch({ onSelect, placeholder = 'Search area, e.g. Freeganj, Ujjain', initialText = '', showGps = true }: Props) {
  const [text, setText] = useState(initialText);
  const [results, setResults] = useState<PickedPlace[]>([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');
  const reqId = useRef(0);
  const skipNext = useRef(false);

  // Debounced search
  useEffect(() => {
    if (skipNext.current) {
      skipNext.current = false;
      return;
    }
    const q = text.trim();
    if (q.length < 3) {
      setResults([]);
      return;
    }
    const id = ++reqId.current;
    const timer = setTimeout(async () => {
      setSearching(true);
      setError('');
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        if (id !== reqId.current) return;
        if (!res.ok) {
          setError(data.error || 'Location search unavailable.');
          setResults([]);
        } else {
          setResults(
            (data.places || []).map((p: any) => ({ ...p, source: 'SEARCH' as const }))
          );
          setOpen(true);
        }
      } catch {
        if (id === reqId.current) setError('Location search unavailable. Check your connection.');
      } finally {
        if (id === reqId.current) setSearching(false);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [text]);

  const choose = (p: PickedPlace) => {
    skipNext.current = true;
    setText(p.shortLabel || p.label);
    setOpen(false);
    setResults([]);
    onSelect(p);
  };

  const useMyLocation = async () => {
    setLocating(true);
    setError('');
    try {
      const pos = await getCurrentPosition();
      const rev = await reverseGeocode(pos.lat, pos.lng);
      const place: PickedPlace = {
        lat: pos.lat,
        lng: pos.lng,
        label: rev?.label || 'My current location',
        shortLabel: rev?.shortLabel || 'My current location',
        address: rev?.address || '',
        city: rev?.city || '',
        state: rev?.state || '',
        postcode: rev?.postcode || '',
        source: 'GPS',
      };
      skipNext.current = true;
      setText(place.shortLabel);
      onSelect(place);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLocating(false);
    }
  };

  return (
    <div className="relative">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onFocus={() => results.length && setOpen(true)}
            placeholder={placeholder}
            className="w-full pl-9 pr-9 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 outline-none text-xs text-slate-900 dark:text-white"
          />
          {searching && <Loader2 className="w-4 h-4 text-emerald-500 animate-spin absolute right-3 top-1/2 -translate-y-1/2" />}
        </div>
        {showGps && (
          <button
            type="button"
            onClick={useMyLocation}
            disabled={locating}
            className="px-3 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-600 flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
          >
            {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <LocateFixed className="w-4 h-4" />}
            <span className="hidden sm:inline">My location</span>
          </button>
        )}
      </div>

      {open && results.length > 0 && (
        <ul className="absolute z-[1000] mt-1 w-full max-h-64 overflow-auto rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl text-xs">
          {results.map((p, i) => (
            <li key={`${p.lat}-${p.lng}-${i}`}>
              <button
                type="button"
                onClick={() => choose(p)}
                className="w-full text-left px-3 py-2.5 hover:bg-emerald-50 dark:hover:bg-slate-800 flex items-start gap-2"
              >
                <MapPin className="w-3.5 h-3.5 text-emerald-500 mt-0.5 flex-shrink-0" />
                <span className="text-slate-700 dark:text-slate-200">{p.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && !searching && results.length === 0 && text.trim().length >= 3 && !error && (
        <div className="absolute z-[1000] mt-1 w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-3 text-xs text-slate-500">
          No matching place found. Try adding the city name.
        </div>
      )}
      {error && (
        <p className="mt-1.5 text-[11px] text-rose-600 dark:text-rose-400 flex items-center gap-1">
          <AlertCircle className="w-3 h-3" /> {error}
        </p>
      )}
    </div>
  );
}
