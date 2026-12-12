'use client';

import React from 'react';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="relative bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 pt-16 pb-12 border-t border-slate-100 dark:border-slate-800/80 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Main Footer Row */}
        <div className="flex flex-col lg:flex-row items-center justify-between gap-8 pb-10 border-b border-slate-100 dark:border-slate-800/80">
          
          {/* Left Brand */}
          <div className="flex flex-col sm:flex-row items-center gap-3 text-center sm:text-left">
            <Link href="/" className="flex items-center gap-2">
              <img
                src="/electrapath-brand-logo.png"
                alt="ElectraPath"
                className="h-8 w-auto object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/logo.png';
                }}
              />
            </Link>
            <div className="hidden sm:block h-4 w-[1px] bg-slate-200 dark:bg-slate-700" />
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {t.footer.tagline}
            </span>
          </div>

          {/* Center Links */}
          <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
            <Link href="/about" className="hover:text-[#00D084] transition-colors">
              {t.footer.aboutUs}
            </Link>
            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">|</span>
            <Link href="/features" className="hover:text-[#00D084] transition-colors">
              {t.footer.features}
            </Link>
            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">|</span>
            <Link href="/stations" className="hover:text-[#00D084] transition-colors">
              {t.footer.chargingNetwork}
            </Link>
            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">|</span>
            <Link href="/contact" className="hover:text-[#00D084] transition-colors">
              {t.footer.contact}
            </Link>
            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">|</span>
            <Link href="/privacy" className="hover:text-[#00D084] transition-colors">
              {t.footer.privacy}
            </Link>
            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">|</span>
            <Link href="/terms" className="hover:text-[#00D084] transition-colors">
              {t.footer.terms}
            </Link>
          </nav>

          {/* Right Social Icons */}
          <div className="flex items-center gap-3">
            {/* X / Twitter */}
            <a
              href="https://twitter.com"
              target="_blank"
              rel="noreferrer"
              className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-slate-700 dark:text-slate-200 hover:text-[#00D084] flex items-center justify-center transition-all border border-slate-200/60 dark:border-slate-700 shadow-sm"
              title="X (Twitter)"
            >
              <span className="font-bold text-xs">𝕏</span>
            </a>
            {/* YouTube */}
            <a
              href="https://youtube.com"
              target="_blank"
              rel="noreferrer"
              className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-slate-700 dark:text-slate-200 hover:text-[#00D084] flex items-center justify-center transition-all border border-slate-200/60 dark:border-slate-700 shadow-sm text-xs font-bold"
              title="YouTube"
            >
              ▶
            </a>
            {/* LinkedIn */}
            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noreferrer"
              className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-slate-700 dark:text-slate-200 hover:text-[#00D084] flex items-center justify-center transition-all border border-slate-200/60 dark:border-slate-700 shadow-sm text-xs font-bold"
              title="LinkedIn"
            >
              in
            </a>
            {/* Instagram */}
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-slate-700 dark:text-slate-200 hover:text-[#00D084] flex items-center justify-center transition-all border border-slate-200/60 dark:border-slate-700 shadow-sm text-xs font-bold"
              title="Instagram"
            >
              📸
            </a>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="pt-8 text-center text-xs text-slate-400 dark:text-slate-500">
          {t.footer.copyright}
        </div>
      </div>

      {/* Decorative Bottom Wave */}
      <div className="absolute bottom-0 left-0 right-0 h-10 pointer-events-none opacity-40">
        <svg
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
          className="w-full h-full text-emerald-400/20 dark:text-emerald-900/30 fill-current"
        >
          <path d="M0,0 C150,90 350,-40 500,60 C650,160 900,10 1200,40 L1200,120 L0,120 Z" />
        </svg>
      </div>
    </footer>
  );
}
