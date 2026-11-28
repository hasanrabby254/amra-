'use client';

import React, { useState } from 'react';
import {
  Clock,
  Check,
  CheckCircle2,
  BookmarkCheck,
  Moon,
  Briefcase,
  Sparkles,
  MessageSquareText,
} from 'lucide-react';
import {
  AVAILABILITY_OPTIONS,
  BACK_AT_PRESETS,
  LIMITS,
  getAvailabilityMeta,
  type AvailabilityStatus,
  type ChatMessage,
  type UserProfile,
} from '@/lib/types';
import { formatLastSeenBn, formatTimeBn, toBengaliDigits } from '@/lib/bengali';
import { Avatar } from './Avatar';

interface StatusPanelProps {
  me: UserProfile;
  partner: UserProfile | null;
  pendingReplies: ChatMessage[];
  bengaliNumerals: boolean;
  onUpdateStatus: (status: AvailabilityStatus, backAtText: string) => Promise<void>;
  onJumpToMessage: (messageId: string) => void;
  onResolvePending: (messageId: string) => Promise<void>;
}

function StatusIcon({ status }: { status: AvailabilityStatus }) {
  switch (status) {
    case 'available':
      return <Sparkles className="h-4 w-4 shrink-0" />;
    case 'busy':
      return <Briefcase className="h-4 w-4 shrink-0" />;
    case 'sleeping':
      return <Moon className="h-4 w-4 shrink-0" />;
    case 'reply_later':
      return <Clock className="h-4 w-4 shrink-0" />;
  }
}

