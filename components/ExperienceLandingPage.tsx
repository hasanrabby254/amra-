'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, PhoneCall, MessageSquare, Shield, Smartphone } from 'lucide-react';
import showcaseVoiceImg from '@/src/assets/images/showcase_voice_calling_1795890750153.jpg';
import { PWAInstallButton } from './PWAInstallButton';

export function ExperienceLandingPage() {
  return (
    <div className="min-h-dvh bg-[#FAF7F2] dark:bg-[#141615] text-[#1C1E1C] dark:text-[#F3F1EB] flex flex-col">
      {/* Top Bar Contract: Zone 1 Brand — Zone 2 Nav Links — Zone 3 Primary CTA */}
      <header className="sticky top-0 z-30 border-b border-[#E5DEC9] dark:border-[#2F3431] bg-[#FAF7F2]/95 dark:bg-[#141615]/95 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <Link
            href="/"
            className="text-xl font-bold tracking-tight text-[#1C1E1C] dark:text-[#F3F1EB] whitespace-nowrap shrink-0"
          >
            আমরা
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5C5B55] dark:text-[#A3A198]">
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
              কাজের ধাপ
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

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/?auth=register"
              className="min-h-[40px] inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[#0F6E65] hover:bg-[#0B5750] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              অ্যাকাউন্ট খুলুন
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Split Editorial Hero */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-10 sm:pt-16 pb-14">
          <div className="mb-6">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5B55] dark:text-[#A3A198] hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>মূল ল্যান্ডিং পেজে ফিরুন</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex">
              <div className="relative w-full min-h-[280px] sm:min-h-[380px] lg:h-full rounded-3xl overflow-hidden border border-[#E5DEC9] dark:border-[#2F3431] bg-[#F2ECE1] dark:bg-[#1D201E]">
                <Image
                  src={showcaseVoiceImg}
                  alt="জানালার পাশে বসে শান্ত পরিবেশে মোবাইল ফোনে ভিডিও কল ও কথোপকথন"
                  fill
                  priority
                  referrerPolicy="no-referrer"
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col justify-between gap-8">
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#5C5B55] dark:text-[#A3A198]">
                  <span>অ্যাপ পরিচিতি</span>
                  <span aria-hidden="true">·</span>
                  <span>মাল্টি-ইউজার মেসেঞ্জার</span>
                  <span aria-hidden="true">·</span>
                  <span>সরাসরি কলিং</span>
                </div>

                <h1
                  className="font-bold tracking-tight text-[#1C1E1C] dark:text-[#F3F1EB] leading-[1.16] [text-wrap:balance]"
                  style={{ fontSize: 'clamp(2.1rem, 4vw, 3.35rem)' }}
                >
                  যখন যেভাবে কথা বলতে চান—মেসেজ, ভয়েস অথবা মুখোমুখি কল
                </h1>

                <p className="text-base text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
                  &ldquo;আমরা&rdquo; তৈরি হয়েছে সাধারণ মানুষের প্রতিদিনের যোগাযোগকে সহজ ও আন্তরিক রাখার জন্য। কোনো অ্যালগরিদমিক ফিড বা অপ্রয়োজনীয় নোটিফিকেশন ছাড়াই শুধু আপনার পরিচিতজনদের সাথে সংযুক্ত থাকুন।
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <Link
                    href="/?auth=register"
                    className="min-h-[48px] inline-flex items-center gap-2 rounded-xl bg-[#0F6E65] hover:bg-[#0B5750] text-white px-6 py-3 text-sm sm:text-base font-medium transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>নতুন অ্যাকাউন্ট খুলুন</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>

                  <Link
                    href="/?auth=login"
                    className="min-h-[48px] inline-flex items-center gap-2 rounded-xl border border-[#E5DEC9] dark:border-[#2F3431] bg-white dark:bg-[#1D201E] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] text-[#1C1E1C] dark:text-[#F3F1EB] px-5 py-3 text-sm sm:text-base font-medium transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>লগইন করুন</span>
                  </Link>
                </div>
              </div>

              <div className="pt-5 border-t border-[#E5DEC9] dark:border-[#2F3431] grid grid-cols-2 gap-6 text-xs text-[#5C5B55] dark:text-[#A3A198]">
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

        {/* Step-by-Step Workflow */}
        <section
          id="workflow"
          className="border-y border-[#E5DEC9] dark:border-[#2F3431] bg-white dark:bg-[#1D201E] py-14 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl space-y-2 mb-10">
              <p className="text-xs font-medium text-[#0F6E65] dark:text-[#2DD4BF]">
                ব্যবহারের ধাপসমূহ
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance]">
                মাত্র কয়েক সেকেন্ডেই যেভাবে শুরু করবেন
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="rounded-3xl bg-[#FAF7F2] dark:bg-[#141615] border border-[#E5DEC9] dark:border-[#2F3431] p-6 space-y-3">
                <p className="text-xs font-semibold text-[#0F6E65] dark:text-[#2DD4BF]">
                  ০১. অ্যাকাউন্ট তৈরি
                </p>
                <h3 className="text-lg font-bold">নাম ও ইমেইল দিয়ে প্রবেশ</h3>
                <p className="text-sm text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
                  নিজের নাম, ইমেইল ও পাসওয়ার্ড দিয়ে মুহূর্তেই একটি প্রোফাইল খুলুন। চাইলে পরে প্রোফাইল ছবি ও ডার্ক মোড পরিবর্তন করতে পারবেন।
                </p>
              </div>

              <div className="rounded-3xl bg-[#FAF7F2] dark:bg-[#141615] border border-[#E5DEC9] dark:border-[#2F3431] p-6 space-y-3">
                <p className="text-xs font-semibold text-[#0F6E65] dark:text-[#2DD4BF]">
                  ০২. হোম ও সবাই তালিকা
                </p>
                <h3 className="text-lg font-bold">বন্ধু খুঁজুন ও চ্যাট খুলুন</h3>
                <p className="text-sm text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
                  হোম ইন্টারফেসে আপনার সব চলমান চ্যাট একসাথে দেখা যায়। নতুন কারও সাথে কথা বলতে চাইলে সার্চ বা &ldquo;সবাই&rdquo; তালিকা থেকে ক্লিক করুন।
                </p>
              </div>

              <div className="rounded-3xl bg-[#FAF7F2] dark:bg-[#141615] border border-[#E5DEC9] dark:border-[#2F3431] p-6 space-y-3">
                <p className="text-xs font-semibold text-[#0F6E65] dark:text-[#2DD4BF]">
                  ০৩. কথা, ভয়েস ও ভিডিও কল
                </p>
                <h3 className="text-lg font-bold">রিয়েল-টাইমে যুক্ত থাকুন</h3>
                <p className="text-sm text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
                  লেখা, ছবি ও ভয়েস নোটের পাশাপাশি সরাসরি অডিও ও ভিডিও কল করুন। ব্যস্ত থাকলে &ldquo;পরে উত্তর দিব&rdquo; চিহ্ন দিয়ে রাখুন।
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Calling & Mobile Deep Dive */}
        <section id="calling" className="mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 rounded-3xl bg-white dark:bg-[#1D201E] border border-[#E5DEC9] dark:border-[#2F3431] p-7 space-y-4">
              <div className="flex items-center justify-between text-xs text-[#5C5B55] dark:text-[#A3A198]">
                <span>অডিও ও ভিডিও কলিং</span>
                <PhoneCall className="h-4 w-4 text-[#0F6E65] dark:text-[#2DD4BF]" />
              </div>
              <h3 className="text-xl font-bold">সরাসরি WebRTC সংযোগে কথা ও ছবি</h3>
              <p className="text-sm text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
                কল শুরু করার পর অপর প্রান্তে রিং বাজে এবং রিসিভ করামাত্র দুইজনের মধ্যে সরাসরি অডিও ও ভিডিও স্ট্রিম যুক্ত হয়। কলের সময় মাইক্রোফোন মিউট, ফ্রন্ট/ব্যাক ক্যামেরা পরিবর্তন এবং স্পিকার নিয়ন্ত্রণ করা যায়।
              </p>
            </div>

            <div
              id="mobile"
              className="lg:col-span-6 rounded-3xl bg-white dark:bg-[#1D201E] border border-[#E5DEC9] dark:border-[#2F3431] p-7 space-y-4"
            >
              <div className="flex items-center justify-between text-xs text-[#5C5B55] dark:text-[#A3A198]">
                <span>মোবাইল ও ডেস্কটপ অভিজ্ঞতা</span>
                <Smartphone className="h-4 w-4 text-[#0F6E65] dark:text-[#2DD4BF]" />
              </div>
              <h3 className="text-xl font-bold">ফোনে অ্যাপের মতোই ব্যবহার করুন</h3>
              <p className="text-sm text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
                ব্রাউজারের &ldquo;Add to Home Screen&rdquo; অথবা নিচের বাটন ব্যবহার করে সরাসরি অ্যাপ হিসেবে ইনস্টল করা যায়। ব্রাউজার নোটিফিকেশন চালু রাখলে নতুন মেসেজ ও কলের অ্যালার্ট সাথে সাথে পাবেন।
              </p>
              <div className="pt-1">
                <PWAInstallButton compact />
              </div>
            </div>

            <div className="lg:col-span-12 rounded-3xl bg-[#0F6E65] text-white p-7 sm:p-9 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="flex items-center gap-2 text-xs text-white/80">
                  <Shield className="h-4 w-4" />
                  <span>সুরক্ষিত ও ব্যক্তিগত চ্যাট</span>
                  <span aria-hidden="true">·</span>
                  <MessageSquare className="h-4 w-4" />
                  <span>অসীম কথোপকথন</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold">
                  আপনার নিজস্ব কথোপকথনের জায়গা এখনই প্রস্তুত
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/?auth=login"
                  className="min-h-[44px] inline-flex items-center justify-center rounded-xl border border-white/30 px-5 py-2.5 text-sm font-medium text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                >
                  লগইন করুন
                </Link>
                <Link
                  href="/?auth=register"
                  className="min-h-[44px] inline-flex items-center justify-center rounded-xl bg-white text-[#0F6E65] hover:bg-[#FAF7F2] px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  নতুন অ্যাকাউন্ট খুলুন
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E5DEC9] dark:border-[#2F3431] bg-white dark:bg-[#1D201E]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5C5B55] dark:text-[#A3A198]">
          <span>আমরা · সবার সাথে শান্ত ও নিরাপদ যোগাযোগের মাধ্যম</span>
          <div className="flex items-center gap-5">
            <Link href="/" className="hover:underline whitespace-nowrap shrink-0">
              মূল ল্যান্ডিং পেজ
            </Link>
            <Link href="/?auth=login" className="hover:underline whitespace-nowrap shrink-0">
              লগইন
            </Link>
            <Link href="/?auth=register" className="hover:underline whitespace-nowrap shrink-0">
              নতুন অ্যাকাউন্ট
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
