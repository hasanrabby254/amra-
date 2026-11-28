'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Phone,
  Video,
  Mic,
  MessageCircle,
  CheckCheck,
  Menu,
  X,
} from 'lucide-react';
import heroAmraImg from '@/src/assets/images/hero_amra_connection_1795890748530.jpg';
import { PWAInstallButton } from './PWAInstallButton';

interface LandingPageProps {
  onEnterAuth: (mode: 'login' | 'register') => void;
  isSignedIn?: boolean;
  onEnterApp?: () => void;
}

interface SampleChatThread {
  id: string;
  name: string;
  initials: string;
  accentBg: string;
  statusLabel: string;
  lastTime: string;
  unread: number;
  preview: string;
  messages: {
    id: string;
    mine: boolean;
    text: string;
    time: string;
    kind?: 'text' | 'voice' | 'call';
  }[];
}

const SAMPLE_CHATS: SampleChatThread[] = [
  {
    id: 'tania',
    name: 'তানিয়া আহমেদ',
    initials: 'তা',
    accentBg: 'bg-[#0F6E65]',
    statusLabel: 'এখন ফ্রি · অনলাইন',
    lastTime: '১০:২৪ মি.',
    unread: 2,
    preview: 'সন্ধ্যায় কি একটু ভিডিও কলে কথা বলা যাবে?',
    messages: [
      {
        id: 'm1',
        mine: false,
        text: 'কেমন আছো? অফিস থেকে ফিরেছো কি?',
        time: '১০:১৮ মি.',
      },
      {
        id: 'm2',
        mine: true,
        text: 'হ্যাঁ, একটু আগেই ফিরলাম। চা বানাচ্ছি।',
        time: '১০:২০ মি.',
      },
      {
        id: 'm3',
        mine: false,
        text: 'সন্ধ্যায় কি একটু ভিডিও কলে কথা বলা যাবে?',
        time: '১০:২৪ মি.',
      },
    ],
  },
  {
    id: 'rafi',
    name: 'রাফি হাসান',
    initials: 'রা',
    accentBg: 'bg-[#9A3412]',
    statusLabel: 'ব্যস্ত আছি · সন্ধ্যা ৭টায় ফিরব',
    lastTime: '৯:৪৫ মি.',
    unread: 0,
    preview: 'ভয়েস মেসেজ · ০:২৪',
    messages: [
      {
        id: 'r1',
        mine: true,
        text: 'নতুন ডিজাইনের ফাইলগুলো দেখেছো?',
        time: '৯:৩০ মি.',
      },
      {
        id: 'r2',
        mine: false,
        text: 'ভয়েস নোট পাঠিয়েছি, মিটিং শেষে বিস্তারিত জানাচ্ছি।',
        time: '৯:৪৫ মি.',
        kind: 'voice',
      },
    ],
  },
  {
    id: 'mim',
    name: 'মিম চৌধুরী',
    initials: 'মি',
    accentBg: 'bg-[#1E40AF]',
    statusLabel: 'এখন ফ্রি',
    lastTime: 'গতকাল',
    unread: 1,
    preview: 'অডিও কল · ১২ মিনিট',
    messages: [
      {
        id: 'mm1',
        mine: false,
        text: 'অডিও কল: ১২ মিনিট ২০ সেকেন্ড কথা হয়েছে',
        time: 'গতকাল',
        kind: 'call',
      },
      {
        id: 'mm2',
        mine: false,
        text: 'আগামীকালের ক্লাসের নোটটা শেয়ার করে দিও।',
        time: 'গতকাল',
      },
    ],
  },
  {
    id: 'sadman',
    name: 'সাদমান সাকিব',
    initials: 'সা',
    accentBg: 'bg-[#3F6212]',
    statusLabel: 'পরে উত্তর দিব',
    lastTime: 'শুক্র',
    unread: 0,
    preview: 'ঠিক আছে, রাতে কথা হবে।',
    messages: [
      {
        id: 's1',
        mine: true,
        text: 'রাতের দিকে ফ্রি হলে একটা কল দিও।',
        time: 'শুক্র',
      },
      {
        id: 's2',
        mine: false,
        text: 'ঠিক আছে, রাতে কথা হবে।',
        time: 'শুক্র',
      },
    ],
  },
  {
    id: 'abir',
    name: 'আবির করিম',
    initials: 'আ',
    accentBg: 'bg-[#6B21A8]',
    statusLabel: 'এখন ফ্রি',
    lastTime: 'বৃহঃ',
    unread: 0,
    preview: 'নতুন ছবির ফোল্ডারটা পেয়েছি, ধন্যবাদ।',
    messages: [
      {
        id: 'a1',
        mine: true,
        text: 'সবগুলো ছবি পাঠিয়ে দিয়েছি, চেক করে নিও।',
        time: 'বৃহঃ',
      },
      {
        id: 'a2',
        mine: false,
        text: 'নতুন ছবির ফোল্ডারটা পেয়েছি, ধন্যবাদ।',
        time: 'বৃহঃ',
      },
    ],
  },
];

