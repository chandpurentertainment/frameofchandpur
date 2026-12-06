import React, { useState, useMemo, useEffect } from 'react';
import { LocalEvent } from '../types';
import { EVENTS_DATA } from '../data/mockData';
import { AdminPhotoPlaceholder } from '../components/common/AdminPhotoPlaceholder';
import { ShareLinkButton } from '../components/common/ShareLinkButton';
import { VideoPlayerModal } from '../components/common/VideoPlayerModal';
import { buildFullShareUrl } from '../utils/router';
import { parseVideoUrl } from '../utils/videoEmbed';
import {
  Calendar,
  Clock,
  MapPin,
  Check,
  Users,
  Sparkles,
  Play,
  Images,
  Search,
  ArrowLeft,
  X,
  Phone,
  Ticket,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';

interface EventsPageProps {
  events?: LocalEvent[];
  initialEventId?: string;
  onSelectEventId?: (eventId?: string) => void;
}

const CATEGORY_LABELS: Record<LocalEvent['category'], string> = {
  festival: 'উৎসব',
  cultural: 'সাংস্কৃতিক',
  fair: 'মেলা ও প্রদর্শনী',
  photography: 'আলোকচিত্র',
  sports: 'খেলাধুলা ও বাইচ',
};

function getAllEventImages(event: LocalEvent): string[] {
  const list: string[] = [];
  if (event.coverImage) list.push(event.coverImage);
  if (Array.isArray(event.galleryImages)) {
    for (const img of event.galleryImages) {
      if (img && !list.includes(img)) {
        list.push(img);
      }
    }
  }
  return list;
}

export const EventsPage: React.FC<EventsPageProps> = ({
  events,
  initialEventId,
  onSelectEventId,
}) => {
  const allEvents = events ?? EVENTS_DATA;

  const [searchQuery, setSearchQuery] = useState('');
  const [savedEvents, setSavedEvents] = useState<string[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<LocalEvent | null>(() =>
    initialEventId ? allEvents.find((e) => e.id === initialEventId) || null : null
  );
  const [activeVideoEvent, setActiveVideoEvent] = useState<LocalEvent | null>(null);
  const [lightboxState, setLightboxState] = useState<{ images: string[]; index: number } | null>(null);

  useEffect(() => {
    if (initialEventId) {
      const matched = allEvents.find((e) => e.id === initialEventId) || null;
      setSelectedEvent(matched);
    } else {
      setSelectedEvent(null);
    }
  }, [initialEventId, allEvents]);

  const openEventDetail = (event: LocalEvent) => {
    setSelectedEvent(event);
    onSelectEventId?.(event.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeEventDetail = () => {
    setSelectedEvent(null);
    onSelectEventId?.(undefined);
  };

  const toggleSaveEvent = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setSavedEvents((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredEvents = useMemo(() => {
    return allEvents.filter((event) => {
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${event.titleBn} ${event.titleEn} ${event.venueBn} ${event.organizer} ${event.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allEvents, searchQuery]);

  // FULL-PAGE DETAIL VIEW FOR AN EVENT
  if (selectedEvent) {
    const photos = getAllEventImages(selectedEvent);
    const parsedVideo = parseVideoUrl(selectedEvent.videoUrl);

    return (
      <div className="min-h-screen bg-[#FAF8F5]">
        {/* Sticky Detail Top Bar */}
        <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-stone-200 px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={closeEventDetail}
              className="px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>সকল ইভেন্ট&apos;সে ফিরে যান</span>
            </button>

            <div className="flex items-center gap-2">
              {parsedVideo && (
                <button
                  type="button"
                  onClick={() => setActiveVideoEvent(selectedEvent)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-amber-300 text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow cursor-pointer transition-colors"
                >
                  <Play className="w-4 h-4 fill-amber-300" />
                  <span>ভিডিও দেখুন</span>
                </button>
              )}

              <ShareLinkButton
                url={buildFullShareUrl('events', selectedEvent.id)}
                title={`${selectedEvent.titleBn} • ফ্রেম অব চাঁদপুর`}
                text={`${selectedEvent.titleBn} | তারিখ: ${selectedEvent.dateStr} | স্থান: ${selectedEvent.venueBn}`}
                variant="compact"
                label="লিংক শেয়ার"
              />

              <button
                type="button"
                onClick={closeEventDetail}
                className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 cursor-pointer"
                title="বন্ধ করুন"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <article className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          {/* Hero Visual */}
          <div className="bg-white rounded-3xl border border-stone-200 overflow-hidden shadow-sm">
            <div
              className={`relative aspect-[16/9] sm:aspect-[21/10] bg-stone-100 ${
                photos.length > 0 ? 'cursor-pointer group' : ''
              }`}
              onClick={() => {
                if (photos.length > 0) setLightboxState({ images: photos, index: 0 });
              }}
            >
              {photos[0] ? (
                <img
                  src={photos[0]}
                  alt={selectedEvent.titleBn}
                  className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-300"
                />
              ) : (
                <AdminPhotoPlaceholder
                  title={selectedEvent.titleBn}
                  categoryName={selectedEvent.dateStr}
                  locationName={selectedEvent.venueBn}
                  aspectRatio="aspect-[16/9]"
                />
              )}

              <div className="absolute top-4 left-4 flex flex-wrap gap-2 z-20">
                <span className="bg-emerald-900/90 text-amber-300 text-xs font-bold px-3 py-1 rounded-full shadow">
                  {CATEGORY_LABELS[selectedEvent.category]}
                </span>
                {selectedEvent.highlight && (
                  <span className="bg-amber-400 text-stone-950 text-xs font-bold px-3 py-1 rounded-full shadow flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>হাইলাইট উৎসব</span>
                  </span>
                )}
              </div>

              {photos.length > 1 && (
                <div className="absolute bottom-4 right-4 bg-stone-950/80 text-white text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 backdrop-blur-xs z-20">
                  <Images className="w-4 h-4 text-amber-300" />
                  <span>{photos.length}টি ছবি দেখুন</span>
                </div>
              )}
            </div>

            {/* Event Header & Metadata */}
            <div className="p-6 sm:p-8 space-y-6">
              <div className="space-y-2">
                <h1 className="font-serif font-bold text-2xl sm:text-4xl text-stone-900 leading-tight">
                  {selectedEvent.titleBn}
                </h1>
                {selectedEvent.titleEn && selectedEvent.titleEn !== selectedEvent.titleBn && (
                  <p className="text-sm sm:text-base text-stone-500 font-medium">
                    {selectedEvent.titleEn}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4 sm:p-5 bg-[#FAF8F5] rounded-2xl border border-stone-200 text-xs sm:text-sm">
                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-emerald-800 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11px] text-stone-500 font-medium">তারিখ</p>
                    <p className="font-bold text-stone-900">{selectedEvent.dateStr}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-emerald-800 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11px] text-stone-500 font-medium">সময়</p>
                    <p className="font-bold text-stone-900">{selectedEvent.timeStr}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-emerald-800 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11px] text-stone-500 font-medium">ভেন্যু / স্থান</p>
                    <p className="font-bold text-stone-900">{selectedEvent.venueBn}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Users className="w-4 h-4 text-emerald-800 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11px] text-stone-500 font-medium">আয়োজক</p>
                    <p className="font-bold text-stone-900">{selectedEvent.organizer}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Ticket className="w-4 h-4 text-emerald-800 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11px] text-stone-500 font-medium">প্রবেশ ফি</p>
                    <p className="font-bold text-stone-900">{selectedEvent.entry}</p>
                  </div>
                </div>

                {selectedEvent.contact && (
                  <div className="flex items-start gap-2.5">
                    <Phone className="w-4 h-4 text-emerald-800 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[11px] text-stone-500 font-medium">যোগাযোগ</p>
                      <p className="font-bold text-stone-900">{selectedEvent.contact}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Description */}
              <div className="space-y-2.5">
                <h2 className="font-serif font-bold text-lg sm:text-xl text-stone-900">
                  ইভেন্টের বিস্তারিত তথ্য
                </h2>
                <p className="text-sm sm:text-base text-stone-700 leading-[1.5] whitespace-pre-line text-justify">
                  {selectedEvent.description}
                </p>
              </div>
            </div>
          </div>

          {/* Video Spotlight Card (when videoUrl is available) */}
          {parsedVideo && (
            <div className="bg-emerald-950 rounded-3xl p-5 sm:p-6 border border-emerald-800 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                  <Play className="w-4 h-4 fill-amber-300" />
                  <span>ইভেন্ট ভিডিও প্রদর্শনী</span>
                  <span>·</span>
                  <span>
                    {parsedVideo.platform === 'youtube'
                      ? 'YouTube'
                      : parsedVideo.platform === 'facebook'
                      ? 'Facebook'
                      : 'Video'}
                  </span>
                </div>
                <h3 className="font-serif font-bold text-lg sm:text-xl text-white">
                  {selectedEvent.titleBn} — সরাসরি ভিডিও দেখুন
                </h3>
                <p className="text-xs sm:text-sm text-amber-200/90">
                  ইভেন্টের পরিবেশ ও মুহূর্ত সরাসরি উপভোগ করতে ভিডিও দেখুন বাটনে ক্লিক করুন।
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveVideoEvent(selectedEvent)}
                className="px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer shrink-0"
              >
                <Play className="w-4 h-4 fill-stone-950" />
                <span>ভিডিও দেখুন</span>
              </button>
            </div>
          )}

          {/* Multiple Photos Gallery Grid */}
          {photos.length > 0 && (
            <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 space-y-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-serif font-bold text-xl text-stone-900 flex items-center gap-2">
                    <Images className="w-5 h-5 text-emerald-800" />
                    <span>ইভেন্ট ফটো গ্যালারি ({photos.length}টি ছবি)</span>
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    যেকোনো ছবি বড় করে দেখতে ছবির ওপর ক্লিক করুন
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {photos.map((photoUrl, idx) => (
                  <div
                    key={idx}
                    onClick={() => setLightboxState({ images: photos, index: idx })}
                    className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-stone-200 bg-stone-100 cursor-pointer group shadow-xs hover:shadow-md transition-all"
                  >
                    <img
                      src={photoUrl}
                      alt={`${selectedEvent.titleBn} - ছবি ${idx + 1}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute bottom-2 right-2 bg-stone-950/75 text-white text-[11px] font-semibold px-2.5 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                      <ExternalLink className="w-3 h-3 text-amber-300" />
                      <span>বড় দেখুন</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </article>

        {/* Video Modal */}
        <VideoPlayerModal
          isOpen={Boolean(activeVideoEvent)}
          videoUrl={activeVideoEvent?.videoUrl}
          title={activeVideoEvent?.titleBn || ''}
          subtitle={activeVideoEvent?.venueBn}
          onClose={() => setActiveVideoEvent(null)}
        />

        {/* Multi-Photo Lightbox Modal */}
        {lightboxState && (
          <div
            className="fixed inset-0 z-70 bg-stone-950/95 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setLightboxState(null)}
          >
            <button
              type="button"
              onClick={() => setLightboxState(null)}
              className="absolute top-4 right-4 p-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-white cursor-pointer z-20"
            >
              <X className="w-5 h-5" />
            </button>

            {lightboxState.images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxState((prev) =>
                      prev
                        ? {
                            ...prev,
                            index:
                              (prev.index - 1 + prev.images.length) % prev.images.length,
                          }
                        : null
                    );
                  }}
                  className="absolute left-3 sm:left-6 p-3 rounded-full bg-stone-900/80 hover:bg-stone-800 text-white cursor-pointer z-20"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxState((prev) =>
                      prev
                        ? {
                            ...prev,
                            index: (prev.index + 1) % prev.images.length,
                          }
                        : null
                    );
                  }}
                  className="absolute right-3 sm:right-6 p-3 rounded-full bg-stone-900/80 hover:bg-stone-800 text-white cursor-pointer z-20"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}

            <div
              className="max-w-5xl max-h-[88vh] flex flex-col items-center gap-3"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={lightboxState.images[lightboxState.index]}
                alt={`ছবি ${lightboxState.index + 1}`}
                className="max-w-full max-h-[80vh] object-contain rounded-2xl shadow-2xl"
              />
              <p className="text-xs sm:text-sm text-stone-300 font-semibold">
                {selectedEvent.titleBn} — ছবি {lightboxState.index + 1} /{' '}
                {lightboxState.images.length}
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 uppercase tracking-wider">
            <Calendar className="w-3.5 h-3.5" />
            <span>কালচারাল ক্যালেন্ডার</span>
            <span>·</span>
            <span>Events &amp; Festivals</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-stone-900 tracking-tight">
            চাঁদপুরের ইভেন্ট&apos;স, মেলা ও উৎসব
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          <ShareLinkButton
            url={buildFullShareUrl('events')}
            title="চাঁদপুরের ইভেন্ট'স ও উৎসব • ফ্রেম অব চাঁদপুর"
            text="চাঁদপুরের সকল মেলা, উৎসব এবং সাংস্কৃতিক ইভেন্টের তালিকা"
            variant="compact"
            label="পেজ লিংক শেয়ার"
          />
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs sm:text-sm font-semibold text-stone-700">
          মোট প্রকাশিত ইভেন্ট: <span className="text-emerald-900 font-bold">{allEvents.length}</span>টি
        </p>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="ইভেন্ট বা স্থান খুঁজুন..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-[#FAF8F5] border border-stone-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-emerald-700"
          />
        </div>
      </div>

      {/* Events Grid */}
      {filteredEvents.length === 0 ? (
        <div className="bg-white rounded-3xl border border-stone-200 p-12 text-center space-y-4">
          <div className="w-14 h-14 bg-stone-100 text-stone-400 rounded-2xl flex items-center justify-center mx-auto">
            <Calendar className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="font-serif font-bold text-lg text-stone-900">
              {allEvents.length === 0 ? 'বর্তমানে কোনো ইভেন্ট নেই' : 'কোনো ইভেন্ট পাওয়া যায়নি'}
            </h3>
            <p className="text-xs sm:text-sm text-stone-500">
              {allEvents.length === 0
                ? 'নতুন ইভেন্ট যুক্ত হলে এখানে দেখতে পাবেন।'
                : 'অন্য কোনো শব্দ দিয়ে খুঁজুন অথবা পরবর্তীতে আবার দেখুন।'}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredEvents.map((event) => {
            const isSaved = savedEvents.includes(event.id);
            const photos = getAllEventImages(event);
            const coverPhoto = photos[0];
            const parsedVideo = parseVideoUrl(event.videoUrl);

            return (
              <div
                key={event.id}
                onClick={() => openEventDetail(event)}
                className={`bg-white rounded-2xl overflow-hidden border transition-all flex flex-col justify-between cursor-pointer group ${
                  event.highlight
                    ? 'border-emerald-700 shadow-md ring-1 ring-emerald-600/30 hover:shadow-lg'
                    : 'border-stone-200/80 shadow-xs hover:shadow-md'
                }`}
              >
                <div>
                  <div className="relative aspect-[16/10] overflow-hidden bg-stone-100">
                    {coverPhoto ? (
                      <img
                        src={coverPhoto}
                        alt={event.titleBn}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <AdminPhotoPlaceholder
                        title={event.titleBn}
                        categoryName={event.dateStr}
                        locationName={event.venueBn}
                        aspectRatio="aspect-[16/10]"
                      />
                    )}

                    {/* Top Left Badges */}
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-20">
                      {event.highlight && (
                        <div className="bg-amber-400 text-stone-950 font-bold text-[10px] px-2.5 py-0.5 rounded-md shadow flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          <span>হাইলাইট উৎসব</span>
                        </div>
                      )}
                      {photos.length > 1 && (
                        <div className="bg-stone-950/80 text-white font-bold text-[10px] px-2 py-0.5 rounded-md shadow flex items-center gap-1 backdrop-blur-xs">
                          <Images className="w-3 h-3 text-amber-300" />
                          <span>{photos.length}টি ছবি</span>
                        </div>
                      )}
                    </div>

                    {/* Video Indicator Badge */}
                    {parsedVideo && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveVideoEvent(event);
                        }}
                        className="absolute top-3 right-3 bg-emerald-950/90 hover:bg-emerald-900 text-amber-300 text-[10px] font-bold px-2.5 py-1 rounded-md shadow z-20 flex items-center gap-1 cursor-pointer"
                        title="ভিডিও দেখুন"
                      >
                        <Play className="w-3 h-3 fill-amber-300" />
                        <span>ভিডিও</span>
                      </button>
                    )}

                    <div className="absolute bottom-3 right-3 bg-black/75 backdrop-blur-md text-white text-[11px] font-medium px-2.5 py-1 rounded-md z-20">
                      {event.entry}
                    </div>
                  </div>

                  <div className="p-5 space-y-3">
                    <div className="space-y-1">
                      <span className="text-[11px] font-bold text-emerald-800">
                        {CATEGORY_LABELS[event.category]}
                      </span>
                      <h3 className="font-serif font-bold text-lg text-stone-900 leading-snug group-hover:text-emerald-900 transition-colors">
                        {event.titleBn}
                      </h3>
                      {event.titleEn && event.titleEn !== event.titleBn && (
                        <p className="text-xs text-stone-500">{event.titleEn}</p>
                      )}
                    </div>

                    <p className="text-xs sm:text-sm text-stone-600 line-clamp-2 leading-[1.48] text-justify">
                      {event.description}
                    </p>

                    <div className="space-y-1.5 pt-2 border-t border-stone-100 text-xs text-stone-600">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
                        <span className="font-semibold text-stone-900">{event.dateStr}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
                        <span>{event.timeStr}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
                        <span className="line-clamp-1">{event.venueBn}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-stone-500">
                        <Users className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                        <span className="line-clamp-1">আয়োজক: {event.organizer}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="p-3.5 bg-stone-50 border-t border-stone-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openEventDetail(event);
                    }}
                    className="flex-1 py-2 px-3 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>বিস্তারিত দেখুন</span>
                  </button>

                  {parsedVideo && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveVideoEvent(event);
                      }}
                      className="py-2 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                      title="ভিডিও দেখুন"
                    >
                      <Play className="w-3.5 h-3.5 fill-stone-950" />
                      <span className="hidden sm:inline">ভিডিও</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={(e) => toggleSaveEvent(e, event.id)}
                    className={`p-2 rounded-xl text-xs font-semibold flex items-center justify-center transition-colors cursor-pointer border ${
                      isSaved
                        ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                        : 'bg-white border-stone-200 hover:bg-emerald-50 text-stone-700'
                    }`}
                    title={isSaved ? 'পছন্দ তালিকায় যুক্ত' : 'মনে রাখুন'}
                  >
                    <Check className={`w-4 h-4 ${isSaved ? 'text-emerald-800' : 'opacity-50'}`} />
                  </button>

                  <ShareLinkButton
                    url={buildFullShareUrl('events', event.id)}
                    title={`${event.titleBn} • ফ্রেম অব চাঁদপুর`}
                    text={`${event.titleBn} | তারিখ: ${event.dateStr} | স্থান: ${event.venueBn}`}
                    variant="icon"
                    label="শেয়ার করুন"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <VideoPlayerModal
        isOpen={Boolean(activeVideoEvent)}
        videoUrl={activeVideoEvent?.videoUrl}
        title={activeVideoEvent?.titleBn || ''}
        subtitle={activeVideoEvent?.venueBn}
        onClose={() => setActiveVideoEvent(null)}
      />
    </div>
  );
};
