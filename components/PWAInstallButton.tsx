'use client';

import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '@/hooks/usePWAInstall';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#0F6E65]/25 bg-[#0F6E65]/10 text-[#0F6E65] dark:border-[#2DD4BF]/30 dark:bg-[#2DD4BF]/10 dark:text-[#2DD4BF] font-medium transition-colors hover:bg-[#0F6E65]/15 whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-3 py-2 text-xs' : 'w-full px-4 py-2.5 text-sm'
        }`}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>হোম স্ক্রিনে ইনস্টল করুন</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#E5DEC9] dark:border-[#2F3431] bg-white dark:bg-[#262A27] text-[#1C1E1C] dark:text-[#F3F1EB] font-medium transition-colors hover:bg-[#F2ECE1] dark:hover:bg-[#2F3431] whitespace-nowrap shrink-0 cursor-pointer ${
            compact ? 'px-3 py-2 text-xs' : 'w-full px-4 py-2.5 text-sm'
          }`}
        >
          <Share className="h-4 w-4 shrink-0" />
          <span>ফোনে ইনস্টল নির্দেশিকা</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#1D201E] border border-[#E5DEC9] dark:border-[#2F3431] p-6 shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#1C1E1C] dark:text-[#F3F1EB]">
                  আইফোন বা আইপ্যাডে ইনস্টল করুন
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="বন্ধ করুন"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-[#5C5B55] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
                <li>১. Safari ব্রাউজারের নিচের <strong className="text-[#1C1E1C] dark:text-[#F3F1EB]">Share</strong> বোতামে ট্যাপ করুন।</li>
                <li>২. নিচে স্ক্রল করে <strong className="text-[#1C1E1C] dark:text-[#F3F1EB]">Add to Home Screen</strong> নির্বাচন করুন।</li>
                <li>৩. ওপরে <strong className="text-[#1C1E1C] dark:text-[#F3F1EB]">Add</strong> চাপলেই অ্যাপটি হোম স্ক্রিনে চলে আসবে।</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[#0F6E65] text-sm font-medium text-white hover:bg-[#0B5750] transition-colors cursor-pointer"
              >
                বুঝেছি
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
