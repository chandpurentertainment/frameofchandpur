import React from 'react';
import {
  Camera,
  Compass,
  BookOpen,
  Briefcase,
  ShoppingBag,
  Facebook,
  Mail,
  Check,
} from 'lucide-react';
import { ShareLinkButton } from '../components/common/ShareLinkButton';
import { buildFullShareUrl } from '../utils/router';

const ACTIVITIES = [
  {
    num: '১',
    title: '১. চাঁদপুরের দর্শনীয় স্থান ও পর্যটন',
    description:
      'চাঁদপুরের পরিচিত ও অচেনা দর্শনীয় স্থান, ভ্রমণ গন্তব্য, প্রাকৃতিক সৌন্দর্য এবং পর্যটন সম্ভাবনা তুলে ধরা।',
    icon: Compass,
    accent: 'bg-emerald-50 text-emerald-800 border-emerald-200/70',
  },
  {
    num: '২',
    title: '২. ছবি ও ভিডিও',
    description:
      'চাঁদপুরের প্রকৃতি, নদী, জনজীবন, উৎসব, ঐতিহ্য এবং প্রতিদিনের বিশেষ মুহূর্তগুলো ক্যামেরায় ধারণ ও প্রকাশ করা।',
    icon: Camera,
    accent: 'bg-sky-50 text-sky-800 border-sky-200/70',
  },
  {
    num: '৩',
    title: '৩. ব্লগ ও ফিচার',
    description:
      'চাঁদপুরের ইতিহাস, খাবার, ভ্রমণ, মানুষের গল্প, জানা-অজানা তথ্য এবং জীবনযাত্রা নিয়ে তথ্যবহুল ও আকর্ষণীয় লেখা প্রকাশ করা।',
    icon: BookOpen,
    accent: 'bg-amber-50 text-amber-800 border-amber-200/70',
  },
  {
    num: '৪',
    title: '৪. স্থানীয় ব্যবসা ও উদ্যোগের প্রচার',
    description:
      'চাঁদপুরের স্থানীয় ব্যবসা, প্রতিষ্ঠান, উদ্যোক্তা এবং সম্ভাবনাময় উদ্যোগগুলোকে ডিজিটাল মাধ্যমে পরিচিত করার সুযোগ তৈরি করা।',
    icon: Briefcase,
    accent: 'bg-teal-50 text-teal-800 border-teal-200/70',
  },
  {
    num: '৫',
    title: '৫. অনলাইন স্টোর',
    description:
      'চাঁদপুরের স্থানীয় ও নির্বাচিত পণ্য অনলাইনে উপস্থাপন এবং ক্রেতাদের কাছে পৌঁছে দেওয়ার উদ্যোগ।',
    icon: ShoppingBag,
    accent: 'bg-stone-100 text-stone-800 border-stone-200',
  },
];

const GOALS = [
  'চাঁদপুরের পর্যটন সম্ভাবনা সবার সামনে তুলে ধরতে।',
  'স্থানীয় ইতিহাস ও ঐতিহ্য সংরক্ষণে ভূমিকা রাখতে।',
  'চাঁদপুরের মানুষের জীবন ও গল্প তুলে ধরতে।',
  'স্থানীয় ব্যবসা ও উদ্যোক্তাদের প্রচারে সহায়তা করতে।',
  'চাঁদপুর সম্পর্কিত প্রয়োজনীয় তথ্য ও কনটেন্টের একটি সমৃদ্ধ ডিজিটাল সংগ্রহ গড়ে তুলতে।',
];

