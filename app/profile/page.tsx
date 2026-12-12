'use client';

import React from 'react';
import { useAuth } from '@/context/AuthContext';
import { User, Mail, Shield, Globe } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export default function ProfilePage() {
  const { user } = useAuth();
  const { language, setLanguage } = useLanguage();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">Account Profile</h1>
        <p className="text-xs text-slate-500 mt-1">Manage user credentials and language preferences.</p>
      </div>

      <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-6">
        <div className="flex items-center gap-4 border-b border-slate-100 dark:border-slate-800 pb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-600 text-white font-black text-2xl flex items-center justify-center">
            {user?.name?.[0] || 'U'}
          </div>
          <div>
            <h3 className="text-xl font-black text-slate-900 dark:text-white">{user?.name}</h3>
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
              <Mail className="w-3.5 h-3.5" /> {user?.email}
            </p>
          </div>
        </div>

        <div className="space-y-4 text-xs">
          <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
            <span className="text-slate-400">Account Role</span>
            <span className="font-extrabold text-emerald-600 dark:text-emerald-400">{user?.role}</span>
          </div>

          <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
            <span className="text-slate-400">Language Preference</span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as any)}
              className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold border-0 outline-none text-slate-900 dark:text-white"
            >
              <option value="en">English</option>
              <option value="hi">हिंदी (Hindi)</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
