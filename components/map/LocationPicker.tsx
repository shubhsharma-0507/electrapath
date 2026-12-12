'use client';

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Info } from 'lucide-react';
import { PlaceSearch, PickedPlace, reverseGeocode } from './PlaceSearch';

interface Props {
  value: { lat: number; lng: number } | null;
  onChange: (place: PickedPlace) => void;
  height?: number;
  initialSearchText?: string;
}

const pinIcon = () =>
  L.divIcon({
    className: '',
    html: `<div style="width:34px;height:34px;transform:translate(-17px,-34px)">
      <svg viewBox="0 0 24 24" width="34" height="34"><path fill="#059669" stroke="#fff" stroke-width="1.5" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7z"/><circle cx="12" cy="9" r="2.6" fill="#fff"/></svg></div>`,
    iconSize: [0, 0],
  });

export default function LocationPicker({ value, onChange, height = 380, initialSearchText }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  const [resolving, setResolving] = useState(false);
  onChangeRef.current = onChange;

  const place = async (lat: number, lng: number, source: PickedPlace['source'], known?: PickedPlace) => {
    const map = mapRef.current;
    if (!map) return;
    if (!markerRef.current) {
      const m = L.marker([lat, lng], { draggable: true, icon: pinIcon() }).addTo(map);
      m.on('dragend', () => {
        const p = m.getLatLng();
        place(p.lat, p.lng, 'PIN');
      });
      markerRef.current = m;
    } else {
      markerRef.current.setLatLng([lat, lng]);
    }
    if (known) {
      onChangeRef.current({ ...known, lat, lng, source });
      return;
    }
    // Pin / drag: resolve address in the background but report coordinates immediately
    setResolving(true);
    const rev = await reverseGeocode(lat, lng);
    setResolving(false);
    onChangeRef.current({
      lat,
      lng,
      label: rev?.label || '',
      shortLabel: rev?.shortLabel || '',
      address: rev?.address || '',
      city: rev?.city || '',
      state: rev?.state || '',
      postcode: rev?.postcode || '',
      source,
    });
  };

  useEffect(() => {
    if (!el.current) return;
    // India overview until the user picks a place - no hardcoded city
    const map = L.map(el.current, { zoomControl: true }).setView(
      value ? [value.lat, value.lng] : [22.9734, 78.6569],
      value ? 17 : 5
    );
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);
    mapRef.current = map;

    if (value) {
      const m = L.marker([value.lat, value.lng], { draggable: true, icon: pinIcon() }).addTo(map);
      m.on('dragend', () => {
        const p = m.getLatLng();
        place(p.lat, p.lng, 'PIN');
      });
      markerRef.current = m;
    }
    map.on('click', (e: L.LeafletMouseEvent) => place(e.latlng.lat, e.latlng.lng, 'PIN'));
    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearchSelect = (p: PickedPlace) => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo([p.lat, p.lng], p.source === 'GPS' ? 18 : 17, { duration: 0.8 });
    place(p.lat, p.lng, p.source, p);
  };

  return (
    <div className="space-y-3">
      <PlaceSearch onSelect={handleSearchSelect} initialText={initialSearchText} />

      <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700">
        <div ref={el} style={{ height }} className="w-full z-0" />
        {!value && (
          <div className="absolute inset-x-0 bottom-3 flex justify-center pointer-events-none z-[500]">
            <span className="bg-slate-900/85 text-white text-[11px] font-semibold px-3 py-1.5 rounded-full shadow-lg">
              Search your area, use My location, or click the map to drop the pin
            </span>
          </div>
        )}
      </div>

      <div className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400">
        <Info className="w-3.5 h-3.5 mt-0.5 text-emerald-500 flex-shrink-0" />
        <span>
          Drag the pin to the exact charger entrance. Zoom in for accuracy - EV drivers will navigate to this exact point.
        </span>
      </div>

      {value ? (
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl px-3 py-2 text-emerald-800 dark:text-emerald-300">
          <MapPin className="w-3.5 h-3.5" />
          <span>Lat {value.lat.toFixed(6)}</span>
          <span>Lng {value.lng.toFixed(6)}</span>
          {resolving && <span className="font-sans text-slate-500">detecting address...</span>}
        </div>
      ) : (
        <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-2">
          Location not selected yet.
        </div>
      )}
    </div>
  );
}
