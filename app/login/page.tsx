'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { ElectraPathLogo } from '@/components/Navbar';
import { LogIn, Sparkles, AlertCircle, ArrowRight } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Login failed');
      }

      login(data.token, data.user);

      if (data.user.role === 'ADMIN') router.push('/admin/dashboard');
      else if (data.user.role === 'OWNER') router.push('/owner/dashboard');
      else router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const fillQuickAccount = async (roleEmail: string) => {
    setEmail(roleEmail);
    setPassword('electrapath123');
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 sm:px-6 lg:px-8 py-12">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 rounded-3xl shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <ElectraPathLogo />
          </div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white mt-4">
            {t.auth.welcomeBack}
          </h2>
          <p className="text-xs text-slate-500">
            {t.auth.signInSubtitle}
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              {t.auth.emailLabel}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@electrapath.app"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-slate-700 dark:text-slate-300">
                {t.auth.passwordLabel}
              </label>
              <Link href="/forgot-password" className="text-emerald-600 dark:text-emerald-400 hover:underline">
                Forgot?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl font-extrabold text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <span>{loading ? t.auth.signingIn : t.auth.signInBtn}</span>
            <LogIn className="w-4 h-4" />
          </button>
        </form>

        {/* Quick Demo Credentials Autofill */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <p className="text-[11px] font-bold text-slate-500 text-center flex items-center justify-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Quick Test Accounts (Click to Fill)
          </p>
          <div className="grid grid-cols-3 gap-2 text-[10px]">
            <button
              onClick={() => fillQuickAccount('user@electrapath.app')}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 font-bold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
            >
              User Demo
            </button>
            <button
              onClick={() => fillQuickAccount('owner@electrapath.app')}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 font-bold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
            >
              Owner Demo
            </button>
            <button
              onClick={() => fillQuickAccount('admin@electrapath.app')}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 font-bold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
            >
              Admin Demo
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-500">
          {t.auth.noAccount}{' '}
          <Link href="/register" className="font-bold text-emerald-600 dark:text-emerald-400 hover:underline">
            {t.auth.createAccount}
          </Link>
        </p>
      </div>
    </div>
  );
}
