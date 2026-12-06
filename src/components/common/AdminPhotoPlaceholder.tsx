import React from 'react';
import { Camera, MapPin, Clock } from 'lucide-react';

interface AdminPhotoPlaceholderProps {
  title?: string;
  categoryName?: string;
  locationName?: string;
  className?: string;
  aspectRatio?: 'aspect-[16/10]' | 'aspect-square' | 'aspect-[4/3]' | 'aspect-video' | 'aspect-[16/9]';
}

export const AdminPhotoPlaceholder: React.FC<AdminPhotoPlaceholderProps> = ({
  title,
  categoryName,
  locationName,
  className = '',
  aspectRatio = 'aspect-[16/10]'
}) => {
  return (
    <div
      className={`relative w-full ${aspectRatio} bg-stone-900 text-stone-300 overflow-hidden flex flex-col justify-between p-4 sm:p-5 border border-stone-800 select-none ${className}`}
    >
      {/* Subtle cartographic grid lines */}
      <div
        className="absolute inset-0 opacity-10 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(#a8a29e 0.75px, transparent 0.75px)',
          backgroundSize: '16px 16px'
        }}
      />

      {/* Top Bar: Category or Place Type */}
      <div className="relative z-10 flex items-center justify-between text-xs text-stone-400">
        {categoryName ? (
          <span className="px-2 py-0.5 rounded bg-stone-800 text-stone-300 text-[11px] font-medium">
            {categoryName}
          </span>
        ) : (
          <span />
        )}
        <span className="text-[10px] tracking-wider uppercase text-stone-400">
          Frame Of Chandpur
        </span>
      </div>

      {/* Center Message: Photo coming soon */}
      <div className="relative z-10 my-auto text-center space-y-2 py-2">
        <div className="w-10 h-10 rounded-xl bg-stone-800/90 border border-stone-700 flex items-center justify-center mx-auto text-stone-400 shadow-sm">
          <Camera className="w-5 h-5 text-stone-300" />
        </div>
        
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-800/90 border border-stone-700 text-stone-200 text-xs font-semibold tracking-wide shadow-sm">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>Photo coming soon</span>
            <span className="text-stone-400">·</span>
            <span className="text-stone-300 font-normal">ছবি শীঘ্রই আসছে</span>
          </div>

          {title && (
            <p className="text-xs sm:text-sm font-semibold text-stone-200 mt-1">
              {title}
            </p>
          )}
        </div>
      </div>

      {/* Bottom Bar: Location note if provided */}
      <div className="relative z-10 flex items-center justify-between pt-2 border-t border-stone-800/80 text-[11px] text-stone-400">
        <div className="flex items-center gap-1.5 truncate max-w-[80%]">
          {locationName ? (
            <>
              <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
              <span className="truncate text-stone-400">{locationName}</span>
            </>
          ) : (
            <span className="text-stone-400">অ্যাডমিন-অনুমোদিত আসল ছবি সাপেক্ষ</span>
          )}
        </div>
        <span className="text-[10px] text-stone-400">অফিসিয়াল আর্কাইভ</span>
      </div>
    </div>
  );
};
