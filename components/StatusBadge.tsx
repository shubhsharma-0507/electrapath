import React from 'react';

const STYLES: Record<string, string> = {
  APPROVED: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  PENDING: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  REJECTED: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
  SUSPENDED: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${STYLES[status] || STYLES.PENDING}`}>
      {status}
    </span>
  );
}
