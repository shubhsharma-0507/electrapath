'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import {
  Globe,
  Sun,
  Moon,
  User,
  LogOut,
  Menu,
  X,
  LayoutDashboard,
} from 'lucide-react';

export function ElectraPathLogo({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 group ${className}`}>
      <img
        src="/electrapath-brand-logo.png"
        alt="ElectraPath"
        className="h-8 sm:h-9 w-auto object-contain transition-transform group-hover:scale-105"
        onError={(e) => {
          (e.target as HTMLImageElement).src = '/logo.png';
        }}
      />
    </div>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { language, setLanguage, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    router.push('/');
  };

  const navLinks = [
    { href: '/', label: t.nav.home },
    { href: '/features', label: t.nav.features },
    { href: '/stations', label: t.nav.chargingNetwork },
    { href: '/about', label: t.nav.about },
    { href: '/contact', label: t.nav.contact },
  ];

  return (
    <header className="sticky top-0 z-50 w-full backdrop-blur-md bg-white/90 dark:bg-slate-900/90 border-b border-emerald-50/70 dark:border-slate-800/60 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center">
          <ElectraPathLogo />
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-7 lg:gap-8">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm transition-all relative py-1.5 hover:text-[#00D084] ${
                  isActive
                    ? 'text-[#0B1E36] dark:text-white font-bold'
                    : 'text-slate-600 dark:text-slate-300 font-medium'
                }`}
              >
                <span>{link.label}</span>
                {isActive && (
                  <span className="absolute -bottom-1 left-0 right-0 h-[3px] bg-[#00D084] rounded-full shadow-sm shadow-emerald-500/50" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Action Controls (Language, Theme Switch, Login Button) */}
        <div className="hidden md:flex items-center gap-3">
          {/* Language Switcher */}
          <button
            onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all border border-slate-200/80 dark:border-slate-700 shadow-sm"
            title="Switch Language / भाषा बदलें"
          >
            <Globe className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span>{language === 'en' ? 'EN' : 'हिन्दी'}</span>
            <span className="text-[9px] text-slate-400">▼</span>
          </button>

          {/* Theme Switch Pill */}
          <button
            onClick={toggleTheme}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#EBF8F2] dark:bg-slate-800 border border-[#BCECD4] dark:border-slate-700 shadow-sm hover:opacity-95 transition-all"
            title="Toggle Light/Dark Theme"
          >
            <Sun className={`w-3.5 h-3.5 ${theme === 'light' ? 'text-amber-500 fill-amber-400' : 'text-slate-400'}`} />
            <div className={`w-4 h-4 rounded-full transition-transform ${theme === 'dark' ? 'bg-[#00D084]' : 'bg-[#00B775]'}`} />
            <Moon className={`w-3.5 h-3.5 ${theme === 'dark' ? 'text-emerald-300 fill-emerald-300' : 'text-slate-400'}`} />
          </button>

          {/* Divider */}
          <span className="text-slate-200 dark:text-slate-700 select-none">|</span>

          {/* Auth Controls */}
          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href={
                  user.role === 'ADMIN'
                    ? '/admin/dashboard'
                    : user.role === 'OWNER'
                    ? '/owner/dashboard'
                    : '/dashboard'
                }
                className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-md shadow-emerald-500/20 transition-all"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>
                  {user.role === 'ADMIN'
                    ? t.nav.adminPortal
                    : user.role === 'OWNER'
                    ? t.nav.ownerPortal
                    : t.nav.dashboard}
                </span>
              </Link>
              <button
                onClick={handleLogout}
                className="p-2 rounded-full text-rose-600 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors border border-rose-200/50 dark:border-rose-900/50"
                title={t.nav.logout}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-bold text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow transition-all"
            >
              <User className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>{t.nav.login}</span>
            </Link>
          )}
        </div>

        {/* Mobile Menu Button */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
            className="p-1.5 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800"
          >
            {language === 'en' ? 'EN' : 'हिन्दी'}
          </button>
          <button
            onClick={toggleTheme}
            className="p-1.5 rounded-lg text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-400" />}
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 pt-3 pb-6 space-y-3">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-base font-medium text-slate-700 dark:text-slate-200 hover:text-[#00D084]"
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2">
            {user ? (
              <>
                <Link
                  href={
                    user.role === 'ADMIN'
                      ? '/admin/dashboard'
                      : user.role === 'OWNER'
                      ? '/owner/dashboard'
                      : '/dashboard'
                  }
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-emerald-500 to-teal-600"
                >
                  {t.nav.dashboard} ({user.role})
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-full text-center py-2.5 rounded-lg text-sm font-semibold text-rose-600 bg-rose-50 dark:bg-rose-950/30"
                >
                  {t.nav.logout}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 rounded-lg text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800"
                >
                  {t.nav.login}
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-emerald-500 to-teal-600"
                >
                  {t.nav.register}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
