'use client';

import React from 'react';
import Link from 'next/link';
import { ElectraPathLogo } from '@/components/Navbar';
import { CheckCircle2 } from 'lucide-react';

export default function VerifyEmailPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 sm:px-6 lg:px-8 py-12">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 rounded-3xl shadow-2xl text-center space-y-6">
        <div className="flex justify-center">
          <ElectraPathLogo />
        </div>
        <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto animate-bounce" />
        <h2 className="text-2xl font-black text-slate-900 dark:text-white">Email Verified!</h2>
        <p className="text-xs text-slate-500">Your email address has been verified for ElectraPath EV Intelligence.</p>
        <Link
          href="/login"
          className="inline-block px-8 py-3 rounded-2xl font-extrabold text-xs text-white bg-gradient-to-r from-emerald-500 to-teal-600 shadow-xl"
        >
          Continue to Account
        </Link>
      </div>
    </div>
  );
}
