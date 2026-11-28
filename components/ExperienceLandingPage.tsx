'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Menu, X } from 'lucide-react';
import showcaseVoiceImg from '@/src/assets/images/showcase_voice_calling_1795890750153.jpg';
import { PWAInstallButton } from './PWAInstallButton';

const AVAILABILITY_STATES = [
  {
    label: 'এখন ফ্রি',
    dotClass: 'bg-emerald-600 dark:bg-emerald-400',
    meaning: 'তাৎক্ষণিক মেসেজ বা অডিও/ভিডিও কল রিসিভ করার জন্য প্রস্তুত।',
  },
  {
    label: 'ব্যস্ত আছি',
    dotClass: 'bg-amber-600 dark:bg-amber-400',
    meaning: 'কাজের মধ্যে আছেন; জরুরি না হলে পরে উত্তর দেবেন তা স্পষ্ট দেখা যায়।',
  },
  {
    label: 'ঘুমাচ্ছি',
    dotClass: 'bg-slate-500 dark:bg-slate-400',
    meaning: 'রাত বা বিশ্রামের সময় শান্তভাবে নির্দেশ করে, যাতে কল দিয়ে বিরক্ত না হয়।',
  },
  {
    label: 'পরে উত্তর দিব',
    dotClass: 'bg-[#C2410C] dark:bg-orange-400',
    meaning: 'কোনো নির্দিষ্ট মেসেজে চিহ্ন দিয়ে রাখলে অটো-নোট চলে যায় এবং তালিকা জমা থাকে।',
  },
];

