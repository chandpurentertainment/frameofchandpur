import React, { useEffect } from 'react';
import { X, Play, ExternalLink, Video } from 'lucide-react';
import { parseVideoUrl } from '../../utils/videoEmbed';

interface VideoPlayerModalProps {
  isOpen: boolean;
  videoUrl?: string | null;
  title: string;
  subtitle?: string;
  onClose: () => void;
}

export const VideoPlayerModal: React.FC<VideoPlayerModalProps> = ({
  isOpen,
  videoUrl,
  title,
  subtitle,
  onClose,
}) => {
  const parsed = parseVideoUrl(videoUrl);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !parsed) return null;

  const platformLabel =
    parsed.platform === 'youtube'
      ? 'YouTube ভিডিও'
      : parsed.platform === 'facebook'
      ? 'Facebook ভিডিও'
      : 'ভিডিও প্লেয়ার';

  return (
    <div
      className="fixed inset-0 z-70 bg-stone-950/92 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className={`bg-stone-900 rounded-3xl w-full overflow-hidden shadow-2xl border border-stone-800 ${
          parsed.isVertical ? 'max-w-md' : 'max-w-4xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 flex items-center justify-between gap-3 border-b border-stone-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-stone-950 flex items-center justify-center shrink-0 shadow">
              <Play className="w-5 h-5 fill-stone-950 ml-0.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-900 text-amber-300 border border-emerald-700/60">
                  {platformLabel}
                </span>
                {subtitle && (
                  <span className="text-xs text-stone-400 truncate hidden sm:inline">
                    {subtitle}
                  </span>
                )}
              </div>
              <h3 className="font-serif font-bold text-base sm:text-xl text-white truncate mt-0.5">
                {title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white transition-colors cursor-pointer shrink-0"
            title="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Video Frame */}
        <div
          className={`relative bg-black w-full ${
            parsed.isVertical ? 'aspect-[9/16] max-h-[70vh]' : 'aspect-video'
          }`}
        >
          {parsed.platform === 'direct' ? (
            <video
              src={parsed.embedUrl}
              controls
              autoPlay
              playsInline
              className="w-full h-full object-contain"
            />
          ) : (
            <iframe
              src={parsed.embedUrl}
              title={title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="w-full h-full border-0"
            />
          )}
        </div>

        {/* Footer with Direct Link fallback */}
        <div className="p-4 bg-stone-900 text-xs sm:text-sm text-stone-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-stone-800">
          <div className="flex items-center gap-2 text-stone-300">
            <Video className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              ভিডিও চালু হতে সমস্যা হলে সরাসরি{' '}
              <a
                href={parsed.originalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber-300 hover:text-amber-200 underline font-bold inline-flex items-center gap-1"
              >
                <span>মূল লিংকে দেখুন</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-white rounded-xl font-bold text-xs sm:text-sm cursor-pointer self-end sm:self-auto"
          >
            বন্ধ করুন
          </button>
        </div>
      </div>
    </div>
  );
};
