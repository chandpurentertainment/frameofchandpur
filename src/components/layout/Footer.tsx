import React from 'react';
import { PageId } from '../../types';
import { buildRoutePath } from '../../utils/router';
import { BrandLogo } from '../common/BrandLogo';
import { MapPin, Facebook, Mail, Heart, ShieldCheck, Gift } from 'lucide-react';

interface FooterProps {
  onNavigate: (page: PageId) => void;
  quizMenuEnabled?: boolean;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, quizMenuEnabled = false }) => {
  return (
    <footer className="bg-stone-900 text-stone-300 pt-16 pb-24 xl:pb-12 border-t border-stone-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-stone-800 items-center">
          {/* Brand Info */}
          <div className="lg:col-span-5 space-y-4">
            <a
              href={buildRoutePath('home')}
              onClick={(e) => {
                e.preventDefault();
                onNavigate('home');
              }}
              className="inline-block group focus:outline-none cursor-pointer"
            >
              <BrandLogo variant="footer" />
            </a>

            <p className="text-base text-stone-300 leading-[1.48] max-w-md text-justify">
              চাঁদপুরের পর্যটন আকর্ষণ, মেঘনার নদীকূল, রূপালি ইলিশের ঐতিহ্য, প্রত্নতত্ত্ব এবং লোকজীবনের গল্প তুলে ধরার ডিজিটাল প্ল্যাটফর্ম। একটি ফেসবুক-ভিত্তিক ভিজ্যুয়াল উদ্যোগ থেকে আজ চাঁদপুরের সর্ববৃহৎ ডিজিটাল ব্র্যান্ড।
            </p>

            <div className="flex items-center gap-2 text-sm text-stone-400">
              <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>চাঁদপুর সদর, চট্টগ্রাম বিভাগ, বাংলাদেশ</span>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <a
                href="https://web.facebook.com/frameofchandpur"
                target="_blank"
                rel="noreferrer"
                className="w-10 h-10 rounded-xl bg-stone-800 hover:bg-emerald-700 text-stone-300 hover:text-white flex items-center justify-center transition-colors"
                title="ফেসবুক পেজে যুক্ত হন"
              >
                <Facebook className="w-5 h-5" />
              </a>
              <a
                href="mailto:info.frameofchandpur@gmail.com"
                className="w-10 h-10 rounded-xl bg-stone-800 hover:bg-emerald-700 text-stone-300 hover:text-white flex items-center justify-center transition-colors"
                title="ইমেইল করুন: info.frameofchandpur@gmail.com"
              >
                <Mail className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Center Animated "আমাদের সম্পর্কে" Menu */}
          <div className="md:col-span-2 lg:col-span-4 flex flex-col items-center justify-center text-center py-4 lg:py-0">
            <a
              href={buildRoutePath('about')}
              onClick={(e) => {
                e.preventDefault();
                onNavigate('about');
              }}
              className="group inline-flex flex-col items-center gap-3 px-6 py-5 rounded-3xl bg-delta-hero-item border border-emerald-700/45 hover:border-amber-300/70 shadow-lg transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
              aria-label="আমাদের সম্পর্কে"
            >
              <div className="relative w-16 h-16 flex items-center justify-center motion-safe:animate-float-gentle">
                {/* Rotating dashed orbital ring */}
                <svg
                  viewBox="0 0 64 64"
                  className="absolute inset-0 w-full h-full text-amber-300/70 motion-safe:animate-[spin_16s_linear_infinite]"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="32"
                    cy="32"
                    r="29"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeDasharray="6 5"
                  />
                </svg>

                {/* Core Viewfinder + River Horizon Emblem */}
                <div className="w-12 h-12 rounded-2xl bg-stone-950/75 border border-emerald-400/40 flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
                  <svg
                    viewBox="0 0 36 36"
                    className="w-7 h-7"
                    fill="none"
                    aria-hidden="true"
                  >
                    {/* Viewfinder Frame Corners */}
                    <path
                      d="M5 12V7.5C5 6.12 6.12 5 7.5 5H12M24 5H28.5C29.88 5 31 6.12 31 7.5V12M31 24V28.5C31 29.88 29.88 31 28.5 31H24M12 31H7.5C6.12 31 5 29.88 5 28.5V24"
                      stroke="#FCD34D"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    {/* Aperture Circle */}
                    <circle
                      cx="18"
                      cy="16"
                      r="5.2"
                      stroke="#6EE7B7"
                      strokeWidth="2"
                      className="origin-center group-hover:scale-110 transition-transform duration-200"
                    />
                    {/* Padma-Meghna River Wave */}
                    <path
                      d="M9 24.5C11.5 22.8 14 22.8 16.5 24.5C19 26.2 21.5 26.2 24 24.5C25.2 23.7 26.2 23.5 27 23.6"
                      stroke="#38BDF8"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>

              <div className="space-y-0.5">
                <span className="block text-lg font-bold text-white group-hover:text-amber-300 transition-colors whitespace-nowrap">
                  আমাদের সম্পর্কে
                </span>
                <span className="block text-xs text-emerald-200/85 whitespace-nowrap">
                  আমাদের চোখে আমাদের চাঁদপুর
                </span>
              </div>
            </a>
          </div>

          {/* Lifestyle & Brand */}
          <div className="lg:col-span-3 space-y-4">
            <h4 className="text-white text-base sm:text-lg font-bold tracking-wider uppercase">মিডিয়া ও স্টোর</h4>
            <ul className="space-y-3 text-base">
              <li>
                <a
                  href={buildRoutePath('amar-chandpur')}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('amar-chandpur');
                  }}
                  className="hover:text-emerald-400 transition-colors font-medium text-emerald-300 cursor-pointer"
                >
                  আমার চাঁদপুর (৮ উপজেলা)
                </a>
              </li>
              <li>
                <a
                  href={buildRoutePath('places')}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('places');
                  }}
                  className="hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  দর্শনীয় স্থান
                </a>
              </li>
              <li>
                <a
                  href={buildRoutePath('food')}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('food');
                  }}
                  className="hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  চাঁদপুরের বিখ্যাত খাবার
                </a>
              </li>
              <li>
                <a
                  href={buildRoutePath('blog')}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('blog');
                  }}
                  className="hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  ব্লগ
                </a>
              </li>
              <li>
                <a
                  href={buildRoutePath('frame-store')}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('frame-store');
                  }}
                  className="hover:text-emerald-400 transition-colors font-medium text-amber-300 cursor-pointer"
                >
                  Frame Store
                </a>
              </li>
              {quizMenuEnabled && (
                <li>
                  <a
                    href={buildRoutePath('quiz')}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('quiz');
                    }}
                    className="hover:text-emerald-400 transition-colors font-medium text-emerald-300 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Gift className="w-4 h-4 text-amber-400" />
                    <span>কুইজ (গিফট জিতুন)</span>
                  </a>
                </li>
              )}
              <li className="pt-1">
                <a
                  href={buildRoutePath('admin')}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('admin');
                  }}
                  className="text-amber-400 hover:text-amber-300 transition-colors font-medium flex items-center gap-2 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  <span>Admin LogIn</span>
                  <span className="text-xs bg-amber-950 text-amber-300 px-2 py-0.5 rounded border border-amber-800">
                    লগইন
                  </span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Credits */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-stone-400">
          <p>
            © {new Date().getFullYear()} Frame Of Chandpur • ফ্রেম অব চাঁদপুর। সর্বস্বত্ব সংরক্ষিত।
          </p>
          <div className="flex items-center gap-1.5 text-stone-300">
            <span>নদী ও ঐতিহ্যের ভালোবাসায় নির্মিত</span>
            <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
            <span>চাঁদপুরবাসীর জন্য</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
