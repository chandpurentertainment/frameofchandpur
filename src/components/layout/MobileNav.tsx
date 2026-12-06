import React from 'react';
import { PageId } from '../../types';
import { buildRoutePath } from '../../utils/router';
import { Compass, MapPin, UtensilsCrossed, ShoppingBag, PhoneCall, Menu } from 'lucide-react';

interface MobileNavProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  onOpenMoreMenu: () => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  currentPage,
  onNavigate,
  onOpenMoreMenu
}) => {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200/90 py-1.5 px-2 xl:hidden">
      <div className="flex items-center justify-around max-w-md mx-auto">
        <a
          href={buildRoutePath('home')}
          onClick={(e) => {
            e.preventDefault();
            onNavigate('home');
          }}
          className={`flex flex-col items-center py-1 px-1.5 rounded-lg transition-colors ${
            currentPage === 'home' ? 'text-emerald-900 font-semibold' : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          <Compass className="w-5 h-5" />
          <span className="text-xs font-medium mt-0.5">হোম</span>
        </a>

        <a
          href={buildRoutePath('places')}
          onClick={(e) => {
            e.preventDefault();
            onNavigate('places');
          }}
          className={`flex flex-col items-center py-1 px-1.5 rounded-lg transition-colors ${
            currentPage === 'places' ? 'text-emerald-900 font-semibold' : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          <MapPin className="w-5 h-5" />
          <span className="text-xs font-medium mt-0.5">স্থান</span>
        </a>

        <a
          href={buildRoutePath('food')}
          onClick={(e) => {
            e.preventDefault();
            onNavigate('food');
          }}
          className={`flex flex-col items-center py-1 px-1.5 rounded-lg transition-colors ${
            currentPage === 'food' ? 'text-emerald-900 font-semibold' : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          <UtensilsCrossed className="w-5 h-5" />
          <span className="text-xs font-medium mt-0.5">বিখ্যাত খাবার</span>
        </a>

        <a
          href={buildRoutePath('frame-store')}
          onClick={(e) => {
            e.preventDefault();
            onNavigate('frame-store');
          }}
          className={`flex flex-col items-center py-1 px-1.5 rounded-lg transition-colors ${
            currentPage === 'frame-store' ? 'text-emerald-900 font-semibold' : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          <ShoppingBag className="w-5 h-5" />
          <span className="text-xs font-medium mt-0.5">Store</span>
        </a>

        <a
          href={buildRoutePath('emergency')}
          onClick={(e) => {
            e.preventDefault();
            onNavigate('emergency');
          }}
          className={`flex flex-col items-center py-1 px-1.5 rounded-lg transition-colors ${
            currentPage === 'emergency'
              ? 'text-rose-700 font-semibold'
              : 'text-stone-500 hover:text-rose-700'
          }`}
        >
          <PhoneCall className="w-5 h-5" />
          <span className="text-xs font-medium mt-0.5">জরুরী সেবা</span>
        </a>

        <button
          onClick={onOpenMoreMenu}
          className="flex flex-col items-center py-1 px-1.5 rounded-lg text-stone-500 hover:text-stone-800 transition-colors"
        >
          <Menu className="w-5 h-5" />
          <span className="text-xs font-medium mt-0.5">মেনু</span>
        </button>
      </div>
    </div>
  );
};