const EDITORIAL_PRINCIPLES = [
  {
    index: '০১',
    title: 'আলাদা প্রাইভেট চ্যাট, একই হোম থেকে',
    body: 'সবাই তালিকা থেকে নিবন্ধিত যেকোনো পরিচিতজনকে খুঁজে ১-টু-১ কথোপকথন শুরু করুন। প্রতিটি চ্যাটে অপঠিত সংখ্যা, টাইপিং সংকেত ও সর্বশেষ বার্তার সময় আলাদাভাবে সংরক্ষিত থাকে।',
    meta: 'তাৎক্ষণিক অনুসন্ধান · আলাদা ইনবক্স · উত্তর বাকি তালিকা',
  },
  {
    index: '০২',
    title: 'সরাসরি অডিও ও ভিডিও কলিং',
    body: 'আলাদা অ্যাপ নামানোর প্রয়োজন ছাড়াই চ্যাট হেডার বা পরিচিতজন তালিকা থেকে সরাসরি কথা ও ভিডিও কল শুরু করুন। কলের সময় মাইক্রোফোন মিউট, ক্যামেরা পরিবর্তন ও স্পিকার নিয়ন্ত্রণ করা যায়।',
    meta: 'WebRTC পিয়ার সংযোগ · মোবাইল ও ডেস্কটপ উপযোগী',
  },
  {
    index: '০৩',
    title: 'কথাবার্তায় সময় ও অবস্থার স্বচ্ছতা',
    body: 'এখন ফ্রি, ব্যস্ত আছি, ঘুমাচ্ছি কিংবা পরে উত্তর দিব অবস্থা সেট করুন এবং প্রয়োজন হলে ফেরার সময় লিখে রাখুন। জরুরি মেসেজ আলাদা করে রাখতে পরে উত্তর তালিকায় পিন করা যায়।',
    meta: 'ভয়েস নোট · ছবি শেয়ার · মেসেজ সম্পাদনা',
  },
  {
    index: '০৪',
    title: 'উন্মুক্ত অ্যাকাউন্ট, ব্যক্তিগত ডেটাবেজ সুরক্ষা',
    body: 'নতুন কেউ অ্যাকাউন্ট খুলতে পারলেও প্রতিটি চ্যাট ও কল কেবল প্রেরক ও প্রাপকের মধ্যেই সীমাবদ্ধ থাকে। ডেটাবেজ পর্যায়ের Row-Level Security তৃতীয় পক্ষের প্রবেশাধিকার আটকে দেয়।',
    meta: 'Supabase Auth · প্রাইভেট চ্যাট নীতিমালা',
  },
];

