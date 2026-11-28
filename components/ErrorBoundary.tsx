'use client';

import React from 'react';
import { RefreshCw, AlertCircle } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'অপ্রত্যাশিত ত্রুটি' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex items-center justify-center bg-[#FAF7F2] dark:bg-[#141615] p-6">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#1D201E] border border-[#E5DEC9] dark:border-[#2F3431] p-6 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/10 text-red-700 dark:text-red-400">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-semibold text-[#1C1E1C] dark:text-[#F3F1EB]">
              কিছু একটা সমস্যা হয়েছে
            </h2>
            <p className="mt-2 text-sm text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
              অ্যাপটি চালাতে সাময়িক বাধা এসেছে। অনুগ্রহ করে পৃষ্ঠাটি পুনরায় লোড করুন অথবা সংযোগ পরীক্ষা করুন।
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0F6E65] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0B5750] transition-colors cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              আবার চেষ্টা করুন
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
