'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Phone,
  Video,
  Mic,
  ArrowRight,
  MessageCircle,
  ShieldCheck,
  Clock,
  CheckCheck,
  Users,
} from 'lucide-react';
import heroAmraImg from '@/src/assets/images/hero_amra_connection_1795890748530.jpg';
import { PWAInstallButton } from './PWAInstallButton';

interface LandingPageProps {
  onEnterAuth: (mode: 'login' | 'register') => void;
}

interface DemoChatThread {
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

const DEMO_CHATS: DemoChatThread[] = [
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
        text: 'দারুণ! সন্ধ্যায় কি একটু ভিডিও কলে কথা বলা যাবে?',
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
        text: 'ভয়েস নোট পাঠিয়েছি — মিটিং শেষে বিস্তারিত জানাচ্ছি।',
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
        text: 'অডিও কল — ১২ মিনিট ২০ সেকেন্ড কথা হয়েছে',
        time: 'গতকাল',
        kind: 'call',
      },
      {
        id: 'mm2',
        mine: false,
        text: 'আগামীকালের ক্লাসের নোটটা শেয়ার করে দিও প্লিজ।',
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
    preview: 'ঠিক আছে, রাতে কথা হবে ইনশাআল্লাহ।',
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
        text: 'ঠিক আছে, রাতে কথা হবে ইনশাআল্লাহ।',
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
    preview: 'নতুন ছবির ফোল্ডারটা পেয়েছি, ধন্যবাদ!',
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
        text: 'নতুন ছবির ফোল্ডারটা পেয়েছি, ধন্যবাদ!',
        time: 'বৃহঃ',
      },
    ],
  },
];

