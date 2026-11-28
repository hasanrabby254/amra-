'use client';

import React, { useRef, useState } from 'react';
import {
  X,
  Camera,
  Moon,
  Sun,
  Volume2,
  Bell,
  Hash,
  Trash2,
  LogOut,
  Check,
  AlertTriangle,
  HelpCircle,
} from 'lucide-react';
import { compressImageFile, uploadMediaBlob } from '@/lib/media-utils';
import { LIMITS, type AppPreferences, type UserProfile } from '@/lib/types';
import { Avatar } from './Avatar';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  open: boolean;
  me: UserProfile;
  userEmail: string | null;
  hasActiveConversation: boolean;
  preferences: AppPreferences;
  onClose: () => void;
  onUpdateProfile: (displayName: string, photoURL: string) => Promise<void>;
  onUpdatePreferences: (next: Partial<AppPreferences>) => void;
  onRequestBrowserNotifications: () => Promise<boolean>;
  onClearChat: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function SettingsModal({
  open,
  me,
  userEmail,
  hasActiveConversation,
  preferences,
  onClose,
  onUpdateProfile,
  onUpdatePreferences,
  onRequestBrowserNotifications,
  onClearChat,
  onSignOut,
}: SettingsModalProps) {
  const [tab, setTab] = useState<'general' | 'guide'>('general');
  const [displayName, setDisplayName] = useState(me.displayName);
  const [photoURL, setPhotoURL] = useState(me.photoURL);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    setUploadingPhoto(true);
    try {
      const compressed = await compressImageFile(file, 512, 0.85);
      const url = await uploadMediaBlob(
        `avatars/${me.uid}/${Date.now()}.jpg`,
        compressed,
        'image/jpeg'
      );
      setPhotoURL(url);
      await onUpdateProfile(displayName.trim() || me.displayName, url);
      setSavedMsg('প্রোফাইল ছবি আপডেট হয়েছে');
      setTimeout(() => setSavedMsg(null), 2500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ছবি আপলোড করা যায়নি।');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = displayName.trim().slice(0, LIMITS.DISPLAY_NAME_MAX);
    if (!clean) {
      setErrorMsg('নাম খালি রাখা যাবে না।');
      return;
    }
    setErrorMsg(null);
    setSavingProfile(true);
    try {
      await onUpdateProfile(clean, photoURL);
      setSavedMsg('প্রোফাইল সংরক্ষণ করা হয়েছে');
      setTimeout(() => setSavedMsg(null), 2500);
    } catch {
      setErrorMsg('প্রোফাইল সংরক্ষণ করা যায়নি।');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleToggleBrowserNotifications = async () => {
    if (!preferences.browserNotificationsEnabled) {
      const granted = await onRequestBrowserNotifications();
      onUpdatePreferences({ browserNotificationsEnabled: granted });
      if (!granted) {
        setErrorMsg('ব্রাউজার নোটিফিকেশনের অনুমতি দেওয়া হয়নি।');
      }
    } else {
      onUpdatePreferences({ browserNotificationsEnabled: false });
    }
  };

  const handleConfirmClearChat = async () => {
    setClearing(true);
    try {
      await onClearChat();
      setConfirmClear(false);
      setSavedMsg('সব মেসেজ মুছে ফেলা হয়েছে');
      setTimeout(() => setSavedMsg(null), 2500);
    } catch {
      setErrorMsg('চ্যাট মুছতে সমস্যা হয়েছে।');
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm sm:p-4">
      <div className="w-full max-w-lg max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#1D201E] border border-[#E5DEC9] dark:border-[#2F3431] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5DEC9] dark:border-[#2F3431]">
          <h2 className="text-base font-semibold text-[#1C1E1C] dark:text-[#F3F1EB]">
            সেটিংস ও প্রোফাইল
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#5C5B55] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Sub-navigation */}
        <div className="px-5 pt-3">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F2ECE1] dark:bg-[#262A27] p-1">
            <button
              type="button"
              onClick={() => setTab('general')}
              className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                tab === 'general'
                  ? 'bg-white dark:bg-[#1D201E] text-[#1C1E1C] dark:text-[#F3F1EB] shadow-sm'
                  : 'text-[#5C5B55] dark:text-[#A3A198]'
              }`}
            >
              প্রোফাইল ও পছন্দ
            </button>
            <button
              type="button"
              onClick={() => setTab('guide')}
              className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                tab === 'guide'
                  ? 'bg-white dark:bg-[#1D201E] text-[#1C1E1C] dark:text-[#F3F1EB] shadow-sm'
                  : 'text-[#5C5B55] dark:text-[#A3A198]'
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>সেটআপ ও TURN গাইড</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto amra-scroll p-5 space-y-6">
          {savedMsg && (
            <div className="flex items-center gap-2 rounded-xl bg-[#0F6E65]/10 border border-[#0F6E65]/25 px-3.5 py-2.5 text-xs font-medium text-[#0F6E65] dark:text-[#2DD4BF]">
              <Check className="h-4 w-4" />
              <span>{savedMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-center gap-2 rounded-xl bg-red-500/10 border border-red-500/25 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {tab === 'general' ? (
            <>
              {/* Profile Section */}
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <Avatar name={displayName || me.displayName} photoURL={photoURL} size="xl" />
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingPhoto}
                      onClick={() => fileRef.current?.click()}
                      aria-label="ছবি পরিবর্তন করুন"
                      className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-[#0F6E65] text-white border-2 border-white dark:border-[#1D201E] hover:bg-[#0B5750] cursor-pointer"
                    >
                      <Camera className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#1C1E1C] dark:text-[#F3F1EB] truncate">
                      {me.displayName}
                    </p>
                    {userEmail && (
                      <p className="text-xs text-[#5C5B55] dark:text-[#A3A198] truncate">
                        {userEmail}
                      </p>
                    )}
                    <p className="mt-1 text-[11px] text-[#5C5B55] dark:text-[#A3A198]">
                      {uploadingPhoto ? 'ছবি আপলোড হচ্ছে...' : 'ছবি বদলাতে ক্যামেরা আইকনে চাপুন'}
                    </p>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="settings-name"
                    className="block text-xs font-medium text-[#5C5B55] dark:text-[#A3A198] mb-1.5"
                  >
                    আপনার প্রদর্শিত নাম
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="settings-name"
                      type="text"
                      maxLength={LIMITS.DISPLAY_NAME_MAX}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="flex-1 min-h-[44px] rounded-xl border border-[#E5DEC9] dark:border-[#2F3431] bg-[#FAF7F2] dark:bg-[#141615] px-3.5 text-sm text-[#1C1E1C] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#0F6E65]/40"
                    />
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="min-h-[44px] rounded-xl bg-[#0F6E65] hover:bg-[#0B5750] px-4 text-xs font-medium text-white transition-colors cursor-pointer"
                    >
                      {savingProfile ? 'সংরক্ষণ...' : 'সংরক্ষণ'}
                    </button>
                  </div>
                </div>
              </form>

              {/* Toggles */}
              <div className="space-y-2 pt-4 border-t border-[#E5DEC9] dark:border-[#2F3431]">
                <h3 className="text-xs font-semibold text-[#5C5B55] dark:text-[#A3A198] mb-2">
                  পছন্দ ও নোটিফিকেশন
                </h3>

                <button
                  type="button"
                  onClick={() =>
                    onUpdatePreferences({
                      theme: preferences.theme === 'dark' ? 'light' : 'dark',
                    })
                  }
                  className="w-full min-h-[48px] flex items-center justify-between rounded-2xl bg-[#FAF7F2] dark:bg-[#141615] border border-[#E5DEC9] dark:border-[#2F3431] px-4 py-2.5 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 text-sm text-[#1C1E1C] dark:text-[#F3F1EB]">
                    {preferences.theme === 'dark' ? (
                      <Moon className="h-4 w-4 text-[#2DD4BF]" />
                    ) : (
                      <Sun className="h-4 w-4 text-[#0F6E65]" />
                    )}
                    <span>{preferences.theme === 'dark' ? 'ডার্ক মোড চালু' : 'লাইট মোড চালু'}</span>
                  </span>
                  <span className="text-xs font-medium text-[#0F6E65] dark:text-[#2DD4BF]">
                    পরিবর্তন করুন
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onUpdatePreferences({ soundEnabled: !preferences.soundEnabled })
                  }
                  className="w-full min-h-[48px] flex items-center justify-between rounded-2xl bg-[#FAF7F2] dark:bg-[#141615] border border-[#E5DEC9] dark:border-[#2F3431] px-4 py-2.5 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 text-sm text-[#1C1E1C] dark:text-[#F3F1EB]">
                    <Volume2 className="h-4 w-4 text-[#0F6E65] dark:text-[#2DD4BF]" />
                    <span>অ্যাপের ভেতরের শব্দ</span>
                  </span>
                  <span className="text-xs font-medium text-[#5C5B55] dark:text-[#A3A198]">
                    {preferences.soundEnabled ? 'চালু' : 'বন্ধ'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleBrowserNotifications}
                  className="w-full min-h-[48px] flex items-center justify-between rounded-2xl bg-[#FAF7F2] dark:bg-[#141615] border border-[#E5DEC9] dark:border-[#2F3431] px-4 py-2.5 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 text-sm text-[#1C1E1C] dark:text-[#F3F1EB]">
                    <Bell className="h-4 w-4 text-[#0F6E65] dark:text-[#2DD4BF]" />
                    <span>ব্রাউজার নোটিফিকেশন</span>
                  </span>
                  <span className="text-xs font-medium text-[#5C5B55] dark:text-[#A3A198]">
                    {preferences.browserNotificationsEnabled ? 'চালু' : 'বন্ধ'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onUpdatePreferences({
                      bengaliNumerals: !preferences.bengaliNumerals,
                    })
                  }
                  className="w-full min-h-[48px] flex items-center justify-between rounded-2xl bg-[#FAF7F2] dark:bg-[#141615] border border-[#E5DEC9] dark:border-[#2F3431] px-4 py-2.5 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 text-sm text-[#1C1E1C] dark:text-[#F3F1EB]">
                    <Hash className="h-4 w-4 text-[#0F6E65] dark:text-[#2DD4BF]" />
                    <span>সময় ও সংখ্যা বাংলায় (১২:৩০)</span>
                  </span>
                  <span className="text-xs font-medium text-[#5C5B55] dark:text-[#A3A198]">
                    {preferences.bengaliNumerals ? 'বাংলা' : 'ইংরেজি'}
                  </span>
                </button>
              </div>

              {/* PWA Install */}
              <div className="pt-2">
                <PWAInstallButton />
              </div>

              {/* Clear Chat & Sign Out */}
              <div className="space-y-2.5 pt-4 border-t border-[#E5DEC9] dark:border-[#2F3431]">
                {hasActiveConversation && (!confirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl border border-red-500/25 text-red-700 dark:text-red-400 hover:bg-red-500/10 text-sm font-medium transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>এই চ্যাটটি মুছুন</span>
                  </button>
                ) : (
                  <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 space-y-3">
                    <p className="text-xs text-red-800 dark:text-red-200 leading-relaxed">
                      আপনি কি নিশ্চিত? এতে এই কথোপকথনের সব মেসেজ স্থায়ীভাবে মুছে যাবে।
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="flex-1 min-h-[40px] rounded-xl bg-white dark:bg-[#1D201E] border border-[#E5DEC9] dark:border-[#2F3431] text-xs font-medium cursor-pointer"
                      >
                        থাক, বাতিল করুন
                      </button>
                      <button
                        type="button"
                        disabled={clearing}
                        onClick={handleConfirmClearChat}
                        className="flex-1 min-h-[40px] rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-medium cursor-pointer"
                      >
                        {clearing ? 'মুছে ফেলা হচ্ছে...' : 'হ্যাঁ, সব মুছুন'}
                      </button>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={onSignOut}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-[#F2ECE1] dark:bg-[#262A27] text-[#1C1E1C] dark:text-[#F3F1EB] hover:bg-[#E5DEC9] dark:hover:bg-[#2F3431] text-sm font-medium transition-colors cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>সাইন আউট করুন</span>
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-4 text-xs text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
              <div className="rounded-2xl bg-[#FAF7F2] dark:bg-[#141615] border border-[#E5DEC9] dark:border-[#2F3431] p-4 space-y-2">
                <h4 className="text-sm font-semibold text-[#1C1E1C] dark:text-[#F3F1EB]">
                  ১. Supabase ডাটাবেজ ও স্টোরেজ সেটআপ
                </h4>
                <p>
                  অ্যাপটি আপনার Supabase প্রজেক্টের সাথে যুক্ত রয়েছে। সব ফিচার ঠিকমতো কাজ করার জন্য নিচের দুটি বিষয় নিশ্চিত করুন:
                </p>
                <ul className="list-disc list-inside space-y-1">
                  <li><strong>SQL ও Realtime:</strong> Supabase Dashboard → SQL Editor-এ <code className="font-mono">supabase/schema.sql</code> কোডটি একবার Run করুন (এতেই টেবিল, RLS, এবং <code className="font-mono">amra-media</code> Storage তৈরি হবে)।</li>
                  <li><strong>Email Auth:</strong> ইমেইল ভেরিফিকেশন ছাড়াই সহজে প্রবেশের জন্য Authentication → Providers → Email-এ গিয়ে <em>Confirm email</em> বন্ধ রাখতে পারেন।</li>
                </ul>
              </div>

              <div className="rounded-2xl bg-[#FAF7F2] dark:bg-[#141615] border border-[#E5DEC9] dark:border-[#2F3431] p-4 space-y-2">
                <h4 className="text-sm font-semibold text-[#1C1E1C] dark:text-[#F3F1EB]">
                  ২. TURN সার্ভার কনফিগারেশন (ঐচ্ছিক)
                </h4>
                <p>
                  সাধারণত Google Public STUN সার্ভারেই অডিও ও ভিডিও কল চলে। তবে কোনো কঠিন ফায়ারওয়াল বা মোবাইল নেটওয়ার্কে কল আটকে গেলে <code className="font-mono">.env</code> ফাইলে TURN তথ্য দিন:
                </p>
                <pre className="rounded-xl bg-[#1C1E1C] text-[#F3F1EB] p-3 text-[11px] font-mono overflow-x-auto">
{`NEXT_PUBLIC_TURN_URL="turn:host:3478"
NEXT_PUBLIC_TURN_USERNAME="username"
NEXT_PUBLIC_TURN_CREDENTIAL="password"`}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