export function ExperienceLandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  return (
    <div className="min-h-dvh bg-[#FAF7F2] dark:bg-[#141615] text-[#1C1E1C] dark:text-[#F3F1EB] flex flex-col">
      {/* Top Bar Contract: Wordmark, 4 Nav Links, 1 Primary CTA */}
      <header className="sticky top-0 z-30 border-b border-[#E5DEC9] dark:border-[#2F3431] bg-[#FAF7F2]/95 dark:bg-[#141615]/95 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-6 sm:gap-8">
          <Link
            href="/?view=landing"
            className="text-xl font-bold tracking-tight text-[#1C1E1C] dark:text-[#F3F1EB] whitespace-nowrap shrink-0"
          >
            আমরা
          </Link>

          <nav
            aria-label="অ্যাপ পরিচিতি নেভিগেশন"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5C5B55] dark:text-[#A3A198]"
          >
            <Link
              href="/"
              className="hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              মূল পাতা
            </Link>
            <a
              href="#workflow"
              className="hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              ব্যবহার পদ্ধতি
            </a>
            <a
              href="#calling"
              className="hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              কল ও ভয়েস
            </a>
            <a
              href="#mobile"
              className="hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              মোবাইল অ্যাপ
            </a>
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

            <Link
              href="/?auth=register"
              className="min-h-[44px] inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[#0F6E65] hover:bg-[#0B5750] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              অ্যাকাউন্ট খুলুন
            </Link>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="মোবাইল নেভিগেশন"
            className="md:hidden border-t border-[#E5DEC9] dark:border-[#2F3431] bg-white dark:bg-[#1D201E] px-4 py-3 flex flex-col gap-1"
          >
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[44px] flex items-center px-3 rounded-xl text-sm font-medium text-[#1C1E1C] dark:text-[#F3F1EB] hover:bg-[#FAF7F2] dark:hover:bg-[#262A27]"
            >
              মূল পাতা
            </Link>
            <a
              href="#workflow"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[44px] flex items-center px-3 rounded-xl text-sm font-medium text-[#1C1E1C] dark:text-[#F3F1EB] hover:bg-[#FAF7F2] dark:hover:bg-[#262A27]"
            >
              ব্যবহার পদ্ধতি
            </a>
            <a
              href="#calling"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[44px] flex items-center px-3 rounded-xl text-sm font-medium text-[#1C1E1C] dark:text-[#F3F1EB] hover:bg-[#FAF7F2] dark:hover:bg-[#262A27]"
            >
              কল ও ভয়েস
            </a>
            <a
              href="#mobile"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[44px] flex items-center px-3 rounded-xl text-sm font-medium text-[#1C1E1C] dark:text-[#F3F1EB] hover:bg-[#FAF7F2] dark:hover:bg-[#262A27]"
            >
              মোবাইল অ্যাপ
            </a>
          </nav>
        )}
      </header>

      <main className="flex-1">
        {/* Split Editorial Hero */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-10 sm:pt-16 pb-14 sm:pb-20">
          <div className="mb-6">
            <Link
              href="/"
              className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5B55] dark:text-[#A3A198] hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>মূল ল্যান্ডিং পেজে ফিরুন</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex">
              <div className="relative w-full aspect-[4/3] lg:aspect-auto lg:min-h-[380px] rounded-2xl overflow-hidden border border-[#E5DEC9] dark:border-[#2F3431] bg-[#F2ECE1] dark:bg-[#1D201E]">
                <Image
                  src={showcaseVoiceImg}
                  alt="জানালার পাশে বসে শান্ত পরিবেশে মোবাইল ফোনে ভিডিও কল ও কথোপকথন"
                  fill
                  priority
                  fetchPriority="high"
                  referrerPolicy="no-referrer"
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col justify-between gap-8">
              <div className="space-y-5">
                <p className="text-xs font-medium text-[#5C5B55] dark:text-[#A3A198]">
                  অ্যাপ পরিচিতি · মাল্টি-ইউজার মেসেঞ্জার · সরাসরি কলিং
                </p>

                <h1
                  className="font-bold tracking-tight text-[#1C1E1C] dark:text-[#F3F1EB] leading-[1.16] [text-wrap:balance]"
                  style={{ fontSize: 'clamp(2.1rem, 4vw, 3.35rem)' }}
                >
                  যখন যেভাবে কথা বলতে চান: মেসেজ, ভয়েস অথবা মুখোমুখি কল
                </h1>

                <p className="text-base text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
                  &ldquo;আমরা&rdquo; তৈরি হয়েছে প্রতিদিনের যোগাযোগকে সহজ ও আন্তরিক রাখার জন্য। কোনো অ্যালগরিদমিক ফিড বা অপ্রয়োজনীয় নোটিফিকেশন ছাড়াই শুধু আপনার পরিচিতজনদের সাথে সংযুক্ত থাকুন।
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-3.5">
                  <Link
                    href="/?auth=register"
                    className="min-h-[48px] inline-flex items-center justify-center rounded-xl bg-[#0F6E65] hover:bg-[#0B5750] text-white px-6 py-3 text-sm sm:text-base font-medium transition-colors whitespace-nowrap shrink-0"
                  >
                    নতুন অ্যাকাউন্ট খুলুন
                  </Link>

                  <Link
                    href="/?auth=login"
                    className="min-h-[48px] inline-flex items-center justify-center rounded-xl border border-[#E5DEC9] dark:border-[#2F3431] bg-white dark:bg-[#1D201E] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] text-[#1C1E1C] dark:text-[#F3F1EB] px-5 py-3 text-sm sm:text-base font-medium transition-colors whitespace-nowrap shrink-0"
                  >
                    লগইন করুন
                  </Link>
                </div>
              </div>

              <div className="pt-5 border-t border-[#E5DEC9] dark:border-[#2F3431] grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-[#5C5B55] dark:text-[#A3A198]">
                <div>
                  <p className="text-sm font-semibold text-[#1C1E1C] dark:text-[#F3F1EB]">
                    তাৎক্ষণিক রিয়েল-টাইম সিঙ্ক
                  </p>
                  <p className="mt-1 leading-relaxed">
                    মেসেজ পাঠানো, ডেলিভারড, সিন ও লাইভ টাইপিং সাথে সাথে দেখা যায়।
                  </p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#1C1E1C] dark:text-[#F3F1EB]">
                    হোম স্ক্রিনে ইনস্টলযোগ্য
                  </p>
                  <p className="mt-1 leading-relaxed">
                    PWA হিসেবে ফোনে যোগ করলে এক ট্যাপেই নেটিভ অ্যাপের মতো চালু হয়।
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Varied Narrative + Live Status Ledger (Avoids repetitive 3-step template) */}
        <section
          id="workflow"
          className="border-y border-[#E5DEC9] dark:border-[#2F3431] bg-white dark:bg-[#1D201E] py-16 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-medium text-[#0F6E65] dark:text-[#2DD4BF]">
                বাস্তব জীবনের ব্যবহার পদ্ধতি
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance]">
                অ্যাকাউন্ট খোলা থেকে প্রথম কল পর্যন্ত সবকিছু পরিষ্কার
              </h2>
              <p className="text-sm sm:text-base text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
                ইমেইল ও নাম দিয়ে অ্যাকাউন্ট তৈরি করলেই আপনার জন্য মেসেঞ্জার হোম ইন্টারফেস খুলে যাবে। সেখানে সব চলমান কথোপকথন ও নিবন্ধিত বন্ধুদের তালিকা একসাথে দেখতে পাবেন।
              </p>
              <p className="text-sm sm:text-base text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
                যেকোনো নামে ট্যাপ করে সরাসরি ১-টু-১ চ্যাটে যান, অথবা পাশের আইকন থেকে অডিও বা ভিডিও কল দিন। ডান পাশের তালিকায় দেখুন আপনার বর্তমান অবস্থা কীভাবে অন্যরা বুঝতে পারবেন।
              </p>
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-[#E5DEC9] dark:border-[#2F3431] bg-[#FAF7F2] dark:bg-[#141615] divide-y divide-[#E5DEC9] dark:divide-[#2F3431]">
              {AVAILABILITY_STATES.map((st) => (
                <div
                  key={st.label}
                  className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-6"
                >
                  <div className="flex items-center gap-2.5 shrink-0 sm:w-40">
                    <span className={`h-2.5 w-2.5 rounded-full ${st.dotClass}`} aria-hidden="true" />
                    <span className="text-sm font-bold text-[#1C1E1C] dark:text-[#F3F1EB]">
                      {st.label}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#5C5B55] dark:text-[#A3A198] leading-relaxed flex-1">
                    {st.meaning}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Calling & Mobile Deep Dive */}
        <section id="calling" className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 pb-12 border-b border-[#E5DEC9] dark:border-[#2F3431]">
            <div className="space-y-3">
              <p className="text-xs font-medium text-[#0F6E65] dark:text-[#2DD4BF]">
                অডিও ও ভিডিও কলিং
              </p>
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight">
                সরাসরি WebRTC সংযোগে কথা ও ভিডিও
              </h3>
              <p className="text-sm sm:text-base text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
                কল শুরু করার পর অপর প্রান্তে রিং বাজে এবং রিসিভ করামাত্র দুইজনের মধ্যে সরাসরি অডিও ও ভিডিও স্ট্রিম যুক্ত হয়। কলের সময় মাইক্রোফোন মিউট, ফ্রন্ট বা ব্যাক ক্যামেরা পরিবর্তন এবং স্পিকার নিয়ন্ত্রণ করা যায়।
              </p>
            </div>

            <div id="mobile" className="space-y-4">
              <p className="text-xs font-medium text-[#0F6E65] dark:text-[#2DD4BF]">
                মোবাইল ও ডেস্কটপ অভিজ্ঞতা
              </p>
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight">
                ফোনে অ্যাপের মতোই ব্যবহার করুন
              </h3>
              <p className="text-sm sm:text-base text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
                ব্রাউজারের &ldquo;Add to Home Screen&rdquo; অথবা নিচের বাটন ব্যবহার করে সরাসরি অ্যাপ হিসেবে ইনস্টল করা যায়। ব্রাউজার নোটিফিকেশন চালু রাখলে নতুন মেসেজ ও কলের অ্যালার্ট সাথে সাথে পাবেন।
              </p>
              <div className="pt-1">
                <PWAInstallButton compact />
              </div>
            </div>
          </div>

          <div className="pt-12 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-xl">
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight">
                আপনার কথোপকথনের জায়গা এখনই প্রস্তুত
              </h3>
              <p className="text-sm text-[#5C5B55] dark:text-[#A3A198]">
                অ্যাকাউন্ট খুলুন অথবা আগের অ্যাকাউন্ট দিয়ে মেসেঞ্জার হোমে প্রবেশ করুন।
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/?auth=login"
                className="min-h-[46px] inline-flex items-center justify-center rounded-xl border border-[#E5DEC9] dark:border-[#2F3431] bg-white dark:bg-[#1D201E] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] px-5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                লগইন করুন
              </Link>
              <Link
                href="/?auth=register"
                className="min-h-[46px] inline-flex items-center justify-center rounded-xl bg-[#0F6E65] hover:bg-[#0B5750] text-white px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                নতুন অ্যাকাউন্ট খুলুন
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E5DEC9] dark:border-[#2F3431] bg-white dark:bg-[#1D201E]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5C5B55] dark:text-[#A3A198]">
          <span>আমরা: সবার সাথে শান্ত ও নিরাপদ যোগাযোগের মাধ্যম</span>
          <div className="flex items-center gap-5">
            <Link href="/" className="min-h-[40px] inline-flex items-center hover:underline whitespace-nowrap shrink-0">
              মূল ল্যান্ডিং পেজ
            </Link>
            <Link href="/?auth=login" className="min-h-[40px] inline-flex items-center hover:underline whitespace-nowrap shrink-0">
              লগইন
            </Link>
            <Link href="/?auth=register" className="min-h-[40px] inline-flex items-center hover:underline whitespace-nowrap shrink-0">
              নতুন অ্যাকাউন্ট
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
