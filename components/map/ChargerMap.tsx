'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface MapStation {
  _id: string;
  name: string;
  location: { coordinates: [number, number] }; // [lng, lat]
}

interface Props {
  userLocation?: { lat: number; lng: number } | null;
  internal?: MapStation[]; // ElectraPath approved (bookable)
  external?: MapStation[]; // OpenChargeMap (discovery only)
  selectedId?: string | null;
  onSelect?: (id: string, kind: 'internal' | 'external') => void;
  route?: [number, number][] | null; // [lat, lng] path
  radiusKm?: number;
  height?: number;
}

const bolt = (color: string, size: number, ring = false) =>
  L.divIcon({
    className: '',
    html: `<div style="width:${size}px;height:${size}px;transform:translate(-${size / 2}px,-${size / 2}px);border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35)${ring ? ',0 0 0 5px rgba(16,185,129,.35)' : ''};display:flex;align-items:center;justify-content:center">
      <svg viewBox="0 0 24 24" width="${size * 0.55}" height="${size * 0.55}"><path fill="#fff" d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg></div>`,
    iconSize: [0, 0],
  });

const userIcon = L.divIcon({
  className: '',
  html: `<div style="width:18px;height:18px;transform:translate(-9px,-9px);border-radius:50%;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 6px rgba(37,99,235,.28)"></div>`,
  iconSize: [0, 0],
});

export default function ChargerMap({
  userLocation,
  internal = [],
  external = [],
  selectedId,
  onSelect,
  route,
  radiusKm,
  height = 520,
}: Props) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const lastFitKey = useRef('');

  useEffect(() => {
    if (!el.current) return;
    const map = L.map(el.current).setView([22.9734, 78.6569], 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 150);
    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    const points: L.LatLngExpression[] = [];

    if (userLocation) {
      L.marker([userLocation.lat, userLocation.lng], { icon: userIcon, zIndexOffset: 1000 })
        .bindTooltip('Your location')
        .addTo(layer);
      points.push([userLocation.lat, userLocation.lng]);
      if (radiusKm) {
        L.circle([userLocation.lat, userLocation.lng], {
          radius: radiusKm * 1000,
          color: '#10b981',
          weight: 1,
          dashArray: '6 6',
          fillOpacity: 0.04,
        }).addTo(layer);
      }
    }

    const add = (list: MapStation[], kind: 'internal' | 'external') => {
      list.forEach((s) => {
        const [lng, lat] = s.location.coordinates;
        const selected = s._id === selectedId;
        const color = kind === 'internal' ? '#059669' : '#2563eb';
        const m = L.marker([lat, lng], {
          icon: bolt(color, selected ? 40 : 30, selected),
          zIndexOffset: selected ? 900 : 0,
        }).addTo(layer);
        m.bindTooltip(`${s.name}${kind === 'external' ? ' (external)' : ''}`);
        m.on('click', () => onSelectRef.current?.(s._id, kind));
        points.push([lat, lng]);
      });
    };
    add(external, 'external');
    add(internal, 'internal');

    if (route && route.length > 1) {
      L.polyline(route, { color: '#059669', weight: 5, opacity: 0.85 }).addTo(layer);
    }

    // Fit view when the result set / location changes (not on every selection)
    const fitKey = `${userLocation?.lat},${userLocation?.lng}|${internal.length}|${external.length}|${radiusKm}`;
    if (fitKey !== lastFitKey.current && points.length) {
      lastFitKey.current = fitKey;
      if (points.length === 1) map.setView(points[0], 14);
      else map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 15 });
    }
    if (route && route.length > 1) {
      map.fitBounds(L.latLngBounds(route), { padding: [40, 40] });
    }
  }, [userLocation, internal, external, selectedId, route, radiusKm]);

  return (
    <div className="relative rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-xl">
      <div ref={el} style={{ height }} className="w-full z-0" />
      <div className="absolute bottom-3 left-3 z-[500] bg-white/95 dark:bg-slate-900/95 rounded-xl px-3 py-2 text-[11px] font-semibold shadow-lg flex items-center gap-3 text-slate-700 dark:text-slate-200">
        <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded-full bg-emerald-600 inline-block" /> ElectraPath (bookable)</span>
        <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded-full bg-blue-600 inline-block" /> Other stations</span>
      </div>
    </div>
  );
}
