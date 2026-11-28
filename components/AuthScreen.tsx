'use client';

import React, { useState } from 'react';
import {
  LogIn,
  UserPlus,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  CheckCircle2,
  Users,
  ArrowLeft,
} from 'lucide-react';
import { isMissingSchemaError, isSupabaseConfigured, supabase } from '@/lib/supabase';
import { mapSupabaseAuthErrorBn } from '@/lib/bengali';
import { LIMITS } from '@/lib/types';
import { PWAInstallButton } from './PWAInstallButton';

interface AuthScreenProps {
  initialMode?: 'login' | 'register';
  externalError?: string | null;
  onClearExternalError?: () => void;
  onAuthenticated?: () => void;
  onBackToLanding?: () => void;
}

export function AuthScreen({
  initialMode = 'login',
  externalError,
  onClearExternalError,
  onAuthenticated,
  onBackToLanding,
}: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    isSupabaseConfigured ? null : 'Supabase Environment Variables সেট করা নেই।'
  );
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [showSetupHelp, setShowSetupHelp] = useState(false);

  const ensureUserProfile = async (displayName: string) => {
    const cleanName = displayName.trim().slice(0, LIMITS.DISPLAY_NAME_MAX) || 'বন্ধু';
    const { error: rpcErr } = await supabase.rpc('ensure_user_profile', {
      p_display_name: cleanName,
    });

    if (rpcErr) {
      if (isMissingSchemaError(rpcErr)) {
        throw new Error('SCHEMA_MISSING');
      }
      throw rpcErr;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    onClearExternalError?.();

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('ইমেইল এবং পাসওয়ার্ড উভয়ই দিন।');
      return;
    }

    if (mode === 'register') {
      if (!name.trim()) {
        setError('আপনার নাম লিখুন।');
        return;
      }
      if (password.length < 6) {
        setError('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        const cleanName = name.trim().slice(0, LIMITS.DISPLAY_NAME_MAX);
        const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { display_name: cleanName },
          },
        });

        if (signUpErr) {
          const mapped = mapSupabaseAuthErrorBn(signUpErr);
          setError(mapped.message);
          if (mapped.needsSetupHelp) setShowSetupHelp(true);
          return;
        }

        if (!signUpData.session) {
          setInfoMsg(
            'অ্যাকাউন্ট তৈরি হয়েছে! ইমেইল যাচাই লিংকে ক্লিক করে লগইন করুন (অথবা দ্রুত প্রবেশের জন্য Supabase Auth থেকে Confirm email বন্ধ করুন)।'
          );
          setMode('login');
          setShowSetupHelp(true);
          return;
        }

        try {
          await ensureUserProfile(cleanName);
          onAuthenticated?.();
        } catch (profileErr) {
          if (profileErr instanceof Error && profileErr.message === 'SCHEMA_MISSING') {
            setError('Supabase SQL Editor-এ নতুন schema.sql কোডটি আগে Run করুন।');
            setShowSetupHelp(true);
          } else {
            setError('প্রোফাইল তৈরি করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
          }
          return;
        }
      } else {
        const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (signInErr) {
          const mapped = mapSupabaseAuthErrorBn(signInErr);
          setError(mapped.message);
          if (mapped.needsSetupHelp) setShowSetupHelp(true);
          return;
        }

        const fallbackName =
          (signInData.user?.user_metadata?.display_name as string | undefined) ||
          cleanEmail.split('@')[0] ||
          'বন্ধু';

        try {
          await ensureUserProfile(fallbackName);
          onAuthenticated?.();
        } catch (profileErr) {
          if (profileErr instanceof Error && profileErr.message === 'SCHEMA_MISSING') {
            setError('Supabase SQL Editor-এ নতুন schema.sql কোডটি আগে Run করুন।');
            setShowSetupHelp(true);
          } else {
            setError('প্রবেশ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
          }
          return;
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = error || externalError;

  return (
    <div className="min-h-dvh bg-[#FAF7F2] dark:bg-[#141615] flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md">
        {onBackToLanding && (
          <div className="mb-4">
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5B55] dark:text-[#A3A198] hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB] cursor-pointer py-1"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>মূল পাতায় ফিরুন</span>
            </button>
          </div>
        )}

        <div className="text-center mb-6">
          {onBackToLanding ? (
            <button
              type="button"
              onClick={onBackToLanding}
              aria-label="ল্যান্ডিং পেজে ফিরে যান"
              title="ল্যান্ডিং পেজে যান"
              className="group inline-flex flex-col items-center cursor-pointer"
            >
              <div className="mx-auto mb-3 h-14 w-14 rounded-2xl overflow-hidden shadow-sm border border-[#E5DEC9] dark:border-[#2F3431] group-hover:scale-105 transition-transform">
                <img src="/icon.svg" alt="আমরা লোগো" className="h-full w-full object-cover" />
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-[#1C1E1C] dark:text-[#F3F1EB] group-hover:text-[#0F6E65] dark:group-hover:text-[#2DD4BF] transition-colors">
                আমরা
              </h1>
            </button>
          ) : (
            <>
              <div className="mx-auto mb-3 h-14 w-14 rounded-2xl overflow-hidden shadow-sm border border-[#E5DEC9] dark:border-[#2F3431]">
                <img src="/icon.svg" alt="আমরা লোগো" className="h-full w-full object-cover" />
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-[#1C1E1C] dark:text-[#F3F1EB]">
                আমরা
              </h1>
            </>
          )}
          <p className="mt-1.5 text-sm text-[#5C5B55] dark:text-[#A3A198] max-w-xs mx-auto">
            বন্ধু ও প্রিয়জনদের সাথে নির্ভার মেসেজ, ভয়েস ও ভিডিও কলের জায়গা
          </p>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#1D201E] border border-[#E5DEC9] dark:border-[#2F3431] p-6 sm:p-7 shadow-sm">
          <div className="mb-5 flex items-center justify-between text-xs text-[#5C5B55] dark:text-[#A3A198] border-b border-[#E5DEC9] dark:border-[#2F3431] pb-3.5">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#0F6E65] dark:text-[#2DD4BF]" />
              সবার জন্য উন্মুক্ত
            </span>
            <span className="font-medium text-[#0F6E65] dark:text-[#2DD4BF]">
              নতুন অ্যাকাউন্ট খোলা আছে
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F2ECE1] dark:bg-[#262A27] p-1 mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setInfoMsg(null);
              }}
              className={`min-h-[42px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'login'
                  ? 'bg-white dark:bg-[#1D201E] text-[#1C1E1C] dark:text-[#F3F1EB] shadow-sm'
                  : 'text-[#5C5B55] dark:text-[#A3A198] hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB]'
              }`}
            >
              লগইন করুন
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
                setInfoMsg(null);
              }}
              className={`min-h-[42px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'register'
                  ? 'bg-white dark:bg-[#1D201E] text-[#1C1E1C] dark:text-[#F3F1EB] shadow-sm'
                  : 'text-[#5C5B55] dark:text-[#A3A198] hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB]'
              }`}
            >
              নতুন অ্যাকাউন্ট
            </button>
          </div>

          {infoMsg && (
            <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-[#0F6E65]/25 bg-[#0F6E65]/10 p-3.5 text-xs text-[#0F6E65] dark:text-[#2DD4BF] leading-relaxed">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {displayError && (
            <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-red-500/25 bg-red-500/10 p-3.5 text-xs text-red-800 dark:text-red-300 leading-relaxed">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{displayError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="amra-name"
                  className="block text-xs font-medium text-[#5C5B55] dark:text-[#A3A198] mb-1.5"
                >
                  আপনার নাম
                </label>
                <input
                  id="amra-name"
                  type="text"
                  maxLength={LIMITS.DISPLAY_NAME_MAX}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="যেমন: রাফি বা নীলা"
                  autoComplete="name"
                  className="w-full min-h-[44px] rounded-xl border border-[#E5DEC9] dark:border-[#2F3431] bg-[#FAF7F2] dark:bg-[#141615] px-3.5 py-2.5 text-sm text-[#1C1E1C] dark:text-[#F3F1EB] placeholder:text-[#8E8C84] focus:outline-none focus:ring-2 focus:ring-[#0F6E65]/40"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="amra-email"
                className="block text-xs font-medium text-[#5C5B55] dark:text-[#A3A198] mb-1.5"
              >
                ইমেইল ঠিকানা
              </label>
              <input
                id="amra-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                autoComplete="email"
                required
                className="w-full min-h-[44px] rounded-xl border border-[#E5DEC9] dark:border-[#2F3431] bg-[#FAF7F2] dark:bg-[#141615] px-3.5 py-2.5 text-sm text-[#1C1E1C] dark:text-[#F3F1EB] placeholder:text-[#8E8C84] focus:outline-none focus:ring-2 focus:ring-[#0F6E65]/40"
              />
            </div>

            <div>
              <label
                htmlFor="amra-password"
                className="block text-xs font-medium text-[#5C5B55] dark:text-[#A3A198] mb-1.5"
              >
                পাসওয়ার্ড
              </label>
              <input
                id="amra-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="কমপক্ষে ৬ অক্ষর"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
                className="w-full min-h-[44px] rounded-xl border border-[#E5DEC9] dark:border-[#2F3431] bg-[#FAF7F2] dark:bg-[#141615] px-3.5 py-2.5 text-sm text-[#1C1E1C] dark:text-[#F3F1EB] placeholder:text-[#8E8C84] focus:outline-none focus:ring-2 focus:ring-[#0F6E65]/40"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F6E65] hover:bg-[#0B5750] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {mode === 'login' ? (
                <>
                  <LogIn className="h-4 w-4" />
                  <span>{submitting ? 'প্রবেশ করা হচ্ছে...' : 'প্রবেশ করুন'}</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  <span>{submitting ? 'তৈরি হচ্ছে...' : 'অ্যাকাউন্ট খুলুন'}</span>
                </>
              )}
            </button>
          </form>

          {/* Expandable Supabase Setup Help */}
          <div className="mt-5 pt-4 border-t border-[#E5DEC9] dark:border-[#2F3431]">
            <button
              type="button"
              onClick={() => setShowSetupHelp((v) => !v)}
              className="w-full flex items-center justify-between text-xs text-[#5C5B55] dark:text-[#A3A198] hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB] cursor-pointer py-1"
            >
              <span className="inline-flex items-center gap-1.5">
                <HelpCircle className="h-3.5 w-3.5" />
                প্রথমবার ব্যবহার ও Supabase সেটআপ সাহায্য
              </span>
              {showSetupHelp ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {showSetupHelp && (
              <div className="mt-3 rounded-2xl bg-[#FAF7F2] dark:bg-[#141615] border border-[#E5DEC9] dark:border-[#2F3431] p-3.5 text-xs text-[#5C5B55] dark:text-[#A3A198] space-y-2 leading-relaxed">
                <p className="font-medium text-[#1C1E1C] dark:text-[#F3F1EB]">
                  সবার অ্যাকাউন্ট চালু রাখার জন্য ২টি ধাপ:
                </p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Supabase Dashboard → <strong>SQL Editor</strong>-এ <code className="font-mono">supabase/schema.sql</code> স্ক্রিপ্টটি Run করুন।</li>
                  <li>সরাসরি সাইনআপের জন্য <strong>Authentication → Sign In / Providers → Email</strong> থেকে <em>Confirm email</em> বন্ধ করে Save করুন।</li>
                </ol>
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 flex justify-center">
          <PWAInstallButton compact />
        </div>
      </div>
    </div>
  );
}
