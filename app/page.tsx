'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';
import { calculateBatteryReachability } from '@/services/reachability';
import { IReachabilityResult } from '@/types';
import {
  Zap,
  BatteryCharging,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Play,
  ArrowDown,
  MapPin,
  Car,
  BarChart3,
  Leaf,
  Fuel,
  ShieldCheck,
  Clock,
  Compass,
  Battery,
  Sparkles,
} from 'lucide-react';

export default function HomePage() {
  const { t } = useLanguage();

  // Scroll position state for dynamic car-motion UX
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Compute smooth forward glide for the car without invading left text zone
  const scrollProgress = Math.min(scrollY / 450, 1);
  const carTranslateY = scrollProgress * 28;  // drives forward / down towards viewer
  const carTranslateX = -scrollProgress * 12; // very gentle natural road drift
  const carScale = 1 + scrollProgress * 0.05; // smooth forward zoom

  // Interactive Live Reachability Calculator Widget state
  const [batteryCapacity, setBatteryCapacity] = useState(40.5);
  const [batteryPercent, setBatteryPercent] = useState(24);
  const [efficiency, setEfficiency] = useState(6.5);
  const [distance, setDistance] = useState(32);
  const [calcResult, setCalcResult] = useState<IReachabilityResult | null>(null);

  const handleCalculate = () => {
    const res = calculateBatteryReachability({
      batteryCapacityKwh: batteryCapacity,
      currentBatteryPercent: batteryPercent,
      vehicleEfficiencyKmPerKwh: efficiency,
      distanceKm: distance,
    });
    setCalcResult(res);
  };

  const scrollToCalculator = () => {
    const el = document.getElementById('reachability-calculator');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="overflow-x-hidden bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100">

      {/* ===================== HERO SECTION ===================== */}
      <section className="relative min-h-[90vh] lg:min-h-screen flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#eef9f3] via-[#f7fcf9] to-white dark:from-slate-950 dark:via-slate-900 dark:to-slate-900 pt-4 sm:pt-6 pb-6">

        {/* Ambient Top Glow */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-400/10 dark:bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

        {/* Top Badges Row */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex items-center justify-between z-10 pt-2 pb-2">
          {/* Left Badge: Next-Gen EV Mobility */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 dark:bg-slate-900/95 border border-emerald-200/80 dark:border-emerald-800/80 text-slate-700 dark:text-slate-200 text-xs font-bold shadow-sm backdrop-blur-sm">
            <span className="w-2 h-2 rounded-full bg-[#00D084] animate-pulse" />
            <span>{t.hero.nextGenBadge}</span>
          </div>

          {/* Right Floating Badge: 100% Eco Friendly */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 dark:bg-slate-900/95 border border-emerald-200/80 dark:border-emerald-800/80 text-[#00A86B] dark:text-emerald-400 text-xs font-bold shadow-sm backdrop-blur-sm">
            <div className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center">
              <Leaf className="w-3 h-3 text-[#00D084] fill-[#00D084]" />
            </div>
            <span>{t.hero.ecoFriendlyBadge}</span>
          </div>
        </div>

        {/* Hero Main Two-Column Content Grid */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex-1 flex items-center py-4 sm:py-6 z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center w-full">

            {/* Left Content Column */}
            <div className="lg:col-span-6 xl:col-span-6 space-y-5 lg:space-y-6 text-left pr-0 lg:pr-4">
              {/* Main Headline */}
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[46px] xl:text-[54px] font-black text-[#0B1E36] dark:text-white tracking-tight leading-[1.15] break-words">
                {t.hero.headlinePart1} <br className="hidden sm:block" />
                {t.hero.headlinePart2}{' '}
                <span className="text-[#00D084] font-black">{t.hero.headlineHighlight}</span>
              </h1>

              {/* Subtitle */}
              <p className="text-sm sm:text-base md:text-lg text-slate-600 dark:text-slate-300 max-w-lg leading-relaxed font-normal">
                {t.hero.subtitle}
              </p>

              {/* CTA Action Button */}
              <div className="pt-2">
                <Link
                  href="/find-charger"
                  className="inline-flex items-center gap-3 px-8 py-3.5 sm:py-4 rounded-full font-extrabold text-sm text-[#0B1E36] bg-[#00E575] hover:bg-[#00D084] shadow-lg shadow-emerald-400/30 hover:shadow-emerald-400/50 hover:scale-105 active:scale-95 transition-all"
                >
                  <span>{t.hero.ctaExplore}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              {/* Mouse Scroll Down Indicator */}
              <div className="pt-2 flex items-center gap-2.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                <button
                  type="button"
                  onClick={scrollToCalculator}
                  className="flex items-center gap-2 hover:text-[#00D084] transition-colors group"
                >
                  <div className="w-5 h-8 rounded-full border-2 border-slate-400 dark:border-slate-600 flex items-start justify-center p-1 group-hover:border-[#00D084] transition-colors">
                    <div className="w-1 h-2 rounded-full bg-slate-500 group-hover:bg-[#00D084] animate-bounce" />
                  </div>
                  <span>{t.hero.scrollDown} ↓</span>
                </button>
              </div>
            </div>

            {/* Right Visual: Clean, High-Resolution EV Car Scene with Safe Smooth Motion */}
            <div className="lg:col-span-6 xl:col-span-6 relative flex items-center justify-center lg:justify-end overflow-visible">
              <div
                className="relative w-full max-w-xl xl:max-w-2xl transition-transform ease-out will-change-transform"
                style={{
                  transform: `translate3d(${carTranslateX}px, ${carTranslateY}px, 0) scale(${carScale})`,
                  transitionDuration: '100ms',
                }}
              >
                {/* Subtle Ambient Glow */}
                <div className="absolute inset-0 bg-gradient-to-tr from-emerald-400/15 via-teal-300/10 to-transparent rounded-full blur-2xl pointer-events-none -z-10" />

                <img
                  src="/hero-future-clean-sharp.png"
                  alt="Futuristic ElectraPath EV Sedan & Charging Station"
                  className="w-full h-auto object-contain select-none pointer-events-none"
                  style={{ imageRendering: '-webkit-optimize-contrast' }}
                  draggable={false}
                />

                {/* Subtle Live Dynamic Charge Indicator Badge on Car Station */}
                <div className="absolute top-4 right-4 hidden sm:flex items-center gap-2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 py-1.5 rounded-full border border-emerald-400/40 shadow-lg text-[11px] font-extrabold text-[#0B1E36] dark:text-white">
                  <span className="w-2 h-2 rounded-full bg-[#00D084] animate-ping" />
                  <span>{t.hero.activeSpeed}</span>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* ── Floating 4 Quick-Access Feature Deck (01, 02, 03, 04) ── */}
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 z-20 mt-4 sm:mt-6 mb-2">
          <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-none p-5 sm:p-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-slate-800">
            
            {/* Card 01 */}
            <Link
              href="/find-charger"
              className="group flex flex-col justify-between hover:-translate-y-1 transition-all pt-2 sm:pt-0"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70 text-[#00D084] flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform border border-emerald-100 dark:border-emerald-900">
                  <MapPin className="w-6 h-6" />
                </div>
                <span className="text-xs font-black text-slate-300 dark:text-slate-600">01</span>
              </div>
              <div>
                <h4 className="font-extrabold text-sm sm:text-base text-[#0B1E36] dark:text-white group-hover:text-[#00D084] transition-colors leading-snug">
                  {t.featuresDeck.card1Title}
                </h4>
                <p className="text-xs text-slate-400 dark:text-slate-400 mt-1 leading-relaxed">
                  {t.featuresDeck.card1Desc}
                </p>
              </div>
            </Link>

            {/* Card 02 */}
            <Link
              href="/map"
              className="group flex flex-col justify-between hover:-translate-y-1 transition-all pt-4 sm:pt-0 sm:pl-6"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70 text-[#00D084] flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform border border-emerald-100 dark:border-emerald-900">
                  <Fuel className="w-6 h-6" />
                </div>
                <span className="text-xs font-black text-slate-300 dark:text-slate-600">02</span>
              </div>
              <div>
                <h4 className="font-extrabold text-sm sm:text-base text-[#0B1E36] dark:text-white group-hover:text-[#00D084] transition-colors leading-snug">
                  {t.featuresDeck.card2Title}
                </h4>
                <p className="text-xs text-slate-400 dark:text-slate-400 mt-1 leading-relaxed">
                  {t.featuresDeck.card2Desc}
                </p>
              </div>
            </Link>

            {/* Card 03 */}
            <Link
              href="/stations"
              className="group flex flex-col justify-between hover:-translate-y-1 transition-all pt-4 sm:pt-0 sm:pl-6"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70 text-[#00D084] flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform border border-emerald-100 dark:border-emerald-900">
                  <BarChart3 className="w-6 h-6" />
                </div>
                <span className="text-xs font-black text-slate-300 dark:text-slate-600">03</span>
              </div>
              <div>
                <h4 className="font-extrabold text-sm sm:text-base text-[#0B1E36] dark:text-white group-hover:text-[#00D084] transition-colors leading-snug">
                  {t.featuresDeck.card3Title}
                </h4>
                <p className="text-xs text-slate-400 dark:text-slate-400 mt-1 leading-relaxed">
                  {t.featuresDeck.card3Desc}
                </p>
              </div>
            </Link>

            {/* Card 04 */}
            <button
              type="button"
              onClick={scrollToCalculator}
              className="group text-left flex flex-col justify-between hover:-translate-y-1 transition-all pt-4 sm:pt-0 sm:pl-6"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70 text-[#00D084] flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform border border-emerald-100 dark:border-emerald-900">
                  <Battery className="w-6 h-6" />
                </div>
                <span className="text-xs font-black text-slate-300 dark:text-slate-600">04</span>
              </div>
              <div>
                <h4 className="font-extrabold text-sm sm:text-base text-[#0B1E36] dark:text-white group-hover:text-[#00D084] transition-colors leading-snug">
                  {t.featuresDeck.card4Title}
                </h4>
                <p className="text-xs text-slate-400 dark:text-slate-400 mt-1 leading-relaxed">
                  {t.featuresDeck.card4Desc}
                </p>
              </div>
            </button>

          </div>
        </div>

      </section>

      {/* ===================== SECTION: WHY ELECTRAPATH? ===================== */}
      <section className="py-20 lg:py-28 relative overflow-hidden bg-gradient-to-b from-white via-[#f7fcf9] to-white dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Left Content */}
            <div className="lg:col-span-6 space-y-6">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[#00A86B] dark:text-emerald-400 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-[#00D084]" />
                <span>{t.whyUs.badge}</span>
              </div>

              {/* Title */}
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#0B1E36] dark:text-white tracking-tight leading-tight">
                {t.whyUs.titlePart1} <br />
                <span className="text-[#00D084]">{t.whyUs.titlePart2}</span>
              </h2>

              {/* Body */}
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                {t.whyUs.desc}
              </p>

              {/* 3 Value Pillars */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
                <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-100 dark:border-slate-800 shadow-sm flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/80 flex items-center justify-center text-[#00D084] flex-shrink-0">
                    <Leaf className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="font-bold text-xs text-[#0B1E36] dark:text-white">{t.whyUs.pillar1Title}</h5>
                    <p className="text-[10px] text-slate-400">{t.whyUs.pillar1Sub}</p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-100 dark:border-slate-800 shadow-sm flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/80 flex items-center justify-center text-[#00D084] flex-shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="font-bold text-xs text-[#0B1E36] dark:text-white">{t.whyUs.pillar2Title}</h5>
                    <p className="text-[10px] text-slate-400">{t.whyUs.pillar2Sub}</p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-100 dark:border-slate-800 shadow-sm flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/80 flex items-center justify-center text-[#00D084] flex-shrink-0">
                    <Compass className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="font-bold text-xs text-[#0B1E36] dark:text-white">{t.whyUs.pillar3Title}</h5>
                    <p className="text-[10px] text-slate-400">{t.whyUs.pillar3Sub}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Arched Graphic from UI Reference */}
            <div className="lg:col-span-6 flex justify-center lg:justify-end">
              <div className="relative max-w-lg w-full group">
                <div className="relative rounded-[36px] overflow-hidden border-4 border-emerald-400/40 shadow-2xl shadow-emerald-500/10">
                  <img
                    src="/why-electrapath-arch-clean.png"
                    alt="ElectraPath Smart Charging & City Mobility"
                    className="w-full h-auto object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ===================== SECTION: LIVE REACHABILITY CALCULATOR ===================== */}
      <section id="reachability-calculator" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-3 mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-[#00D084] bg-emerald-50 dark:bg-emerald-950 px-3.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
            {t.reachability.badge}
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#0B1E36] dark:text-white tracking-tight">
            {t.reachability.title}
          </h2>
          <p className="text-slate-600 dark:text-slate-300 text-sm max-w-xl mx-auto">
            {t.reachability.desc}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Controls */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-6">
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {t.reachability.batteryCapacity}
                </label>
                <span className="text-xs font-mono font-bold text-[#00D084]">{batteryCapacity} kWh</span>
              </div>
              <input
                type="range"
                min="20"
                max="100"
                step="0.5"
                value={batteryCapacity}
                onChange={(e) => setBatteryCapacity(parseFloat(e.target.value))}
                className="w-full accent-[#00D084]"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {t.reachability.currentBattery}
                </label>
                <span className="text-xs font-mono font-bold text-[#00D084]">{batteryPercent}%</span>
              </div>
              <input
                type="range"
                min="5"
                max="100"
                value={batteryPercent}
                onChange={(e) => setBatteryPercent(parseInt(e.target.value))}
                className="w-full accent-[#00D084]"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {t.reachability.efficiency}
                </label>
                <span className="text-xs font-mono font-bold text-[#00D084]">{efficiency} km/kWh</span>
              </div>
              <input
                type="range"
                min="3.0"
                max="9.0"
                step="0.1"
                value={efficiency}
                onChange={(e) => setEfficiency(parseFloat(e.target.value))}
                className="w-full accent-[#00D084]"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {t.reachability.distance}
                </label>
                <span className="text-xs font-mono font-bold text-[#00D084]">{distance} km</span>
              </div>
              <input
                type="range"
                min="5"
                max="150"
                value={distance}
                onChange={(e) => setDistance(parseInt(e.target.value))}
                className="w-full accent-[#00D084]"
              />
            </div>

            <button
              onClick={handleCalculate}
              className="w-full py-4 rounded-full font-black text-xs text-white bg-[#00D084] hover:bg-[#00b775] hover:scale-105 shadow-xl shadow-emerald-500/25 transition-all flex items-center justify-center gap-2"
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>{t.reachability.calculateButton}</span>
            </button>
          </div>

          {/* Result Output Display */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl min-h-[380px] flex flex-col justify-center">
            {calcResult ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <p className="text-xs font-medium text-slate-500">{t.reachability.safetyStatus}</p>
                    <span
                      className={`inline-block mt-1 px-3.5 py-1 rounded-full text-xs font-extrabold ${
                        calcResult.safetyLevel === 'SAFE_TO_REACH'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : calcResult.safetyLevel === 'REACHABLE_WITH_LOW_RESERVE'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                      }`}
                    >
                      {calcResult.safetyLevel.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-medium text-slate-500">{t.reachability.arrivalBattery}</p>
                    <p className="text-4xl font-black text-[#00D084]">{calcResult.arrivalBatteryPercent}%</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl">
                    <p className="text-slate-400 font-medium">{t.reachability.currentEnergy}</p>
                    <p className="text-base font-black text-slate-900 dark:text-white mt-1">
                      {calcResult.currentEnergyKwh} kWh
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl">
                    <p className="text-slate-400 font-medium">{t.reachability.energyRequired}</p>
                    <p className="text-base font-black text-slate-900 dark:text-white mt-1">
                      {calcResult.estimatedEnergyRequiredKwh} kWh
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl">
                    <p className="text-slate-400 font-medium">{t.reachability.routeEta}</p>
                    <p className="text-base font-black text-slate-900 dark:text-white mt-1">
                      {calcResult.etaMinutes} Mins
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#00D084] flex-shrink-0 mt-0.5" />
                  <p className="leading-relaxed font-medium">{calcResult.safetyMessage}</p>
                </div>
              </div>
            ) : (
              <div className="text-center text-slate-400 space-y-3 py-8">
                <BatteryCharging className="w-12 h-12 text-[#00D084] mx-auto animate-pulse" />
                <p className="text-base font-bold text-slate-700 dark:text-slate-300">
                  {t.reachability.readyTitle}
                </p>
                <p className="text-xs max-w-sm mx-auto">
                  {t.reachability.readyDesc}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ===================== SECTION: CTA BANNER ===================== */}
      <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-[36px] overflow-hidden bg-gradient-to-r from-[#04281B] via-[#093D28] to-[#04281B] text-white p-8 sm:p-12 lg:p-16 shadow-2xl flex flex-col lg:flex-row items-center justify-between gap-8">
          
          {/* Left Text & Giant Glowing Bolt */}
          <div className="flex items-center gap-6 z-10">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-[#00D084]/20 border border-[#00D084]/30 flex items-center justify-center flex-shrink-0 text-[#00D084]">
              <Zap className="w-9 h-9 sm:w-12 sm:h-12 fill-[#00D084] animate-pulse" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">
                {t.ctaBanner.title}
              </h3>
              <p className="text-slate-300 text-sm sm:text-base">
                {t.ctaBanner.subtitle}
              </p>
              <div className="pt-2">
                <Link
                  href="/find-charger"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full font-bold text-xs sm:text-sm text-[#0B1E36] bg-[#00E575] hover:bg-[#00D084] shadow-lg hover:scale-105 transition-all"
                >
                  <span>{t.ctaBanner.button}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Right Scenic Road Image from reference UI */}
          <div className="w-full lg:w-1/2 flex justify-end z-10">
            <img
              src="/cta-scenic-road.png"
              alt="Scenic Electric Mobility Road"
              className="w-full max-w-md h-auto object-contain rounded-2xl shadow-xl"
            />
          </div>

          {/* Ambient Decorative Backdrop Glow */}
          <div className="absolute inset-0 bg-radial-gradient from-emerald-500/10 to-transparent pointer-events-none" />
        </div>
      </section>

    </div>
  );
}
