import React from 'react';
import { Check, Cloud, Loader2 } from 'lucide-react';
import type { SyncStatus } from '../../utils/pendingSyncQueue';

interface SyncStatusBadgeProps {
  status: SyncStatus;
  compact?: boolean;
  darkSurface?: boolean;
  className?: string;
}

export const SyncStatusBadge: React.FC<SyncStatusBadgeProps> = ({
  status,
  compact = false,
  darkSurface = false,
  className = '',
}) => {
  if (status === 'saving') {
    return (
      <span
        title="ব্যাকগ্রাউন্ডে ক্লাউড ও স্থানীয় স্টোরেজে সেভ হচ্ছে..."
        className={`inline-flex items-center gap-1.5 rounded-full font-semibold border transition-colors ${
          compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
        } ${
          darkSurface
            ? 'bg-sky-500/20 text-sky-200 border-sky-400/40'
            : 'bg-sky-50 text-sky-800 border-sky-200'
        } ${className}`}
      >
        <span className="relative flex h-2 w-2 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500" />
        </span>
        <Loader2 className="w-3 h-3 animate-spin shrink-0" />
        <span>Saving</span>
      </span>
    );
  }

  if (status === 'pending') {
    return (
      <span
        title="ব্রাউজারে অটো-সেভ সম্পন্ন; ক্লাউড সিঙ্কের অপেক্ষায় রয়েছে"
        className={`inline-flex items-center gap-1.5 rounded-full font-semibold border transition-colors ${
          compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
        } ${
          darkSurface
            ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
            : 'bg-amber-50 text-amber-900 border-amber-300'
        } ${className}`}
      >
        <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
        <Cloud className="w-3 h-3 shrink-0" />
        <span>Pending Sync</span>
      </span>
    );
  }

  return (
    <span
      title="ক্লাউড ও স্থানীয় ডেটাবেজের সাথে সম্পূর্ণ সিঙ্ক সম্পন্ন হয়েছে"
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold border transition-colors ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
      } ${
        darkSurface
          ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
          : 'bg-emerald-50 text-emerald-800 border-emerald-200'
      } ${className}`}
    >
      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
      <Check className="w-3 h-3 shrink-0" />
      <span>Synced</span>
    </span>
  );
};
