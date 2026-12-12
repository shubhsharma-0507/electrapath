'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ElectraPathLogo } from '@/components/Navbar';
import { Mail, CheckCircle2 } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 sm:px-6 lg:px-8 py-12">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 rounded-3xl shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <ElectraPathLogo />
          </div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white mt-4">Forgot Password</h2>
          <p className="text-xs text-slate-500">Enter your email address to receive password reset instructions.</p>
        </div>

        {sent ? (
          <div className="text-center py-6 space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h3 className="font-bold text-base text-slate-900 dark:text-white">Reset Link Sent</h3>
            <p className="text-xs text-slate-500">If an account exists for {email}, a reset link has been dispatched.</p>
            <Link href="/login" className="inline-block mt-2 font-bold text-xs text-emerald-600 hover:underline">
              Back to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-0 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl font-extrabold text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-md transition-all flex items-center justify-center gap-2"
            >
              <span>Send Reset Instructions</span>
              <Mail className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
