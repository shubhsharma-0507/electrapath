'use client';

import React from 'react';
import { HelpCircle } from 'lucide-react';

export default function FAQPage() {
  const faqs = [
    {
      q: 'How does ElectraPath calculate battery reachability?',
      a: 'We calculate Current Energy = batteryCapacity × batteryPercent / 100 and compare it against Estimated Energy Required = routeDistance / vehicleEfficiency. Safety levels (Safe, Low Reserve, High Risk, Not Recommended) warn you if your arrival battery falls below safe reserve levels.',
    },
    {
      q: 'How are queue waiting times predicted?',
      a: 'We query actual MongoDB records of active charging sessions and upcoming confirmed bookings for each charger bay to calculate deterministic wait times.',
    },
    {
      q: 'What payment methods are supported?',
      a: 'We use official Razorpay payment gateway integration, supporting Credit/Debit Cards, UPI (GPay, PhonePe, Paytm), NetBanking, and Wallets.',
    },
    {
      q: 'Can I cancel my reservation?',
      a: 'Yes, reservations can be cancelled directly from your User Dashboard prior to your start time according to the station owner cancellation policy.',
    },
    {
      q: 'How do station owners register their chargers?',
      a: 'Station operators can sign up for an Owner Account, submit their station coordinates, charger power kW, connector types, and pricing. Once reviewed and approved by an Admin, the station becomes live to the public.',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-black text-slate-900 dark:text-white">Frequently Asked Questions</h1>
        <p className="text-slate-600 dark:text-slate-300 text-base max-w-lg mx-auto">
          Everything you need to know about ElectraPath EV intelligence, reachability calculations, and booking.
        </p>
      </div>

      <div className="space-y-6">
        {faqs.map((faq, idx) => (
          <div
            key={idx}
            className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-md space-y-2"
          >
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-emerald-500 flex-shrink-0" />
              <span>{faq.q}</span>
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pl-7">{faq.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
