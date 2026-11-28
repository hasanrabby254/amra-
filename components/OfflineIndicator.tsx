'use client';

import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-xl bg-amber-700 text-white px-4 py-2 text-xs font-medium shadow-md whitespace-nowrap"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>ইন্টারনেট সংযোগ বিচ্ছিন্ন — সংযোগ ফিরলে মেসেজ সিঙ্ক হবে</span>
    </div>
  );
}
