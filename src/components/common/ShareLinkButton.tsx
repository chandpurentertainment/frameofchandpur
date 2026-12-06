import React, { useState } from 'react';
import { Share2, Check, Link2 } from 'lucide-react';
import { copyTextReliably } from '../../utils/router';

interface ShareLinkButtonProps {
  url: string;
  title: string;
  text?: string;
  variant?: 'pill' | 'icon' | 'compact';
  className?: string;
  label?: string;
}

export const ShareLinkButton: React.FC<ShareLinkButtonProps> = ({
  url,
  title,
  text,
  variant = 'pill',
  className = '',
  label = 'লিংক শেয়ার',
}) => {
  const [copied, setCopied] = useState(false);

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text: text || title,
          url,
        });
        return;
      } catch {
        // User dismissed share sheet or share unavailable; fall back to copy
      }
    }

    const ok = await copyTextReliably(url);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={handleShare}
        title={copied ? 'লিংক কপি হয়েছে!' : `${label}: ${url}`}
        aria-label={label}
        className={`p-2.5 rounded-xl transition-colors cursor-pointer flex items-center justify-center ${
          copied
            ? 'bg-emerald-900 text-amber-300'
            : 'bg-stone-100 hover:bg-emerald-50 text-stone-700 hover:text-emerald-900'
        } ${className}`}
      >
        {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
      </button>
    );
  }

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={handleShare}
        title={url}
        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 border ${
          copied
            ? 'bg-emerald-900 text-amber-300 border-emerald-800'
            : 'bg-white hover:bg-emerald-50 text-emerald-900 border-stone-200 hover:border-emerald-300 shadow-2xs'
        } ${className}`}
      >
        {copied ? (
          <>
            <Check className="w-3.5 h-3.5" />
            <span>লিংক কপি হয়েছে!</span>
          </>
        ) : (
          <>
            <Link2 className="w-3.5 h-3.5" />
            <span>{label}</span>
          </>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      title={url}
      className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 border ${
        copied
          ? 'bg-emerald-900 text-amber-300 border-emerald-800 shadow-sm'
          : 'bg-white hover:bg-emerald-50 text-stone-800 hover:text-emerald-950 border-stone-200 hover:border-emerald-300 shadow-xs'
      } ${className}`}
    >
      {copied ? (
        <>
          <Check className="w-4 h-4 text-amber-300" />
          <span>লিংক কপি হয়েছে!</span>
        </>
      ) : (
        <>
          <Share2 className="w-4 h-4 text-emerald-800" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
};