export function LandingPage({
  onEnterAuth,
  isSignedIn = false,
  onEnterApp,
}: LandingPageProps) {
  const [selectedChatId, setSelectedChatId] = useState<string>(SAMPLE_CHATS[0].id);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handlePrimaryEntry = () => {
    if (isSignedIn && onEnterApp) {
      onEnterApp();
    } else {
      onEnterAuth('register');
    }
  };

  const handleLoginEntry = () => {
    if (isSignedIn && onEnterApp) {
      onEnterApp();
    } else {
      onEnterAuth('login');
    }
  };

  const activeSample =
    SAMPLE_CHATS.find((c) => c.id === selectedChatId) ?? SAMPLE_CHATS[0];

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  return (
    <div
      id="top"
      className="min-h-dvh bg-[#FAF7F2] dark:bg-[#141615] text-[#1C1E1C] dark:text-[#F3F1EB] flex flex-col"
    >
      {/* Top Bar Contract: Single Wordmark, 4 Nav Links, 1 Primary CTA */}
      <header className="sticky top-0 z-30 border-b border-[#E5DEC9] dark:border-[#2F3431] bg-[#FAF7F2]/95 dark:bg-[#141615]/95 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-6 sm:gap-8">
          <a
            href="#top"
            className="text-xl font-bold tracking-tight text-[#1C1E1C] dark:text-[#F3F1EB] whitespace-nowrap shrink-0"
          >
            আমরা
          </a>

          <nav
            aria-label="প্রধান নেভিগেশন"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5C5B55] dark:text-[#A3A198]"
          >
            <a
              href="#preview"
              className="hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              নমুনা প্রিভিউ
            </a>
            <a
              href="#features"
              className="hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              কার্যকারিতা
            </a>
            <a
              href="#privacy"
              className="hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              নিরাপত্তা
            </a>
            <Link
              href="/experience"
              className="hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              অ্যাপ পরিচিতি
            </Link>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label="মোবাইল মেনু খুলুন"
              className="md:hidden min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[#E5DEC9] dark:border-[#2F3431] bg-white dark:bg-[#1D201E] px-3 py-2 text-xs font-medium text-[#1C1E1C] dark:text-[#F3F1EB] whitespace-nowrap shrink-0"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
              <span>মেনু</span>
            </button>

            <button
              type="button"
              onClick={handleLoginEntry}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F6E65] hover:bg-[#0B5750] active:bg-[#094741] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              {isSignedIn ? 'মেসেঞ্জারে ফিরুন' : 'প্রবেশ করুন'}
            </button>
          </div>
        </div>

        {/* Accessible Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="মোবাইল নেভিগেশন"
            className="md:hidden border-t border-[#E5DEC9] dark:border-[#2F3431] bg-white dark:bg-[#1D201E] px-4 py-3 flex flex-col gap-1"
          >
            <a
              href="#preview"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[44px] flex items-center px-3 rounded-xl text-sm font-medium text-[#1C1E1C] dark:text-[#F3F1EB] hover:bg-[#FAF7F2] dark:hover:bg-[#262A27]"
            >
              নমুনা প্রিভিউ
            </a>
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[44px] flex items-center px-3 rounded-xl text-sm font-medium text-[#1C1E1C] dark:text-[#F3F1EB] hover:bg-[#FAF7F2] dark:hover:bg-[#262A27]"
            >
              কার্যকারিতা
            </a>
            <a
              href="#privacy"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[44px] flex items-center px-3 rounded-xl text-sm font-medium text-[#1C1E1C] dark:text-[#F3F1EB] hover:bg-[#FAF7F2] dark:hover:bg-[#262A27]"
            >
              নিরাপত্তা
            </a>
            <Link
              href="/experience"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[44px] flex items-center px-3 rounded-xl text-sm font-medium text-[#0F6E65] dark:text-[#2DD4BF] hover:bg-[#FAF7F2] dark:hover:bg-[#262A27]"
            >
              অ্যাপ পরিচিতি
            </Link>
          </nav>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-10 sm:pt-16 pb-14 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between gap-8">
              <div className="space-y-5">
                <p className="text-xs font-medium text-[#5C5B55] dark:text-[#A3A198]">
                  ব্যক্তিগত মেসেঞ্জার · অডিও ও ভিডিও কল · বাংলা প্রথম
                </p>

                <h1
                  className="font-bold tracking-tight text-[#1C1E1C] dark:text-[#F3F1EB] leading-[1.16] [text-wrap:balance]"
                  style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.6rem)' }}
                >
                  কথা হোক শান্তিতে, ঠিক কাছের মানুষের মতো
                </h1>

                <p className="text-base sm:text-lg text-[#5C5B55] dark:text-[#A3A198] leading-relaxed max-w-xl">
                  বন্ধু, পরিবার বা সহকর্মীদের সাথে আলাদা প্রাইভেট চ্যাটে যুক্ত থাকুন। টেক্সট, ভয়েস মেসেজ, ছবি এবং সরাসরি অডিও ও ভিডিও কল, সবকিছুই এক জায়গায়, কোনো বিজ্ঞাপন ছাড়াই।
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={handlePrimaryEntry}
                    className="min-h-[48px] inline-flex items-center justify-center rounded-xl bg-[#0F6E65] hover:bg-[#0B5750] active:bg-[#094741] text-white px-6 py-3 text-sm sm:text-base font-medium transition-colors whitespace-nowrap shrink-0"
                  >
                    {isSignedIn ? 'মেসেঞ্জার হোমে যান' : 'নতুন অ্যাকাউন্ট খুলুন'}
                  </button>

                  {!isSignedIn && (
                    <button
                      type="button"
                      onClick={() => onEnterAuth('login')}
                      className="min-h-[48px] inline-flex items-center justify-center rounded-xl border border-[#E5DEC9] dark:border-[#2F3431] bg-white dark:bg-[#1D201E] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] text-[#1C1E1C] dark:text-[#F3F1EB] px-5 py-3 text-sm sm:text-base font-medium transition-colors whitespace-nowrap shrink-0"
                    >
                      লগইন করুন
                    </button>
                  )}
                </div>
              </div>

              <div className="pt-5 border-t border-[#E5DEC9] dark:border-[#2F3431] flex flex-wrap items-center justify-between gap-3 text-xs text-[#5C5B55] dark:text-[#A3A198]">
                <span>অ্যান্ড্রয়েড, আইফোন ও ডেস্কটপ ব্রাউজারে সরাসরি ব্যবহারযোগ্য</span>
                <Link
                  href="/experience"
                  className="font-medium text-[#0F6E65] dark:text-[#2DD4BF] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  অ্যাপ পরিচিতি দেখুন →
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="relative w-full aspect-[16/10] lg:aspect-auto lg:min-h-[380px] rounded-2xl overflow-hidden border border-[#E5DEC9] dark:border-[#2F3431] bg-[#F2ECE1] dark:bg-[#1D201E]">
                <Image
                  src={heroAmraImg}
                  alt="শান্ত পরিবেশে চা ও আড্ডায় দুই বন্ধুর আন্তরিক কথোপকথন"
                  fill
                  priority
                  fetchPriority="high"
                  referrerPolicy="no-referrer"
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Sample Multi-Chat Messenger Preview (Explicitly Labeled Sample per R-38) */}
        <section
          id="preview"
          className="border-y border-[#E5DEC9] dark:border-[#2F3431] bg-white dark:bg-[#1D201E] py-14 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xs font-medium text-[#0F6E65] dark:text-[#2DD4BF]">
                  ইন্টারফেস নমুনা (উদাহরণ কথোপকথন)
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance]">
                  একটি চ্যাট নয়, সব কথোপকথন সাজানো একই হোমে
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onEnterAuth('register')}
                className="self-start md:self-auto min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#0F6E65] hover:bg-[#0B5750] text-white px-5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                নিজের অ্যাকাউন্টে যান
              </button>
            </div>

            <div className="rounded-2xl border border-[#E5DEC9] dark:border-[#2F3431] bg-[#FAF7F2] dark:bg-[#141615] overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[450px]">
                {/* Left Multi-Chat List */}
                <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#E5DEC9] dark:border-[#2F3431] bg-white dark:bg-[#1D201E] p-4 flex flex-col">
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#E5DEC9] dark:border-[#2F3431]">
                    <div className="flex items-center gap-2">
                      <MessageCircle className="h-4 w-4 text-[#0F6E65] dark:text-[#2DD4BF]" aria-hidden="true" />
                      <span className="text-sm font-semibold">নমুনা চ্যাট (৫)</span>
                    </div>
                    <span className="text-xs text-[#5C5B55] dark:text-[#A3A198]">
                      যেকোনো নামে ক্লিক করুন
                    </span>
                  </div>

                  <div className="space-y-1.5 flex-1">
                    {SAMPLE_CHATS.map((chat) => {
                      const active = chat.id === activeSample.id;
                      return (
                        <button
                          key={chat.id}
                          type="button"
                          onClick={() => setSelectedChatId(chat.id)}
                          aria-pressed={active}
                          className={`w-full min-h-[56px] flex items-center gap-3 rounded-xl p-2.5 text-left transition-colors ${
                            active
                              ? 'bg-[#0F6E65]/10 dark:bg-[#2DD4BF]/12'
                              : 'hover:bg-[#FAF7F2] dark:hover:bg-[#262A27]'
                          }`}
                        >
                          <div
                            className={`h-11 w-11 rounded-full ${chat.accentBg} text-white font-semibold text-sm flex items-center justify-center shrink-0`}
                          >
                            {chat.initials}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-sm font-semibold truncate">{chat.name}</p>
                              <span className="text-[11px] text-[#5C5B55] dark:text-[#A3A198] whitespace-nowrap shrink-0 tabular-nums">
                                {chat.lastTime}
                              </span>
                            </div>
                            <div className="mt-0.5 flex items-center justify-between gap-2">
                              <p className="text-xs text-[#5C5B55] dark:text-[#A3A198] truncate">
                                {chat.preview}
                              </p>
                              {chat.unread > 0 && (
                                <span className="min-w-[19px] h-[19px] rounded-full bg-[#0F6E65] text-white text-[10px] font-semibold flex items-center justify-center px-1.5 tabular-nums shrink-0">
                                  {chat.unread}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Right Active Sample Thread */}
                <div className="lg:col-span-7 flex flex-col justify-between bg-[#FAF7F2] dark:bg-[#141615]">
                  <div className="px-5 py-3.5 bg-white dark:bg-[#1D201E] border-b border-[#E5DEC9] dark:border-[#2F3431] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`h-10 w-10 rounded-full ${activeSample.accentBg} text-white font-semibold text-sm flex items-center justify-center shrink-0`}
                      >
                        {activeSample.initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{activeSample.name}</p>
                        <p className="text-xs text-[#0F6E65] dark:text-[#2DD4BF] truncate">
                          {activeSample.statusLabel}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEnterAuth('login')}
                        aria-label="অডিও কল করতে প্রবেশ করুন"
                        title="অডিও কল করতে প্রবেশ করুন"
                        className="h-11 w-11 rounded-full flex items-center justify-center text-[#0F6E65] dark:text-[#2DD4BF] hover:bg-[#0F6E65]/10"
                      >
                        <Phone className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEnterAuth('login')}
                        aria-label="ভিডিও কল করতে প্রবেশ করুন"
                        title="ভিডিও কল করতে প্রবেশ করুন"
                        className="h-11 w-11 rounded-full flex items-center justify-center text-[#0F6E65] dark:text-[#2DD4BF] hover:bg-[#0F6E65]/10"
                      >
                        <Video className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 p-5 space-y-3 overflow-y-auto">
                    {activeSample.messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${msg.mine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                            msg.mine
                              ? 'bg-[#0F6E65] text-white'
                              : 'bg-white dark:bg-[#1D201E] border border-[#E5DEC9] dark:border-[#2F3431] text-[#1C1E1C] dark:text-[#F3F1EB]'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            {msg.kind === 'voice' && <Mic className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                            {msg.kind === 'call' && <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                            <span>{msg.text}</span>
                          </div>
                          <div
                            className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                              msg.mine
                                ? 'text-white/80'
                                : 'text-[#5C5B55] dark:text-[#A3A198]'
                            }`}
                          >
                            <span>{msg.time}</span>
                            {msg.mine && <CheckCheck className="h-3 w-3" aria-hidden="true" />}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="px-5 py-3.5 bg-white dark:bg-[#1D201E] border-t border-[#E5DEC9] dark:border-[#2F3431] flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[#5C5B55] dark:text-[#A3A198]">
                      রিয়েল-টাইমে চ্যাট ও কল করতে লগইন বা নতুন অ্যাকাউন্ট খুলুন
                    </span>
                    <button
                      type="button"
                      onClick={() => onEnterAuth('register')}
                      className="min-h-[44px] rounded-xl bg-[#0F6E65] hover:bg-[#0B5750] text-white px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0"
                    >
                      অ্যাকাউন্ট খুলুন
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Editorial Ledger Architecture (Asymmetric Split + Ruled Rows, Zero Bento Slop) */}
        <section id="features" className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
              <p className="text-xs font-medium text-[#0F6E65] dark:text-[#2DD4BF]">
                কেন আমরা আলাদা
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance]">
                দৈনন্দিন যোগাযোগের চারটি বাস্তব ভিত্তি
              </h2>
              <p className="text-sm sm:text-base text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
                অপ্রয়োজনীয় ফিড বা মনোযোগ কেড়ে নেওয়া বিজ্ঞপ্তি বাদ দিয়ে শুধু কথা, ভয়েস ও কলের প্রয়োজনীয় বিষয়গুলো সাজানো হয়েছে।
              </p>
            </div>

            <div className="lg:col-span-7 divide-y divide-[#E5DEC9] dark:divide-[#2F3431] border-y border-[#E5DEC9] dark:border-[#2F3431]">
              {EDITORIAL_PRINCIPLES.map((item) => (
                <article key={item.index} className="py-7 sm:py-8 space-y-2.5">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-semibold text-[#0F6E65] dark:text-[#2DD4BF] tabular-nums">
                      {item.index}.
                    </span>
                    <h3 className="text-lg sm:text-xl font-bold tracking-tight">
                      {item.title}
                    </h3>
                  </div>
                  <p className="text-sm sm:text-base text-[#5C5B55] dark:text-[#A3A198] leading-relaxed pl-7">
                    {item.body}
                  </p>
                  <p className="text-xs text-[#5C5B55] dark:text-[#A3A198] pl-7 pt-1">
                    {item.meta}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* High-Contrast Privacy & Second Landing Page Bridge */}
        <section id="privacy" className="mx-auto max-w-6xl px-4 sm:px-6 pb-16 sm:pb-24">
          <div className="rounded-3xl bg-[#0F6E65] text-white p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-3">
              <p className="text-xs font-medium text-white/80">
                প্রাইভেসি ও ব্যবহার পদ্ধতি
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance]">
                অ্যাকাউন্ট সবার জন্য খোলা, তবে প্রতিটি চ্যাট একান্ত ব্যক্তিগত
              </h2>
              <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-2xl">
                আপনার পরিচিতজনেরা নিজ নিজ ইমেইল দিয়ে অ্যাকাউন্ট খুললেই তালিকায় যুক্ত হবেন। প্রতিটি ১-টু-১ চ্যাট ও কল কেবল ওই দুইজন অংশগ্রহণকারীর জন্যই উন্মুক্ত থাকে।
              </p>
            </div>

            <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-end gap-3.5">
              <button
                type="button"
                onClick={handlePrimaryEntry}
                className="min-h-[48px] rounded-xl bg-white text-[#0F6E65] hover:bg-[#FAF7F2] px-6 py-3 text-sm font-semibold transition-colors whitespace-nowrap"
              >
                {isSignedIn ? 'মেসেঞ্জার হোমে যান' : 'ফ্রি অ্যাকাউন্ট খুলুন'}
              </button>
              <Link
                href="/experience"
                className="min-h-[44px] inline-flex items-center justify-center text-sm font-medium text-white hover:underline underline-offset-4 whitespace-nowrap px-2"
              >
                বিস্তারিত অ্যাপ পরিচিতি ও কলিং গাইড →
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Two-Zone Footer */}
      <footer className="border-t border-[#E5DEC9] dark:border-[#2F3431] bg-white dark:bg-[#1D201E]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="text-base font-bold text-[#1C1E1C] dark:text-[#F3F1EB]">আমরা</p>
            <p className="text-xs text-[#5C5B55] dark:text-[#A3A198]">
              বাংলা মেসেজ, ভয়েস নোট ও অডিও-ভিডিও কলের ব্যক্তিগত মাধ্যম
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#5C5B55] dark:text-[#A3A198]">
            <Link
              href="/experience"
              className="min-h-[40px] inline-flex items-center hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              অ্যাপ পরিচিতি
            </Link>
            <button
              type="button"
              onClick={() => onEnterAuth('login')}
              className="min-h-[40px] inline-flex items-center hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              লগইন করুন
            </button>
            <button
              type="button"
              onClick={() => onEnterAuth('register')}
              className="min-h-[40px] inline-flex items-center hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              নতুন অ্যাকাউন্ট
            </button>
            <PWAInstallButton compact />
          </div>
        </div>
      </footer>
    </div>
  );
}
