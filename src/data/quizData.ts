import { QuizConfig, QuizQuestion, QuizProfession, QuizSubmission } from '../types';
import { BUNDLED_QUIZ_CONFIG, BUNDLED_QUIZ_QUESTIONS } from './bundledSnapshot';

export const QUIZ_OPTION_LABELS = ['ক', 'খ', 'গ', 'ঘ'] as const;

export const QUIZ_PROFESSIONS: QuizProfession[] = [
  'স্টুডেন্ট',
  'চাকরিজীবী',
  'উদ্যোক্তা',
  'শিক্ষিত বেকার',
  'অন্যান্য পেশা',
];

export const QUIZ_DURATION_SECONDS = 10 * 60; // ১০ মিনিট (৬০০ সেকেন্ড)

export const LEGACY_DEFAULT_QUIZ_TITLES = [
  'চাঁদপুর সম্পর্কিত কুইজে অংশগ্রহণ করে জিতে নাও আকর্ষণীয় গিফট',
  'চাঁদপুর সম্পর্কিত কুইজে অংশগ্রহণ করে জিতে নাও আকর্ষণীয় গিফট',
];

export const LEGACY_DEFAULT_QUIZ_SUBTITLES = [
  '২০ টি প্রশ্নের মধ্যে প্রতিটি প্রশ্নের উত্তর দিতে হবে, সঠিক উত্তরদাতাদের মোবাইল নম্বর বা ই-মেইলের মাধ্যমে জানিয়ে দেয়া হবে।',
  '২০ টি প্রশ্নের মধ্যে প্রতিটি প্রশ্নের উত্তর দিতে হবে, সঠিক উত্তরদাতাদের মোবাইল নম্বর বা ই-মেইলের মাধ্যমে জানিয়ে দেয়া হবে।',
  '২০ টি প্রশ্নের মধ্যে প্রতিটি প্রশ্নের উত্তর দিতে হবে, সঠিক উত্তরদাতাদের মোবাইল নম্বর বা ই-মেইলের মাধ্যমে জানিয়ে দেয়া হবে',
];

export const DEFAULT_QUIZ_CONFIG: QuizConfig = BUNDLED_QUIZ_CONFIG || {
  title: 'মহান বিজয় দিবস উপলক্ষ্যে চাঁদপুর সম্পর্কিত কুইজে অংশগ্রহণ করে আকর্ষণীয় গিফট জিতে নেয়ার সুযোগ',
  subtitle: '২০ টি প্রশ্নের মধ্যে সবচেয়ে কম সময়ে সঠিক উত্তরদাতাদের মধ্যে ৩ জনকে আকর্ষণীয় গিফট প্রদান করা হবে',
  durationMinutes: 10,
};

export function normalizeQuizConfigDefaults(config?: Partial<QuizConfig> | null): QuizConfig {
  const rawTitle = (config?.title || '').trim();
  const rawSubtitle = (config?.subtitle || '').trim();
  const isLegacyTitle = !rawTitle || LEGACY_DEFAULT_QUIZ_TITLES.includes(rawTitle);
  const isLegacySubtitle = !rawSubtitle || LEGACY_DEFAULT_QUIZ_SUBTITLES.includes(rawSubtitle);
  return {
    title: isLegacyTitle ? DEFAULT_QUIZ_CONFIG.title : rawTitle,
    subtitle: isLegacySubtitle ? DEFAULT_QUIZ_CONFIG.subtitle : rawSubtitle,
    durationMinutes: Math.max(1, Math.min(120, Number(config?.durationMinutes) || DEFAULT_QUIZ_CONFIG.durationMinutes)),
  };
}

export const CHANDPUR_QUIZ_QUESTIONS: QuizQuestion[] = BUNDLED_QUIZ_QUESTIONS;

export function toBnDigits(input: number | string): string {
  const bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(input).replace(/\d/g, (d) => bn[parseInt(d, 10)]);
}

export function toEnDigits(input: string): string {
  const bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return input.replace(/[০-৯]/g, (d) => String(bn.indexOf(d)));
}

export function formatTimeBn(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${toBnDigits(String(mins).padStart(2, '0'))}:${toBnDigits(String(secs).padStart(2, '0'))}`;
}

export function normalizeMobile(mobile: string): string {
  let digits = toEnDigits(mobile).replace(/\D/g, '');
  if (digits.startsWith('8801') && digits.length === 13) {
    digits = digits.slice(2);
  } else if (digits.startsWith('881') && digits.length === 12) {
    digits = '0' + digits.slice(2);
  } else if (digits.length === 10 && digits.startsWith('1')) {
    digits = '0' + digits;
  }
  return digits;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function findDuplicateSubmission(
  submissions: QuizSubmission[],
  mobile: string,
  email?: string
): { duplicateType: 'mobile' | 'email' | null; message: string | null } {
  const normMobile = normalizeMobile(mobile);
  const normEmail = email ? normalizeEmail(email) : '';

  if (normMobile) {
    const mobileMatch = submissions.some((s) => normalizeMobile(s.mobile) === normMobile);
    if (mobileMatch) {
      return {
        duplicateType: 'mobile',
        message: 'এই মোবাইল নম্বর দিয়ে ইতিপূর্বে কুইজে অংশগ্রহণ করা হয়েছে। একজন ব্যক্তি একবারই অংশগ্রহণ করতে পারবেন।',
      };
    }
  }

  if (normEmail) {
    const emailMatch = submissions.some((s) => s.email && normalizeEmail(s.email) === normEmail);
    if (emailMatch) {
      return {
        duplicateType: 'email',
        message: 'এই ই-মেইল আইডি দিয়ে ইতিপূর্বে কুইজে অংশগ্রহণ করা হয়েছে। একজন ব্যক্তি একবারই অংশগ্রহণ করতে পারবেন।',
      };
    }
  }

  return { duplicateType: null, message: null };
}