export const AboutPage: React.FC = () => {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-14">
      {/* Editorial Header */}
      <header className="space-y-6 pb-8 border-b border-stone-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-emerald-800 tracking-wide">
            <span>আমাদের সম্পর্কে</span>
            <span aria-hidden="true">·</span>
            <span>Frame of Chandpur</span>
          </div>
          <ShareLinkButton
            url={buildFullShareUrl('about')}
            title="আমাদের সম্পর্কে • ফ্রেম অব চাঁদপুর"
            label="পেজ লিংক শেয়ার"
            className="self-start sm:self-auto shrink-0"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 space-y-5 flex flex-col justify-center">
            <h1 className="text-3xl sm:text-5xl font-serif font-bold text-stone-900 tracking-tight leading-tight text-balance">
              আমাদের চোখে আমাদের চাঁদপুর
            </h1>
            <p className="text-base sm:text-lg text-stone-800 leading-[1.5] max-w-2xl text-justify">
              চাঁদপুর শুধু একটি জেলার নাম নয়, এটি নদী, প্রকৃতি, ইতিহাস, ঐতিহ্য, সংস্কৃতি এবং অসংখ্য মানুষের জীবনের গল্পে সমৃদ্ধ একটি জনপদ। মেঘনা, পদ্মা ও ডাকাতিয়ার জলরাশি থেকে শুরু করে গ্রামবাংলার সবুজ প্রকৃতি, ঐতিহাসিক স্থাপনা, স্থানীয় খাবার এবং মানুষের জীবনযাত্রা, সবকিছু মিলিয়ে চাঁদপুরের রয়েছে নিজস্ব সৌন্দর্য ও স্বতন্ত্র পরিচয়।
            </p>
            <p className="text-base sm:text-lg text-emerald-950 font-semibold leading-[1.5] max-w-2xl text-justify">
              এই সৌন্দর্য, ঐতিহ্য ও সম্ভাবনাকে সবার সামনে তুলে ধরার একটি আন্তরিক প্রয়াস হলো{' '}
              <strong className="font-bold text-emerald-900">Frame of Chandpur</strong>
            </p>
          </div>

          <div className="lg:col-span-5 rounded-3xl bg-delta-hero-nav text-white p-7 sm:p-8 flex flex-col justify-between border border-emerald-900/40 shadow-lg relative overflow-hidden">
            <svg
              viewBox="0 0 320 120"
              className="w-full h-24 opacity-30 mb-4"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M0 70 Q 80 25, 160 65 T 320 55"
                stroke="#6EE7B7"
                strokeWidth="2.5"
              />
              <path
                d="M0 90 Q 90 50, 180 85 T 320 75"
                stroke="#FCD34D"
                strokeWidth="2"
              />
              <circle cx="160" cy="60" r="36" stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="5 5" />
            </svg>

            <div className="space-y-3 relative z-10">
              <p className="text-xs uppercase tracking-widest text-amber-300 font-bold">
                Frame of Chandpur
              </p>
              <p className="text-xl sm:text-2xl font-serif font-bold text-white leading-snug">
                একটি ফ্রেমে চাঁদপুরের প্রকৃতি, ঐতিহ্য, মানুষ ও জীবনের গল্প।
              </p>
              <p className="text-sm text-emerald-100/90 font-medium pt-1">
                মেঘনা · পদ্মা · ডাকাতিয়া — চাঁদপুর, বাংলাদেশ
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* আমাদের পরিচয় */}
      <section className="space-y-5 max-w-4xl">
        <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900">
          আমাদের পরিচয়ঃ
        </h2>
        <div className="space-y-2.5 text-base sm:text-lg text-stone-800 leading-[1.5]">
          <p className="text-justify">
            Frame of Chandpur একটি চাঁদপুরভিত্তিক ডিজিটাল প্ল্যাটফর্ম। ছবি, ভিডিও, তথ্য, ভ্রমণবিষয়ক কনটেন্ট, ফিচার আর্টিকেল এবং স্থানীয় বিভিন্ন উদ্যোগের মাধ্যমে চাঁদপুরকে নতুনভাবে তুলে ধরাই আমাদের মূল লক্ষ্য।
          </p>
          <p className="text-justify">
            আমরা বিশ্বাস করি, একটি এলাকার প্রকৃত পরিচয় শুধু তার দর্শনীয় স্থান কিংবা পরিচিত কিছু স্থাপনার মধ্যে সীমাবদ্ধ নয়। সেই এলাকার মানুষের জীবন, সংস্কৃতি, খাবার, ইতিহাস, ঐতিহ্য এবং প্রতিদিনের ছোট ছোট গল্পও সমান গুরুত্বপূর্ণ।
          </p>
        </div>
      </section>

      {/* আমাদের কার্যক্রম */}
      <section className="space-y-6 pt-8 border-t border-stone-200">
        <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900">
          আমাদের কার্যক্রমঃ
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {ACTIVITIES.slice(0, 3).map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.num}
                className="bg-white rounded-2xl p-6 sm:p-7 border border-stone-200 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center ${item.accent}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-serif font-bold text-lg sm:text-xl text-stone-900 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-base text-stone-700 leading-[1.48] text-justify">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {ACTIVITIES.slice(3).map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.num}
                className="bg-white rounded-2xl p-6 sm:p-7 border border-stone-200 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center ${item.accent}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-serif font-bold text-lg sm:text-xl text-stone-900 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-base text-stone-700 leading-[1.48] text-justify">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* আমাদের লক্ষ্য ও উদ্দেশ্য এবং আমাদের বিশ্বাস */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8 border-t border-stone-200 items-stretch">
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 space-y-5">
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900">
            আমাদের লক্ষ্য ও উদ্দেশ্যঃ
          </h2>
          <p className="text-base sm:text-lg text-stone-800 leading-[1.5] text-justify">
            আমাদের লক্ষ্য চাঁদপুরকে শুধু স্থানীয় পর্যায়ে নয়, বরং দেশের বিভিন্ন প্রান্তের মানুষের কাছে আরও পরিচিত করে তোলা।
          </p>

          <div className="space-y-2.5 pt-1">
            <p className="font-bold text-base sm:text-lg text-emerald-900">আমরা চাই:</p>
            <ul className="space-y-2">
              {GOALS.map((goal, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 text-base text-stone-800 leading-[1.48] text-justify"
                >
                  <span className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                  <span>{goal}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="lg:col-span-5 bg-stone-100/80 rounded-3xl p-6 sm:p-8 border border-stone-200 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900">
              আমাদের বিশ্বাসঃ
            </h2>
            <p className="text-base sm:text-lg text-stone-800 leading-[1.5] text-justify">
              প্রতিটি স্থানেই গল্প আছে, প্রতিটি মানুষের জীবনেই রয়েছে কোনো না কোনো ইতিহাস। প্রয়োজন শুধু সেই গল্পগুলো দেখার, জানার এবং সবার সামনে তুলে ধরার।
            </p>
            <p className="text-base sm:text-lg text-stone-800 leading-[1.5] text-justify">
              আমরা চাই, চাঁদপুরের সৌন্দর্য, সম্ভাবনা ও ঐতিহ্য হারিয়ে না গিয়ে পৌঁছে যাক নতুন প্রজন্মের কাছে এবং পরিচিত হোক সারা বাংলাদেশে।
            </p>
          </div>

          <div className="pt-5 border-t border-stone-300/80 space-y-1">
            <p className="font-serif font-bold text-xl text-emerald-900">Frame of Chandpur</p>
            <p className="text-base text-stone-700">
              একটি ফ্রেমে চাঁদপুরের প্রকৃতি, ঐতিহ্য, মানুষ ও জীবনের গল্প।
            </p>
            <p className="text-base font-bold text-stone-900 pt-1">
              আমাদের চোখে আমাদের চাঁদপুর।
            </p>
          </div>
        </div>
      </section>

      {/* যোগাযোগ ও অফিসিয়াল চ্যানেল */}
      <section className="bg-[#1b2b25] text-white rounded-3xl p-6 sm:p-10 border border-emerald-900/60 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <h3 className="font-serif font-bold text-2xl text-white">আমাদের সাথে যুক্ত থাকুন</h3>
            <p className="text-sm sm:text-base text-amber-300 font-medium">
              যেকোনো তথ্য, কনটেন্ট সাবমিশন বা অনুসন্ধানের জন্য সরাসরি আমাদের লিখুন
            </p>
            <a
              href="mailto:info.frameofchandpur@gmail.com"
              className="inline-flex items-center gap-2 text-sm text-amber-200 hover:text-white pt-1 transition-colors"
            >
              <Mail className="w-4 h-4 text-amber-300" />
              <span>info.frameofchandpur@gmail.com</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="https://web.facebook.com/frameofchandpur"
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              <Facebook className="w-4 h-4" />
              <span>Facebook Page</span>
            </a>
            <a
              href="mailto:info.frameofchandpur@gmail.com"
              className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-semibold text-sm transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              <Mail className="w-4 h-4" />
              <span>Email</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
