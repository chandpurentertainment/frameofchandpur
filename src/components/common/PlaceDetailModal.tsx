import React, { useState, useEffect } from 'react';
import { Place, ImageAttachment } from '../../types';
import { AdminPhotoPlaceholder } from './AdminPhotoPlaceholder';
import { VideoPlayerModal } from './VideoPlayerModal';
import { parseVideoUrl } from '../../utils/videoEmbed';
import { buildFullShareUrl, copyTextReliably } from '../../utils/router';
import {
  X,
  MapPin,
  Clock,
  Ticket,
  Navigation,
  CheckCircle2,
  Plus,
  Share2,
  Compass,
  Camera,
  FolderOpen,
  Eye,
  Calendar,
  FileText,
  ArrowLeft,
  Info,
  Play,
  Video
} from 'lucide-react';

interface PlaceDetailModalProps {
  place: Place | null;
  onClose: () => void;
  onAddToMap: (place: Place) => void;
}

export const PlaceDetailModal: React.FC<PlaceDetailModalProps> = ({
  place,
  onClose,
  onAddToMap,
}) => {
  const [activeGalleryImage, setActiveGalleryImage] = useState<ImageAttachment | null>(null);
  const [showVideoPlayer, setShowVideoPlayer] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setShowVideoPlayer(false);
  }, [place?.id]);

  // Lock body scroll and listen for Escape key when place detail is open
  useEffect(() => {
    if (place) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          if (showVideoPlayer) {
            setShowVideoPlayer(false);
          } else if (activeGalleryImage) {
            setActiveGalleryImage(null);
          } else {
            onClose();
          }
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = '';
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [place, activeGalleryImage, showVideoPlayer, onClose]);

  if (!place) return null;
  const parsedVideo = parseVideoUrl(place.videoUrl);

  const handleShare = async () => {
    const shareUrl = buildFullShareUrl('places', place.id);
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${place.titleBn} - ফ্রেম অব চাঁদপুর`,
          text: `${place.titleBn}: ${place.tagline || place.description}`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    const ok = await copyTextReliably(shareUrl);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const getCoverUrl = (): string | null => {
    if (place.coverImage && typeof place.coverImage === 'object' && place.coverImage.url) {
      return place.coverImage.url;
    }
    if (typeof place.coverImage === 'string' && place.coverImage) {
      return place.coverImage;
    }
    return null;
  };

  const coverUrl = getCoverUrl();
  const coverPhotographer =
    place.coverImage && typeof place.coverImage === 'object'
      ? place.coverImage.photographer
      : null;
  const coverSource =
    place.coverImage && typeof place.coverImage === 'object'
      ? place.coverImage.source
      : null;

  return (
    <div className="fixed inset-0 z-50 bg-[#FAF8F5] overflow-y-auto text-stone-900 animate-in fade-in duration-200">
      {/* 1. STICKY TOP APP BAR */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200/90 py-3.5 px-4 sm:px-8 shadow-xs flex items-center justify-between gap-4">
        <button
          onClick={onClose}
          className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-900 font-bold text-base sm:text-lg flex items-center gap-2 transition-all cursor-pointer shadow-xs shrink-0"
        >
          <ArrowLeft className="w-5 h-5 text-emerald-800" />
          <span>ফিরে যান</span>
        </button>

        <div className="hidden md:flex items-center gap-2 truncate max-w-lg">
          <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-sm font-bold shrink-0">
            {place.upazilaNameBn}
          </span>
          <span className="font-serif font-bold text-lg text-stone-900 truncate">
            {place.titleBn}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {parsedVideo && (
            <button
              onClick={() => setShowVideoPlayer(true)}
              className="px-3.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 transition-colors flex items-center gap-1.5 cursor-pointer font-bold text-sm sm:text-base shadow-xs"
            >
              <Play className="w-4 h-4 fill-stone-950" />
              <span>ভিডিও দেখুন</span>
            </button>
          )}

          <button
            onClick={handleShare}
            className="px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 transition-colors flex items-center gap-2 cursor-pointer font-bold text-base"
            title="লিংক কপি বা শেয়ার করুন"
          >
            <Share2 className="w-4 h-4 text-emerald-800" />
            <span className="hidden sm:inline">{copied ? 'কপি হয়েছে!' : 'শেয়ার'}</span>
          </button>

          <button
            onClick={() => onAddToMap(place)}
            className="px-4 py-2.5 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl font-bold text-base transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Plus className="w-5 h-5" />
            <span className="hidden sm:inline">পছন্দের তালিকায় সংরক্ষণ</span>
            <span className="sm:hidden">সংরক্ষণ</span>
          </button>

          <button
            onClick={onClose}
            className="p-2.5 rounded-xl bg-stone-100 hover:bg-rose-50 hover:text-rose-700 text-stone-600 transition-colors cursor-pointer"
            title="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* 2. MAJESTIC CINEMATIC HERO BANNER */}
      <div className="relative w-full bg-stone-950">
        {coverUrl ? (
          <div className="relative h-[360px] sm:h-[480px] lg:h-[580px] w-full max-w-7xl mx-auto overflow-hidden">
            <img
              src={coverUrl}
              alt={place.titleBn}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/45 to-stone-950/20" />

            {/* Real Photographer Badge */}
            {(coverPhotographer || coverSource) && (
              <div className="absolute top-5 left-5 bg-black/70 backdrop-blur-md px-3.5 py-1.5 rounded-xl text-sm text-stone-100 border border-white/15 z-20 flex items-center gap-2 shadow-lg">
                <Camera className="w-4 h-4 text-amber-300" />
                <span>আলোকচিত্রী: <strong>{coverPhotographer || 'প্রকৃত ক্যামেরা ফটোগ্রাফি'}</strong></span>
                {coverSource && <span className="text-stone-400">({coverSource})</span>}
              </div>
            )}

            {/* Title & Location Overlay */}
            <div className="absolute bottom-6 sm:bottom-12 left-4 sm:left-10 right-4 sm:right-10 text-white z-20 max-w-4xl space-y-2">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-900/85 backdrop-blur-xs text-sm sm:text-base text-amber-300 font-semibold border border-emerald-700/60 shadow-md">
                <MapPin className="w-4 h-4 text-amber-300" />
                <span>{place.upazilaNameBn}</span>
                <span>·</span>
                <span>{place.locationDescription}</span>
              </div>
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-serif font-bold text-white drop-shadow-md leading-tight">
                {place.titleBn}
              </h1>
              <p className="text-base sm:text-xl text-stone-200 font-light tracking-wide">
                {place.titleEn}
              </p>
              {place.tagline && (
                <p className="text-lg sm:text-2xl text-amber-200 font-medium pt-1">
                  {place.tagline}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="max-w-7xl mx-auto py-8 px-4">
            <AdminPhotoPlaceholder
              title={place.titleBn}
              categoryName={place.upazilaNameBn}
              locationName={place.locationDescription}
              aspectRatio="aspect-[16/9]"
              className="min-h-[280px]"
            />
          </div>
        )}
      </div>

      {/* 3. FULL ARTICLE CONTENT AREA (LARGE TYPOGRAPHY) */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-12">
        {/* Quick Info Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 bg-white p-6 sm:p-8 rounded-3xl border border-stone-200/90 shadow-xs">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0 shadow-inner">
              <Clock className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <p className="font-bold text-stone-500 text-sm sm:text-base uppercase tracking-wider">
                ভ্রমণের উপযুক্ত সময়
              </p>
              <p className="text-stone-900 font-bold text-xl sm:text-2xl">{place.bestTimeToVisit}</p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-800 flex items-center justify-center shrink-0 shadow-inner">
              <Ticket className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <p className="font-bold text-stone-500 text-sm sm:text-base uppercase tracking-wider">
                প্রবেশ ফি ও খরচ
              </p>
              <p className="text-stone-900 font-bold text-xl sm:text-2xl">{place.entryFee}</p>
            </div>
          </div>
        </div>

        {/* Video Watch Spotlight Box if videoUrl is set */}
        {parsedVideo && (
          <div className="bg-gradient-to-r from-[#13231c] via-[#182a24] to-[#13231c] rounded-3xl p-6 sm:p-8 border border-emerald-800/60 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-400 text-stone-950 flex items-center justify-center shrink-0 shadow-md">
                <Video className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  {parsedVideo.platform === 'youtube' ? 'YouTube ভিডিও ডকুমেন্টারি' : parsedVideo.platform === 'facebook' ? 'Facebook ভিডিও শোকেস' : 'ভিডিও গাইড'}
                </span>
                <h3 className="text-xl sm:text-2xl font-serif font-bold text-white">
                  {place.titleBn}-এর সরাসরি ভিডিও দেখুন
                </h3>
                <p className="text-sm sm:text-base text-amber-300 font-medium">
                  পাশের "ভিডিও দেখুন" বাটনে ক্লিক করে সরাসরি এই স্থানের বাস্তব ভিডিও উপভোগ করুন।
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowVideoPlayer(true)}
              className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-lg flex items-center justify-center gap-2.5 shadow-lg transition-all hover:scale-[1.02] cursor-pointer shrink-0"
            >
              <Play className="w-5 h-5 fill-stone-950" />
              <span>ভিডিও দেখুন</span>
            </button>
          </div>
        )}

        {/* Detailed Narrative Description with Extra Large Typography */}
        <article className="space-y-5 bg-white p-7 sm:p-10 rounded-3xl border border-stone-200/90 shadow-xs">
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 border-b border-stone-200 pb-3 flex items-center gap-3">
            <Info className="w-7 h-7 text-emerald-800" />
            <span>পূর্ণাঙ্গ স্থান পরিচিতি ও বিবরণ</span>
          </h2>
          <div className="text-xl sm:text-2xl text-stone-850 leading-[1.5] font-normal whitespace-pre-line space-y-2.5 text-justify">
            {place.description}
          </div>
        </article>

        {/* Historical Context if available */}
        {place.historicalContext && (
          <section className="space-y-4 bg-emerald-50/70 p-7 sm:p-10 rounded-3xl border border-emerald-200/80 shadow-xs">
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-emerald-950 flex items-center gap-3">
              <Compass className="w-7 h-7 text-emerald-800" />
              <span>ঐতিহাসিক পটভূমি ও প্রেক্ষাপট</span>
            </h2>
            <div className="text-xl sm:text-2xl text-stone-850 leading-[1.5] font-normal whitespace-pre-line text-justify">
              {place.historicalContext}
            </div>
          </section>
        )}

        {/* How to Reach / Commute Details */}
        <section className="space-y-4 bg-white p-7 sm:p-10 rounded-3xl border border-stone-200/90 shadow-xs">
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 flex items-center gap-3">
            <Navigation className="w-7 h-7 text-emerald-800" />
            <span>যাতায়াত মাধ্যম (কীভাবে পৌঁছাবেন)</span>
          </h2>
          <div className="text-xl sm:text-2xl text-stone-850 leading-[1.5] font-normal whitespace-pre-line text-justify">
            {place.howToGo}
          </div>
        </section>

        {/* Real Photo Gallery */}
        {place.galleryImages && place.galleryImages.length > 0 && (
          <section className="space-y-6 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-3">
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 flex items-center gap-3">
                <FolderOpen className="w-7 h-7 text-emerald-800" />
                <span>বাস্তব আলোকচিত্র গ্যালারি ({place.galleryImages.length} টি ছবি)</span>
              </h2>
              <span className="text-sm font-bold text-emerald-900 bg-emerald-100 px-3.5 py-1 rounded-full border border-emerald-200 w-fit">
                ১০০% আসল ছবি (কোনো AI কাল্পনিক দৃশ্য নয়)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
              {place.galleryImages.map((img: ImageAttachment | string, idx: number) => {
                const url = typeof img === 'string' ? img : img.url;
                const fileName = typeof img === 'string' ? `ছবি #${idx + 1}` : img.fileName;
                const photographer = typeof img === 'string' ? undefined : img.photographer;
                const uploadDate = typeof img === 'string' ? undefined : img.uploadDate;

                const attachment: ImageAttachment = typeof img === 'string'
                  ? { id: `img-${idx}`, url: img, fileName, uploadDate: '' }
                  : img;

                return (
                  <div
                    key={attachment.id || idx}
                    onClick={() => setActiveGalleryImage(attachment)}
                    className="group relative aspect-[16/10] rounded-2xl overflow-hidden border border-stone-300 bg-black cursor-pointer shadow-xs hover:shadow-xl transition-all"
                  >
                    <img
                      src={url}
                      alt={fileName}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/35 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                      <span className="p-3.5 rounded-full bg-white/95 text-stone-900 shadow-md">
                        <Eye className="w-6 h-6" />
                      </span>
                    </div>
                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent p-3.5 text-white">
                      <p className="text-base font-bold truncate">{fileName}</p>
                      {photographer && (
                        <p className="text-xs sm:text-sm text-stone-300 truncate">ছবি: {photographer}</p>
                      )}
                      {uploadDate && (
                        <p className="text-[11px] text-stone-400">{uploadDate}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Tips and Warnings */}
        {place.tips && place.tips.length > 0 && (
          <section className="space-y-5 bg-amber-50/70 p-7 sm:p-10 rounded-3xl border border-amber-200/90 shadow-xs">
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 flex items-center gap-3">
              <CheckCircle2 className="w-7 h-7 text-emerald-700" />
              <span>ভ্রমণ টিপস ও প্রয়োজনীয় সতর্কতা</span>
            </h2>
            <ul className="space-y-2.5 text-xl sm:text-2xl text-stone-850 leading-[1.5] text-justify">
              {place.tips.map((tip, idx) => (
                <li key={idx} className="flex items-start gap-4">
                  <span className="w-3.5 h-3.5 rounded-full bg-emerald-700 shrink-0 mt-2.5" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Bottom Actions Card */}
        <div className="p-8 sm:p-10 bg-white rounded-3xl border border-stone-200/90 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-5">
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-900 font-bold text-lg sm:text-xl flex items-center justify-center gap-2.5 transition-all cursor-pointer shadow-xs"
          >
            <ArrowLeft className="w-5 h-5 text-emerald-800" />
            <span>সকল দর্শনীয় স্থানে ফিরে যান</span>
          </button>

          <button
            onClick={() => onAddToMap(place)}
            className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-emerald-900 hover:bg-emerald-950 text-white font-bold text-lg sm:text-xl transition-all flex items-center justify-center gap-2.5 shadow-md cursor-pointer"
          >
            <Plus className="w-5 h-5" />
            <span>পছন্দের তালিকায় সংরক্ষণ করুন</span>
          </button>
        </div>
      </main>

      {/* Lightbox Modal for High-Resolution Gallery Photo View */}
      {activeGalleryImage && (
        <div
          className="fixed inset-0 z-60 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setActiveGalleryImage(null)}
        >
          <div
            className="relative max-w-5xl w-full bg-stone-950 rounded-2xl overflow-hidden border border-stone-800 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setActiveGalleryImage(null)}
              className="absolute top-4 right-4 p-2.5 rounded-full bg-black/70 text-white hover:bg-black/90 z-20 transition-colors"
              title="বন্ধ করুন"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="max-h-[78vh] flex items-center justify-center bg-black">
              <img
                src={activeGalleryImage.url}
                alt={activeGalleryImage.fileName}
                className="max-h-[78vh] w-auto max-w-full object-contain"
              />
            </div>

            {/* Metadata Footer */}
            <div className="p-5 bg-stone-900 text-stone-300 text-sm flex flex-wrap items-center justify-between gap-4 border-t border-stone-800">
              <div className="space-y-1">
                <p className="font-bold text-white text-base">{activeGalleryImage.fileName}</p>
                <div className="flex items-center gap-4 text-stone-400 text-xs">
                  {activeGalleryImage.photographer && (
                    <span className="flex items-center gap-1.5 text-stone-200">
                      <Camera className="w-4 h-4 text-amber-400" />
                      <span>{activeGalleryImage.photographer}</span>
                    </span>
                  )}
                  {activeGalleryImage.uploadDate && (
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4" />
                      <span>{activeGalleryImage.uploadDate}</span>
                    </span>
                  )}
                  {activeGalleryImage.fileSize && (
                    <span className="flex items-center gap-1.5">
                      <FileText className="w-4 h-4" />
                      <span>{activeGalleryImage.fileSize}</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="text-xs text-stone-400">
                ফ্রেম অব চাঁদপুর • প্রামাণ্য ফটোগ্রাফি
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Embedded YouTube / Facebook Video Player Modal */}
      <VideoPlayerModal
        isOpen={showVideoPlayer}
        videoUrl={place.videoUrl}
        title={place.titleBn}
        subtitle={`${place.upazilaNameBn} · ${place.locationDescription}`}
        onClose={() => setShowVideoPlayer(false)}
      />
    </div>
  );
};