export function StatusPanel({
  me,
  partner,
  pendingReplies,
  bengaliNumerals,
  onUpdateStatus,
  onJumpToMessage,
  onResolvePending,
}: StatusPanelProps) {
  const [backAtInput, setBackAtInput] = useState(me.backAtText || '');
  const [savingStatus, setSavingStatus] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const partnerMeta = getAvailabilityMeta(partner?.availability);

  const handleSelectStatus = async (status: AvailabilityStatus) => {
    setSavingStatus(true);
    try {
      const nextBackAt = status === 'available' ? '' : backAtInput.trim().slice(0, LIMITS.BACK_AT_MAX);
      if (status === 'available') {
        setBackAtInput('');
      }
      await onUpdateStatus(status, nextBackAt);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 1800);
    } finally {
      setSavingStatus(false);
    }
  };

  const handleSaveBackAt = async (customText?: string) => {
    const val = (customText ?? backAtInput).trim().slice(0, LIMITS.BACK_AT_MAX);
    setBackAtInput(val);
    setSavingStatus(true);
    try {
      const targetStatus: AvailabilityStatus =
        me.availability === 'available' && val ? 'busy' : me.availability;
      await onUpdateStatus(targetStatus, val);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 1800);
    } finally {
      setSavingStatus(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Partner Live Status Summary */}
      {partner && (
        <section className="rounded-2xl bg-[#FAF7F2] dark:bg-[#141615] border border-[#E5DEC9] dark:border-[#2F3431] p-4">
          <div className="flex items-center gap-3">
            <Avatar name={partner.displayName} photoURL={partner.photoURL} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#1C1E1C] dark:text-[#F3F1EB] truncate">
                {partner.displayName}
              </p>
              <div className={`mt-0.5 flex items-center gap-1.5 text-xs font-medium ${partnerMeta.textColor}`}>
                <StatusIcon status={partner.availability} />
                <span className="truncate">{partnerMeta.label}</span>
              </div>
              <p className="mt-0.5 text-[11px] text-[#5C5B55] dark:text-[#A3A198] truncate">
                {formatLastSeenBn(partner.lastSeen, bengaliNumerals)}
              </p>
            </div>
          </div>

          {partner.backAtText && (
            <div className="mt-3 pt-3 border-t border-[#E5DEC9] dark:border-[#2F3431] text-xs text-[#1C1E1C] dark:text-[#F3F1EB] flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 text-[#0F6E65] dark:text-[#2DD4BF] shrink-0" />
              <span>{partner.backAtText}</span>
            </div>
          )}
        </section>
      )}

      {/* My Availability Selector */}
      <section>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-sm font-semibold text-[#1C1E1C] dark:text-[#F3F1EB]">
            আমার বর্তমান অবস্থা
          </h3>
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs text-[#0F6E65] dark:text-[#2DD4BF]">
              <Check className="h-3.5 w-3.5" />
              আপডেট হয়েছে
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {AVAILABILITY_OPTIONS.map((opt) => {
            const active = me.availability === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                disabled={savingStatus}
                onClick={() => handleSelectStatus(opt.value)}
                className={`min-h-[46px] flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#0F6E65] bg-[#0F6E65]/10 text-[#0F6E65] dark:border-[#2DD4BF] dark:bg-[#2DD4BF]/12 dark:text-[#2DD4BF]'
                    : 'border-[#E5DEC9] dark:border-[#2F3431] bg-white dark:bg-[#262A27] text-[#1C1E1C] dark:text-[#F3F1EB] hover:bg-[#F2ECE1] dark:hover:bg-[#2F3431]'
                }`}
              >
                <StatusIcon status={opt.value} />
                <span className="truncate">{opt.label}</span>
              </button>
            );
          })}
        </div>

        {/* Optional "Back At" time */}
        <div className="mt-3.5">
          <label
            htmlFor="back-at-input"
            className="block text-xs text-[#5C5B55] dark:text-[#A3A198] mb-1.5"
          >
            কখন ফিরবেন তা জানাতে পারেন (ঐচ্ছিক)
          </label>
          <div className="flex gap-2">
            <input
              id="back-at-input"
              type="text"
              maxLength={LIMITS.BACK_AT_MAX}
              value={backAtInput}
              onChange={(e) => setBackAtInput(e.target.value)}
              placeholder="যেমন: রাত ৮টায় ফিরব"
              className="flex-1 min-h-[42px] rounded-xl border border-[#E5DEC9] dark:border-[#2F3431] bg-[#FAF7F2] dark:bg-[#141615] px-3 py-2 text-xs text-[#1C1E1C] dark:text-[#F3F1EB] placeholder:text-[#8E8C84] focus:outline-none focus:ring-2 focus:ring-[#0F6E65]/40"
            />
            <button
              type="button"
              disabled={savingStatus}
              onClick={() => handleSaveBackAt()}
              className="min-h-[42px] rounded-xl bg-[#0F6E65] hover:bg-[#0B5750] px-3.5 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              সেট করুন
            </button>
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {BACK_AT_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleSaveBackAt(preset)}
                className="rounded-lg border border-[#E5DEC9] dark:border-[#2F3431] bg-[#FAF7F2] dark:bg-[#262A27] px-2.5 py-1.5 text-[11px] text-[#5C5B55] dark:text-[#A3A198] hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB] hover:border-[#0F6E65]/40 transition-colors cursor-pointer"
              >
                {preset}
              </button>
            ))}
            {me.backAtText && (
              <button
                type="button"
                onClick={() => handleSaveBackAt('')}
                className="rounded-lg border border-[#E5DEC9] dark:border-[#2F3431] px-2.5 py-1.5 text-[11px] text-[#5C5B55] dark:text-[#A3A198] hover:text-red-700 dark:hover:text-red-400 transition-colors cursor-pointer"
              >
                সময় মুছুন
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Pending Replies List (Zero-guilt calm design) */}
      <section className="pt-4 border-t border-[#E5DEC9] dark:border-[#2F3431]">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-sm font-semibold text-[#1C1E1C] dark:text-[#F3F1EB] flex items-center gap-1.5">
            <BookmarkCheck className="h-4 w-4 text-[#0F6E65] dark:text-[#2DD4BF]" />
            <span>উত্তর বাকি আছে</span>
          </h3>
          <span className="text-xs text-[#5C5B55] dark:text-[#A3A198] tabular-nums">
            {toBengaliDigits(pendingReplies.length, bengaliNumerals)}টি
          </span>
        </div>

        {pendingReplies.length === 0 ? (
          <div className="rounded-2xl bg-[#FAF7F2] dark:bg-[#141615] border border-[#E5DEC9] dark:border-[#2F3431] p-4 text-center">
            <p className="text-xs text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
              কোনো উত্তর বাকি নেই — সময়মতো, কোনো চাপ ছাড়াই কথা বলুন।
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-[11px] text-[#5C5B55] dark:text-[#A3A198] mb-2">
              তাড়াহুড়ো নেই, সুবিধা মতো সময়ে এগুলোতে উত্তর দিতে পারেন:
            </p>
            {pendingReplies.map((msg) => {
              const preview =
                msg.type === 'image'
                  ? msg.text || 'ছবি পাঠিয়েছেন'
                  : msg.type === 'voice'
                  ? 'ভয়েস মেসেজ পাঠিয়েছেন'
                  : msg.text;
              return (
                <div
                  key={msg.id}
                  className="rounded-2xl bg-[#FAF7F2] dark:bg-[#141615] border border-[#E5DEC9] dark:border-[#2F3431] p-3"
                >
                  <button
                    type="button"
                    onClick={() => onJumpToMessage(msg.id)}
                    className="w-full text-left cursor-pointer group"
                  >
                    <div className="flex items-center justify-between text-[11px] text-[#5C5B55] dark:text-[#A3A198]">
                      <span className="inline-flex items-center gap-1">
                        <MessageSquareText className="h-3 w-3" />
                        দেখতে ট্যাপ করুন
                      </span>
                      <span>{formatTimeBn(msg.createdAt, bengaliNumerals)}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#1C1E1C] dark:text-[#F3F1EB] line-clamp-2 group-hover:text-[#0F6E65] dark:group-hover:text-[#2DD4BF] transition-colors">
                      {preview}
                    </p>
                  </button>

                  <div className="mt-2.5 flex justify-end">
                    <button
                      type="button"
                      onClick={() => onResolvePending(msg.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0F6E65]/10 hover:bg-[#0F6E65]/20 text-[#0F6E65] dark:bg-[#2DD4BF]/12 dark:text-[#2DD4BF] px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      উত্তর দেওয়া হয়েছে
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
