import React, { useState } from 'react';
import { PageId } from '../../types';
import { buildRoutePath } from '../../utils/router';
import { BrandLogo } from '../common/BrandLogo';
import {
  Menu,
  X,
  MapPin,
  Compass,
  UtensilsCrossed,
  Camera,
  Briefcase,
  ShoppingBag,
  Info,
  Sparkles,
  Gift,
  Calendar,
  BookOpen,
  PhoneCall,
  Map
} from 'lucide-react';

interface HeaderProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  mobileMenuOpen?: boolean;
  onToggleMobileMenu?: () => void;
  quizMenuEnabled?: boolean;
}

interface NavItem {
  id: PageId;
  labelBn: string;
  labelEn: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

const BASE_NAV_ITEMS: NavItem[] = [
  { id: 'home', labelBn: 'হোম', labelEn: 'Home', icon: Compass },
  { id: 'amar-chandpur', labelBn: 'আমার চাঁদপুর', labelEn: 'ঘুরে দেখা চাঁদপুর ট্রাভেল কার্ড', icon: Map },
  { id: 'places', labelBn: 'দর্শনীয় স্থান', labelEn: 'Places', icon: MapPin },
  { id: 'food', labelBn: 'চাঁদপুরের বিখ্যাত খাবার', labelEn: 'Famous Food', icon: UtensilsCrossed },
  { id: 'events', labelBn: "ইভেন্ট'স", labelEn: 'Events', icon: Calendar },
  { id: 'blog', labelBn: 'ব্লগ', labelEn: 'Blog', icon: BookOpen },
  { id: 'emergency', labelBn: 'চাঁদপুর জরুরী সেবা', labelEn: 'Emergency', icon: PhoneCall },
  { id: 'photography', labelBn: 'ফটোগ্রাফি', labelEn: 'Photography', icon: Camera },
  { id: 'business', labelBn: 'বিজনেস প্রোমোশন', labelEn: 'Promotion', icon: Briefcase },
  { id: 'frame-store', labelBn: 'Frame Store', labelEn: 'Store', icon: ShoppingBag, badge: 'স্টোর' },
];

export const Header: React.FC<HeaderProps> = ({
  currentPage,
  onNavigate,
  mobileMenuOpen: externalMobileMenuOpen,
  onToggleMobileMenu,
  quizMenuEnabled = false,
}) => {
  const navItems = React.useMemo(() => {
    if (!quizMenuEnabled) return BASE_NAV_ITEMS;
    const quizItem: NavItem = {
      id: 'quiz',
      labelBn: 'কুইজ',
      labelEn: 'Quiz',
      icon: Gift,
      badge: 'গিফট',
    };
    return [...BASE_NAV_ITEMS, quizItem];
  }, [quizMenuEnabled]);

  const [internalMobileMenuOpen, setInternalMobileMenuOpen] = useState(false);
  const isMobileMenuOpen = externalMobileMenuOpen !== undefined ? externalMobileMenuOpen : internalMobileMenuOpen;
  const toggleMobileMenu = () => {
    if (onToggleMobileMenu) {
      onToggleMobileMenu();
    } else {
      setInternalMobileMenuOpen(!internalMobileMenuOpen);
    }
  };
  const closeMobileMenu = () => {
    if (onToggleMobileMenu && externalMobileMenuOpen) {
      onToggleMobileMenu();
    } else {
      setInternalMobileMenuOpen(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200/70 shadow-xs transition-all">
        {/* Dynamic Top Multicolor River Gradient Ribbon */}
        <div className="h-1.5 w-full bg-gradient-to-r from-emerald-600 via-teal-400 via-amber-400 via-cyan-400 to-emerald-600 animate-gradient-shift shadow-xs" />

        {/* Main Header Container */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          {/* Top Brand Row */}
          <div className="flex items-center justify-between xl:justify-center py-2.5 sm:py-3 min-h-[72px] xl:min-h-[80px]">
            {/* Animated Brand Logo */}
            <a
              href={buildRoutePath('home')}
              onClick={(e) => {
                e.preventDefault();
                onNavigate('home');
              }}
              className="focus:outline-none group cursor-pointer"
            >
              <BrandLogo variant="header" />
            </a>

            {/* Mobile Controls */}
            <div className="flex items-center gap-2 xl:hidden">
              <button
                onClick={toggleMobileMenu}
                aria-label="মেনু খুলুন"
                className="p-2 text-stone-800 hover:bg-stone-100 rounded-lg transition-colors"
              >
                {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>

          {/* Desktop Centered & Justified Delta Hero Aurora Navigation Bar */}
          <nav
            aria-label="প্রধান নেভিগেশন"
            className="hidden xl:flex relative overflow-hidden flex-wrap items-center justify-center gap-1.5 mb-2 p-1.5 rounded-2xl bg-delta-hero-nav border border-emerald-400/30 shadow-lg shadow-emerald-950/35"
          >
            {/* Subtle River Confluence Lines Matching Hero Background */}
            <svg
              aria-hidden="true"
              className="absolute inset-0 w-full h-full opacity-35 pointer-events-none"
              viewBox="0 0 1000 120"
              preserveAspectRatio="none"
            >
              <path d="M-30,25 Q320,65 500,60 T1030,95" fill="none" stroke="#2dd4bf" strokeWidth="2.5" opacity="0.7" />
              <path d="M500,0 Q510,55 500,60 T490,120" fill="none" stroke="#38bdf8" strokeWidth="3" opacity="0.55" />
              <path d="M1030,50 Q760,55 500,60" fill="none" stroke="#f59e0b" strokeWidth="2" opacity="0.5" />
              <circle cx="500" cy="60" r="85" fill="none" stroke="#10b981" strokeWidth="0.9" strokeDasharray="3 3" opacity="0.45" />
            </svg>

            {navItems.map((item) => {
              const isActive = currentPage === item.id;
              const isEmergency = item.id === 'emergency';

              return (
                <a
                  key={item.id}
                  href={buildRoutePath(item.id)}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(item.id);
                  }}
                  className={`relative z-10 flex-auto justify-center px-3.5 py-2.5 text-[17px] 2xl:text-[18px] font-extrabold leading-tight rounded-xl transition-all duration-300 flex items-center gap-1.5 whitespace-nowrap cursor-pointer text-center hover:-translate-y-0.5 hover:shadow-md hover:shadow-emerald-950/40 hover:brightness-110 ${
                    isActive
                      ? 'bg-delta-hero-active shine-effect text-amber-300 border-2 border-amber-300 shadow-md shadow-emerald-950/45'
                      : 'bg-delta-hero-item text-white hover:text-amber-200 border border-emerald-400/25 hover:border-amber-300/50'
                  }`}
                >
                  {isEmergency && <PhoneCall className="w-4 h-4 text-amber-300 shrink-0 animate-pulse" />}
                  <span>{item.labelBn}</span>
                  {item.badge && (
                    <span className="text-[11px] font-extrabold bg-amber-400 text-stone-950 px-2 py-0.5 rounded-full shadow-2xs">
                      {item.badge}
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute bottom-0.5 left-4 right-4 h-0.5 rounded-full bg-amber-300" />
                  )}
                </a>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Mobile Drawer Navigation */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 xl:hidden flex flex-col justify-end">
          <div
            className="fixed inset-0 bg-stone-950/60 backdrop-blur-sm transition-opacity"
            onClick={closeMobileMenu}
          />
          <div className="relative bg-[#FAF8F5] border-t border-stone-200 rounded-t-2xl shadow-2xl p-5 max-h-[85vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-900 text-amber-300 flex items-center justify-center font-bold text-xs">
                  FC
                </div>
                <div>
                  <h3 className="font-semibold text-stone-900 text-sm">ফ্রেম অব চাঁদপুর</h3>
                  <p className="text-[10px] text-stone-500">মূল নেভিগেশন মেনু</p>
                </div>
              </div>
              <button
                onClick={closeMobileMenu}
                className="p-1.5 rounded-lg bg-stone-100 text-stone-600 hover:text-stone-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentPage === item.id;

                return (
                  <a
                    key={item.id}
                    href={buildRoutePath(item.id)}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(item.id);
                      closeMobileMenu();
                    }}
                    className={`flex items-center justify-between p-3 rounded-xl text-left transition-all duration-300 border ${
                      isActive
                        ? 'bg-delta-hero-active shine-effect text-amber-300 font-bold border-amber-300 shadow-sm'
                        : 'bg-delta-hero-item hover:brightness-115 text-white border-emerald-400/30'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${isActive ? 'bg-emerald-950/70 text-amber-300' : 'bg-emerald-950/55 text-amber-200'}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-lg font-extrabold leading-snug">{item.labelBn}</p>
                        <p className={`text-xs ${isActive ? 'text-amber-200' : 'text-emerald-100/85'}`}>
                          {item.labelEn}
                        </p>
                      </div>
                    </div>
                    {item.badge && (
                      <span className="text-[10px] bg-amber-400 text-stone-950 px-2 py-0.5 rounded-full font-extrabold">
                        {item.badge}
                      </span>
                    )}
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