export function LandingPage({ onEnterAuth }: LandingPageProps) {
  const [selectedChatId, setSelectedChatId] = useState<string>(DEMO_CHATS[0].id);

  const activeDemo =
    DEMO_CHATS.find((c) => c.id === selectedChatId) ?? DEMO_CHATS[0];

  return (
    <div
      id="top"
      className="min-h-dvh bg-[#FAF7F2] dark:bg-[#141615] text-[#1C1E1C] dark:text-[#F3F1EB] flex flex-col"
    >
      {/* Top Bar Contract: Zone 1 Brand — Zone 2 4 Nav Links — Zone 3 Primary CTA */}
      <header className="sticky top-0 z-30 border-b border-[#E5DEC9] dark:border-[#2F3431] bg-[#FAF7F2]/95 dark:bg-[#141615]/95 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-xl font-bold tracking-tight text-[#1C1E1C] dark:text-[#F3F1EB] whitespace-nowrap shrink-0"
          >
            আমরা
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5C5B55] dark:text-[#A3A198]">
            <a
              href="#preview"
              className="hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              চ্যাট প্রিভিউ
            </a>
            <a
              href="#features"
              className="hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              সুবিধাসমূহ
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

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onEnterAuth('login')}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0F6E65] hover:bg-[#0B5750] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F6E65]"
            >
              প্রবেশ করুন
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-10 sm:pt-16 pb-12 sm:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between gap-8">
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#5C5B55] dark:text-[#A3A198]">
                  <span>ব্যক্তিগত মেসেঞ্জার</span>
                  <span aria-hidden="true">·</span>
                  <span>অডিও ও ভিডিও কল</span>
                  <span aria-hidden="true">·</span>
                  <span>বাংলা ইন্টারফেস</span>
                </div>

                <h1
                  className="font-bold tracking-tight text-[#1C1E1C] dark:text-[#F3F1EB] leading-[1.16] [text-wrap:balance]"
                  style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.6rem)' }}
                >
                  কথা হোক শান্তিতে, ঠিক কাছের মানুষের মতো
                </h1>

                <p className="text-base sm:text-lg text-[#5C5B55] dark:text-[#A3A198] leading-relaxed max-w-xl">
                  বন্ধু, পরিবার বা সহকর্মীদের সাথে আলাদা প্রাইভেট চ্যাটে যুক্ত থাকুন। টেক্সট, ভয়েস মেসেজ, ছবি এবং স্পষ্ট অডিও ও ভিডিও কল—সবকিছুই এক জায়গায়, কোনো বিজ্ঞাপন বা অপ্রয়োজনীয় কোলাহল ছাড়াই।
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onEnterAuth('register')}
                    className="min-h-[48px] inline-flex items-center gap-2 rounded-xl bg-[#0F6E65] hover:bg-[#0B5750] text-white px-6 py-3 text-sm sm:text-base font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F6E65]"
                  >
                    <span>নতুন অ্যাকাউন্ট খুলুন</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onEnterAuth('login')}
                    className="min-h-[48px] inline-flex items-center gap-2 rounded-xl border border-[#E5DEC9] dark:border-[#2F3431] bg-white dark:bg-[#1D201E] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] text-[#1C1E1C] dark:text-[#F3F1EB] px-5 py-3 text-sm sm:text-base font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>লগইন করুন</span>
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E5DEC9] dark:border-[#2F3431] flex flex-wrap items-center justify-between gap-3 text-xs text-[#5C5B55] dark:text-[#A3A198]">
                <span>অ্যান্ড্রয়েড, আইফোন ও ডেস্কটপে সরাসরি ব্যবহারযোগ্য</span>
                <Link
                  href="/experience"
                  className="font-medium text-[#0F6E65] dark:text-[#2DD4BF] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  বিস্তারিত অ্যাপ পরিচিতি দেখুন →
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="relative w-full min-h-[260px] sm:min-h-[360px] lg:h-full rounded-3xl overflow-hidden border border-[#E5DEC9] dark:border-[#2F3431] bg-[#F2ECE1] dark:bg-[#1D201E]">
                <Image
                  src={heroAmraImg}
                  alt="শান্ত পরিবেশে চা ও আড্ডায় দুই বন্ধুর আন্তরিক কথোপকথন"
                  fill
                  priority
                  referrerPolicy="no-referrer"
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
            </div>
          </div>

          {/* 4-column Architectural Proof Strip */}
          <div className="mt-10 pt-8 border-t border-[#E5DEC9] dark:border-[#2F3431] grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-xl sm:text-2xl font-bold tracking-tight text-[#1C1E1C] dark:text-[#F3F1EB] tabular-nums">
                ১-টু-১ প্রাইভেট
              </p>
              <p className="mt-1 text-xs sm:text-sm text-[#5C5B55] dark:text-[#A3A198]">
                প্রতিটি কথোপকথন কেবল দুইজনের মধ্যে সীমাবদ্ধ
              </p>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold tracking-tight text-[#1C1E1C] dark:text-[#F3F1EB] tabular-nums">
                অডিও ও ভিডিও
              </p>
              <p className="mt-1 text-xs sm:text-sm text-[#5C5B55] dark:text-[#A3A198]">
                সরাসরি ব্রাউজার থেকেই স্পষ্ট পিয়ার-টু-পিয়ার কল
              </p>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold tracking-tight text-[#1C1E1C] dark:text-[#F3F1EB] tabular-nums">
                ভয়েস ও ছবি
              </p>
              <p className="mt-1 text-xs sm:text-sm text-[#5C5B55] dark:text-[#A3A198]">
                তাৎক্ষণিক ভয়েস নোট, ছবি ও পরে উত্তর তালিকা
              </p>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold tracking-tight text-[#1C1E1C] dark:text-[#F3F1EB] tabular-nums">
                সবার জন্য উন্মুক্ত
              </p>
              <p className="mt-1 text-xs sm:text-sm text-[#5C5B55] dark:text-[#A3A198]">
                যেকোনো সময় অ্যাকাউন্ট খুলে চ্যাট শুরু করা যায়
              </p>
            </div>
          </div>
        </section>

        {/* Interactive Multi-Chat Messenger Home Preview */}
        <section
          id="preview"
          className="border-y border-[#E5DEC9] dark:border-[#2F3431] bg-white dark:bg-[#1D201E] py-14 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xs font-medium text-[#0F6E65] dark:text-[#2DD4BF]">
                  ইন্টারেক্টিভ হোম প্রিভিউ · ক্লিক করে চ্যাট বদলান
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance]">
                  একটি চ্যাট নয়—সম্পূর্ণ মেসেঞ্জারের মতো সব কথোপকথন এক হোমে
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onEnterAuth('register')}
                className="self-start md:self-auto min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#0F6E65] hover:bg-[#0B5750] text-white px-5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>নিজের অ্যাকাউন্টে যান</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {/* Interactive Messenger Window Preview */}
            <div className="rounded-3xl border border-[#E5DEC9] dark:border-[#2F3431] bg-[#FAF7F2] dark:bg-[#141615] overflow-hidden shadow-sm">
              <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[460px]">
                {/* Left Multi-Chat List */}
                <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#E5DEC9] dark:border-[#2F3431] bg-white dark:bg-[#1D201E] p-4 flex flex-col">
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#E5DEC9] dark:border-[#2F3431]">
                    <div className="flex items-center gap-2">
                      <MessageCircle className="h-4 w-4 text-[#0F6E65] dark:text-[#2DD4BF]" />
                      <span className="text-sm font-semibold">চ্যাট তালিকা (৫)</span>
                    </div>
                    <span className="text-xs text-[#5C5B55] dark:text-[#A3A198]">
                      যেকোনো একটিতে ক্লিক করুন
                    </span>
                  </div>

                  <div className="space-y-1.5 flex-1">
                    {DEMO_CHATS.map((chat) => {
                      const active = chat.id === activeDemo.id;
                      return (
                        <button
                          key={chat.id}
                          type="button"
                          onClick={() => setSelectedChatId(chat.id)}
                          className={`w-full flex items-center gap-3 rounded-2xl p-2.5 text-left transition-colors cursor-pointer ${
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

                {/* Right Active Preview Thread */}
                <div className="lg:col-span-7 flex flex-col justify-between bg-[#FAF7F2] dark:bg-[#141615]">
                  <div className="px-5 py-3.5 bg-white dark:bg-[#1D201E] border-b border-[#E5DEC9] dark:border-[#2F3431] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`h-10 w-10 rounded-full ${activeDemo.accentBg} text-white font-semibold text-sm flex items-center justify-center shrink-0`}
                      >
                        {activeDemo.initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{activeDemo.name}</p>
                        <p className="text-xs text-[#0F6E65] dark:text-[#2DD4BF] truncate">
                          {activeDemo.statusLabel}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEnterAuth('login')}
                        title="অডিও কল করতে প্রবেশ করুন"
                        className="h-9 w-9 rounded-full flex items-center justify-center text-[#0F6E65] dark:text-[#2DD4BF] hover:bg-[#0F6E65]/10 cursor-pointer"
                      >
                        <Phone className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEnterAuth('login')}
                        title="ভিডিও কল করতে প্রবেশ করুন"
                        className="h-9 w-9 rounded-full flex items-center justify-center text-[#0F6E65] dark:text-[#2DD4BF] hover:bg-[#0F6E65]/10 cursor-pointer"
                      >
                        <Video className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 p-5 space-y-3 overflow-y-auto">
                    {activeDemo.messages.map((msg) => (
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
                            {msg.kind === 'voice' && <Mic className="h-3.5 w-3.5 shrink-0" />}
                            {msg.kind === 'call' && <Phone className="h-3.5 w-3.5 shrink-0" />}
                            <span>{msg.text}</span>
                          </div>
                          <div
                            className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                              msg.mine
                                ? 'text-white/75'
                                : 'text-[#5C5B55] dark:text-[#A3A198]'
                            }`}
                          >
                            <span>{msg.time}</span>
                            {msg.mine && <CheckCheck className="h-3 w-3" />}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="px-5 py-3.5 bg-white dark:bg-[#1D201E] border-t border-[#E5DEC9] dark:border-[#2F3431] flex items-center justify-between gap-3">
                    <span className="text-xs text-[#5C5B55] dark:text-[#A3A198] truncate">
                      রিয়েল-টাইমে চ্যাট ও কল করতে লগইন বা নতুন অ্যাকাউন্ট খুলুন
                    </span>
                    <button
                      type="button"
                      onClick={() => onEnterAuth('register')}
                      className="min-h-[38px] rounded-lg bg-[#0F6E65] hover:bg-[#0B5750] text-white px-4 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      শুরু করুন
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Asymmetric Bento Capabilities Section */}
        <section id="features" className="mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-20">
          <div className="mb-10 max-w-2xl space-y-2">
            <p className="text-xs font-medium text-[#0F6E65] dark:text-[#2DD4BF]">
              মূল সুবিধাসমূহ
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance]">
              প্রাত্যহিক কথা বলার জন্য প্রয়োজনীয় সব কিছু, পরিচ্ছন্ন কাঠামোতে
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#1D201E] border border-[#E5DEC9] dark:border-[#2F3431] p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-medium text-[#5C5B55] dark:text-[#A3A198]">
                  <span>০১. মাল্টি-চ্যাট ও সবার সাথে যোগাযোগ</span>
                  <Users className="h-4 w-4 text-[#0F6E65] dark:text-[#2DD4BF]" />
                </div>
                <h3 className="text-xl font-bold tracking-tight">
                  একই হোমে একাধিক বন্ধুর সাথে আলাদা প্রাইভেট কথোপকথন
                </h3>
                <p className="text-sm text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
                  সবাই ট্যাব থেকে নিবন্ধিত যেকোনো ব্যবহারকারীকে খুঁজে মুহূর্তেই ১-টু-১ চ্যাট শুরু করুন। প্রতিটি চ্যাটে অপঠিত মেসেজ সংখ্যা, লাইভ টাইপিং এবং সর্বশেষ বার্তার প্রিভিউ আলাদাভাবে সাজানো থাকে।
                </p>
              </div>
              <div className="pt-4 border-t border-[#E5DEC9] dark:border-[#2F3431] flex flex-wrap items-center gap-4 text-xs text-[#5C5B55] dark:text-[#A3A198]">
                <span>তাৎক্ষণিক অনুসন্ধান</span>
                <span aria-hidden="true">·</span>
                <span>আলাদা ইনবক্স</span>
                <span aria-hidden="true">·</span>
                <span>উত্তর বাকি তালিকা</span>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#1D201E] border border-[#E5DEC9] dark:border-[#2F3431] p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-medium text-[#5C5B55] dark:text-[#A3A198]">
                  <span>০২. এইচডি অডিও ও ভিডিও কল</span>
                  <Video className="h-4 w-4 text-[#0F6E65] dark:text-[#2DD4BF]" />
                </div>
                <h3 className="text-xl font-bold tracking-tight">
                  এক ক্লিকেই সরাসরি কথা ও ভিডিও
                </h3>
                <p className="text-sm text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
                  আলাদা অ্যাপ ডাউনলোডের ঝামেলা ছাড়াই চ্যাট হেডার বা পরিচিতজন তালিকা থেকে অডিও কিংবা ভিডিও কল করুন। মোবাইল ক্যামেরা সুইচ, মিউট ও স্পিকার কন্ট্রোলসহ সম্পূর্ণ প্রস্তুত।
                </p>
              </div>
              <div className="pt-4 border-t border-[#E5DEC9] dark:border-[#2F3431] text-xs text-[#5C5B55] dark:text-[#A3A198]">
                সরাসরি WebRTC সংযোগ · স্বচ্ছ সাউন্ড
              </div>
            </div>

            <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#1D201E] border border-[#E5DEC9] dark:border-[#2F3431] p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-medium text-[#5C5B55] dark:text-[#A3A198]">
                  <span>০৩. অবস্থা ও সময় সচেতনতা</span>
                  <Clock className="h-4 w-4 text-[#0F6E65] dark:text-[#2DD4BF]" />
                </div>
                <h3 className="text-xl font-bold tracking-tight">
                  কখন ফ্রি আছেন, সহজেই জানান
                </h3>
                <p className="text-sm text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
                  &ldquo;এখন ফ্রি&rdquo;, &ldquo;ব্যস্ত আছি&rdquo;, &ldquo;ঘুমাচ্ছি&rdquo; কিংবা &ldquo;পরে উত্তর দিব&rdquo; স্ট্যাটাস এবং ফেরার সময় লিখে রাখুন—যাতে কেউ অকারণে অপেক্ষা না করে।
                </p>
              </div>
              <div className="pt-4 border-t border-[#E5DEC9] dark:border-[#2F3431] text-xs text-[#5C5B55] dark:text-[#A3A198]">
                ভয়েস নোট · ছবি শেয়ার · মেসেজ এডিট
              </div>
            </div>

            <div
              id="privacy"
              className="lg:col-span-7 rounded-3xl bg-[#0F6E65] text-white p-6 sm:p-8 flex flex-col justify-between gap-6"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-medium text-white/80">
                  <span>০৪. প্রাইভেসি ও নিরাপত্তা</span>
                  <ShieldCheck className="h-4 w-4 text-white" />
                </div>
                <h3 className="text-xl font-bold tracking-tight">
                  অ্যাকাউন্ট সবার জন্য খোলা, কিন্তু আপনার চ্যাট শুধু আপনার
                </h3>
                <p className="text-sm text-white/85 leading-relaxed">
                  ডেটাবেজ পর্যায়ে Row-Level Security প্রয়োগ করা আছে—ফলে প্রেরক ও প্রাপক ছাড়া অন্য কোনো ব্যবহারকারী কখনোই আপনার ব্যক্তিগত মেসেজ, ছবি, ভয়েস বা কল দেখতে পারে না।
                </p>
              </div>
              <div className="pt-4 border-t border-white/20 flex flex-wrap items-center justify-between gap-4">
                <Link
                  href="/experience"
                  className="text-sm font-medium text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  বিস্তারিত নিরাপত্তা ও ব্যবহার নির্দেশিকা →
                </Link>
                <button
                  type="button"
                  onClick={() => onEnterAuth('register')}
                  className="min-h-[40px] rounded-xl bg-white text-[#0F6E65] hover:bg-[#FAF7F2] px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  ফ্রি অ্যাকাউন্ট খুলুন
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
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
              className="hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              অ্যাপ পরিচিতি
            </Link>
            <button
              type="button"
              onClick={() => onEnterAuth('login')}
              className="hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              লগইন করুন
            </button>
            <button
              type="button"
              onClick={() => onEnterAuth('register')}
              className="hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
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
