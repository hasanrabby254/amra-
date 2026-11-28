import type { TimestampValue } from './types';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

const BN_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

export function toBengaliDigits(input: string | number, useBengali = true): string {
  const str = String(input);
  if (!useBengali) return str;
  return str.replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

export function tsToDate(ts?: TimestampValue): Date | null {
  if (!ts) return null;
  if (ts instanceof Date) return Number.isNaN(ts.getTime()) ? null : ts;
  if (typeof ts === 'string') {
    const parsed = new Date(ts);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

function getBengaliPeriod(hour: number): string {
  if (hour >= 4 && hour < 6) return 'ভোর';
  if (hour >= 6 && hour < 12) return 'সকাল';
  if (hour >= 12 && hour < 15) return 'দুপুর';
  if (hour >= 15 && hour < 18) return 'বিকাল';
  if (hour >= 18 && hour < 20) return 'সন্ধ্যা';
  return 'রাত';
}

export function formatTimeBn(ts?: TimestampValue, useBengali = true): string {
  const date = tsToDate(ts);
  if (!date) return '';
  const hours24 = date.getHours();
  const minutes = date.getMinutes();
  const hours12 = hours24 % 12 || 12;
  const minStr = String(minutes).padStart(2, '0');

  if (useBengali) {
    const period = getBengaliPeriod(hours24);
    return `${period} ${toBengaliDigits(`${hours12}:${minStr}`, true)}`;
  }

  const ampm = hours24 >= 12 ? 'PM' : 'AM';
  return `${hours12}:${minStr} ${ampm}`;
}

export function formatDateSeparatorBn(ts?: TimestampValue, useBengali = true): string {
  const date = tsToDate(ts);
  if (!date) return '';

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const targetStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((todayStart - targetStart) / 86_400_000);

  if (diffDays === 0) return 'আজ';
  if (diffDays === 1) return 'গতকাল';

  const day = toBengaliDigits(date.getDate(), useBengali);
  const month = BN_MONTHS[date.getMonth()];
  const year = toBengaliDigits(date.getFullYear(), useBengali);
  return `${day} ${month}, ${year}`;
}

export function getDateKey(ts?: TimestampValue): string {
  const date = tsToDate(ts);
  if (!date) return '';
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

export function formatDurationBn(totalSeconds: number, useBengali = true): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  const formatted = `${mins}:${String(secs).padStart(2, '0')}`;
  return toBengaliDigits(formatted, useBengali);
}

export function formatCallSummaryDurationBn(totalSeconds: number, useBengali = true): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) {
    return `${toBengaliDigits(secs, useBengali)} সেকেন্ড`;
  }
  if (secs === 0) {
    return `${toBengaliDigits(mins, useBengali)} মিনিট`;
  }
  return `${toBengaliDigits(mins, useBengali)} মিনিট ${toBengaliDigits(secs, useBengali)} সেকেন্ড`;
}

export function formatLastSeenBn(ts?: TimestampValue, useBengali = true): string {
  const date = tsToDate(ts);
  if (!date) return 'কিছুক্ষণ আগে সক্রিয় ছিলেন';
  const diffMs = Date.now() - date.getTime();
  if (diffMs < 90_000) return 'এখন অনলাইনে আছেন';
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 60) {
    return `${toBengaliDigits(diffMin, useBengali)} মিনিট আগে সক্রিয় ছিলেন`;
  }
  return `সর্বশেষ সক্রিয়: ${formatDateSeparatorBn(date, useBengali)}, ${formatTimeBn(date, useBengali)}`;
}

export function mapSupabaseAuthErrorBn(error: unknown): { message: string; needsSetupHelp?: boolean } {
  const msg =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message).toLowerCase()
      : '';

  if (msg.includes('invalid login credentials')) {
    return { message: 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।' };
  }
  if (msg.includes('email not confirmed')) {
    return {
      message:
        'আপনার ইমেইল এখনো যাচাই করা হয়নি। ইনবক্সে যাওয়া লিংকে ক্লিক করুন অথবা Supabase Auth থেকে "Confirm email" বন্ধ করুন।',
      needsSetupHelp: true,
    };
  }
  if (msg.includes('user already registered') || msg.includes('already been registered')) {
    return { message: 'এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট খোলা আছে। লগইন করুন।' };
  }
  if (msg.includes('password should be at least')) {
    return { message: 'পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।' };
  }
  if (msg.includes('unable to validate email') || msg.includes('invalid email')) {
    return { message: 'ইমেইল ঠিকানাটি সঠিক নয়। অনুগ্রহ করে ঠিক ইমেইল দিন।' };
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return { message: 'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।' };
  }
  if (msg.includes('email signups are disabled')) {
    return {
      message: 'Supabase ড্যাশবোর্ডে Email সাইনআপ বন্ধ আছে। নিচের সেটআপ গাইড দেখুন।',
      needsSetupHelp: true,
    };
  }
  if (msg.includes('failed to fetch') || msg.includes('network')) {
    return { message: 'ইন্টারনেট সংযোগ বা Supabase প্রজেক্ট URL-এ সমস্যা হচ্ছে।' };
  }

  return { message: 'প্রবেশ করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।' };
}

export function mapMediaErrorBn(error: unknown): string {
  const name =
    error instanceof DOMException || (typeof error === 'object' && error !== null && 'name' in error)
      ? String((error as { name: unknown }).name)
      : '';

  switch (name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
      return 'ক্যামেরা বা মাইক্রোফোনের অনুমতি দেওয়া হয়নি। ব্রাউজারের অ্যাড্রেস বার থেকে অনুমতি চালু করুন।';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return 'আপনার ডিভাইসে কোনো মাইক্রোফোন বা ক্যামেরা খুঁজে পাওয়া যায়নি।';
    case 'NotReadableError':
    case 'TrackStartError':
      return 'অন্য কোনো অ্যাপ মাইক্রোফোন বা ক্যামেরা ব্যবহার করছে। সেটি বন্ধ করে আবার চেষ্টা করুন।';
    case 'OverconstrainedError':
      return 'ক্যামেরার এই মোডটি এই ডিভাইসে সমর্থিত নয়।';
    default:
      return 'মাইক্রোফোন বা ক্যামেরা চালু করা যায়নি। অনুগ্রহ করে ডিভাইস সেটিংস দেখুন।';
  }
}
