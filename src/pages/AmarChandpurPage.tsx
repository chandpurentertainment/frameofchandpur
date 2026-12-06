import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Place } from '../types';
import {
  CHANDPUR_UPAZILAS,
  MergedUpazilaSpot,
  UpazilaId,
  VisitStatus,
  getMergedSpotsForUpazila,
  toBnDigits,
} from '../data/amarChandpurData';
import {
  TravelCardTheme,
  UpazilaCardSpotSummary,
  generateTravelCardPng,
} from '../utils/travelCardGenerator';
import {
  loadPersistedData,
  persistData,
  readSyncCache,
} from '../utils/persistentDb';
import { buildFullShareUrl, copyTextReliably } from '../utils/router';
import { ShareLinkButton } from '../components/common/ShareLinkButton';
import {
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Printer,
  RefreshCw,
  RotateCcw,
  Share2,
  Upload,
  User,
} from 'lucide-react';

const TRACKER_STORAGE_KEY = 'foc_amar_chandpur_tracker_v1';

interface AmarChandpurPersistedState {
  upazilaStatuses?: Record<UpazilaId, VisitStatus>;
  spotStatuses?: Record<string, VisitStatus>;
  // Backward compatibility fields from v1
  visitedUpazilas?: UpazilaId[];
  visitedSpots?: string[];
  travelerName?: string;
  theme?: TravelCardTheme;
  avatarDataUrl?: string | null;
}

const DEFAULT_UPAZILA_STATUSES: Record<UpazilaId, VisitStatus> = {
  sadar: 'unvisited',
  faridganj: 'unvisited',
  haimchar: 'unvisited',
  hajiganj: 'unvisited',
  kachua: 'unvisited',
  'matlab-dakshin': 'unvisited',
  'matlab-uttar': 'unvisited',
  shahrasti: 'unvisited',
};

function normalizeUpazilaStatuses(
  raw?: Partial<AmarChandpurPersistedState> | null
): Record<UpazilaId, VisitStatus> {
  const next: Record<UpazilaId, VisitStatus> = { ...DEFAULT_UPAZILA_STATUSES };
  if (!raw) return next;

  if (raw.upazilaStatuses) {
    CHANDPUR_UPAZILAS.forEach((u) => {
      const st = raw.upazilaStatuses?.[u.id];
      if (st === 'visited' || st === 'wishlist' || st === 'unvisited') {
        next[u.id] = st;
      }
    });
  } else if (Array.isArray(raw.visitedUpazilas)) {
    raw.visitedUpazilas.forEach((id) => {
      if (id in next) next[id] = 'visited';
    });
  }
  return next;
}

function normalizeSpotStatuses(
  raw?: Partial<AmarChandpurPersistedState> | null
): Record<string, VisitStatus> {
  const next: Record<string, VisitStatus> = {};
  if (!raw) return next;

  if (raw.spotStatuses) {
    Object.entries(raw.spotStatuses).forEach(([id, st]) => {
      if (st === 'visited' || st === 'wishlist') {
        next[id] = st;
      }
    });
  } else if (Array.isArray(raw.visitedSpots)) {
    raw.visitedSpots.forEach((id) => {
      next[id] = 'visited';
    });
  }
  return next;
}

interface AmarChandpurPageProps {
  places: Place[];
  onSelectPlace?: (place: Place) => void;
}

function compressAvatarImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 320;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const AmarChandpurPage: React.FC<AmarChandpurPageProps> = ({
  places,
}) => {
  const initialCache = readSyncCache<Partial<AmarChandpurPersistedState>>(
    TRACKER_STORAGE_KEY
  );

  const [upazilaStatuses, setUpazilaStatuses] = useState<
    Record<UpazilaId, VisitStatus>
  >(() => normalizeUpazilaStatuses(initialCache));

  const [spotStatuses, setSpotStatuses] = useState<Record<string, VisitStatus>>(
    () => normalizeSpotStatuses(initialCache)
  );

  const [travelerName, setTravelerName] = useState<string>(
    initialCache?.travelerName || ''
  );
  const [theme, setTheme] = useState<TravelCardTheme>(
    initialCache?.theme || 'emerald-delta'
  );
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | null>(
    initialCache?.avatarDataUrl || null
  );

  const [isHydrated, setIsHydrated] = useState(false);

  const [expandedCardUpazilaId, setExpandedCardUpazilaId] =
    useState<UpazilaId | null>('sadar');
  const [confirmReset, setConfirmReset] = useState(false);

  // Travel card generator preview state
  const [cardPreviewUrl, setCardPreviewUrl] = useState<string | null>(null);
  const [isGeneratingCard, setIsGeneratingCard] = useState(false);
  const [cardFeedback, setCardFeedback] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  // Hydrate from IndexedDB on mount
  useEffect(() => {
    let active = true;
    loadPersistedData<Partial<AmarChandpurPersistedState>>(TRACKER_STORAGE_KEY)
      .then((stored) => {
        if (!active || !stored) return;
        setUpazilaStatuses(normalizeUpazilaStatuses(stored));
        setSpotStatuses(normalizeSpotStatuses(stored));
        if (typeof stored.travelerName === 'string') {
          setTravelerName(stored.travelerName);
        }
        if (stored.theme) {
          setTheme(stored.theme);
        }
        if (stored.avatarDataUrl !== undefined) {
          setAvatarDataUrl(stored.avatarDataUrl);
        }
      })
      .finally(() => {
        if (active) setIsHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Persist changes automatically
  useEffect(() => {
    if (!isHydrated) return;
    const payload: AmarChandpurPersistedState = {
      upazilaStatuses,
      spotStatuses,
      travelerName,
      theme,
      avatarDataUrl,
    };
    void persistData(TRACKER_STORAGE_KEY, payload);
  }, [
    isHydrated,
    upazilaStatuses,
    spotStatuses,
    travelerName,
    theme,
    avatarDataUrl,
  ]);

  // Merge curated spots with live admin-added CMS places per upazila
  const spotsByUpazila = useMemo(() => {
    const map = {} as Record<UpazilaId, MergedUpazilaSpot[]>;
    CHANDPUR_UPAZILAS.forEach((u) => {
      map[u.id] = getMergedSpotsForUpazila(u, places);
    });
    return map;
  }, [places]);

  const upazilaSpotStats = useMemo(() => {
    const stats = {} as Record<UpazilaId, UpazilaCardSpotSummary>;
    CHANDPUR_UPAZILAS.forEach((u) => {
      const list = spotsByUpazila[u.id] || [];
      const visitedList = list.filter((s) => spotStatuses[s.id] === 'visited');
      const wishlistList = list.filter((s) => spotStatuses[s.id] === 'wishlist');
      const selectedSpotNames = [...visitedList, ...wishlistList].map(
        (s) => s.titleBn
      );
      stats[u.id] = {
        visited: visitedList.length,
        wishlist: wishlistList.length,
        total: list.length,
        selectedSpotNames,
      };
    });
    return stats;
  }, [spotsByUpazila, spotStatuses]);

  const totalSpotsCount = useMemo(
    () =>
      CHANDPUR_UPAZILAS.reduce(
        (sum, u) => sum + (spotsByUpazila[u.id]?.length || 0),
        0
      ),
    [spotsByUpazila]
  );

  const visitedSpotsCount = useMemo(
    () =>
      CHANDPUR_UPAZILAS.reduce(
        (sum, u) => sum + (upazilaSpotStats[u.id]?.visited || 0),
        0
      ),
    [upazilaSpotStats]
  );

  const wishlistSpotsCount = useMemo(
    () =>
      CHANDPUR_UPAZILAS.reduce(
        (sum, u) => sum + (upazilaSpotStats[u.id]?.wishlist || 0),
        0
      ),
    [upazilaSpotStats]
  );

  const visitedUpazilaCount = useMemo(
    () =>
      CHANDPUR_UPAZILAS.filter((u) => upazilaStatuses[u.id] === 'visited').length,
    [upazilaStatuses]
  );

  const wishlistUpazilaCount = useMemo(
    () =>
      CHANDPUR_UPAZILAS.filter((u) => upazilaStatuses[u.id] === 'wishlist').length,
    [upazilaStatuses]
  );

  // Set status directly for an upazila ('visited' | 'wishlist' | 'unvisited')
  const setUpazilaStatus = (upazilaId: UpazilaId, nextStatus: VisitStatus) => {
    setUpazilaStatuses((prev) => ({ ...prev, [upazilaId]: nextStatus }));
    if (nextStatus === 'unvisited') {
      const spotIdsInUpazila = new Set(
        (spotsByUpazila[upazilaId] || []).map((s) => s.id)
      );
      setSpotStatuses((prev) => {
        const copy = { ...prev };
        spotIdsInUpazila.forEach((id) => {
          delete copy[id];
        });
        return copy;
      });
    }
    setConfirmReset(false);
  };

  // Toggle status button for an individual tourist spot ('visited' | 'wishlist' | 'unvisited')
  const setSpotStatus = (
    upazilaId: UpazilaId,
    spotId: string,
    nextStatus: VisitStatus
  ) => {
    setSpotStatuses((prev) => {
      const updated = { ...prev };
      if (nextStatus === 'unvisited') {
        delete updated[spotId];
      } else {
        updated[spotId] = nextStatus;
      }

      // Sync parent upazila status intelligently
      const upazilaSpots = spotsByUpazila[upazilaId] || [];
      const hasVisited = upazilaSpots.some((s) => updated[s.id] === 'visited');
      const hasWishlist = upazilaSpots.some(
        (s) => updated[s.id] === 'wishlist'
      );

      setUpazilaStatuses((uPrev) => {
        if (hasVisited) return { ...uPrev, [upazilaId]: 'visited' };
        if (hasWishlist) return { ...uPrev, [upazilaId]: 'wishlist' };
        return { ...uPrev, [upazilaId]: 'unvisited' };
      });

      return updated;
    });
    setConfirmReset(false);
  };

  const handleResetProgress = () => {
    setUpazilaStatuses({ ...DEFAULT_UPAZILA_STATUSES });
    setSpotStatuses({});
    setConfirmReset(false);
  };

  // Live Canvas Generation whenever Travel Card inputs or visited/wishlist states change
  useEffect(() => {
    let cancelled = false;
    setIsGeneratingCard(true);

    const timer = setTimeout(() => {
      generateTravelCardPng({
        travelerName,
        theme,
        avatarDataUrl,
        upazilaStatuses,
        visitedSpotsCount,
        wishlistSpotsCount,
        totalSpotsCount,
        upazilaSpotStats,
      })
        .then((dataUrl) => {
          if (!cancelled) {
            setCardPreviewUrl(dataUrl);
          }
        })
        .catch(() => {
          // ignore canvas error
        })
        .finally(() => {
          if (!cancelled) setIsGeneratingCard(false);
        });
    }, 100);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    travelerName,
    theme,
    avatarDataUrl,
    upazilaStatuses,
    visitedSpotsCount,
    wishlistSpotsCount,
    totalSpotsCount,
    upazilaSpotStats,
  ]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressAvatarImage(file);
      setAvatarDataUrl(compressed);
      setCardFeedback('প্রোফাইল ছবি সফলভাবে যুক্ত হয়েছে!');
    } catch {
      setCardFeedback('ছবি লোড করতে সমস্যা হয়েছে, অনুগ্রহ করে অন্য ছবি দিন।');
    }
  };

  const handleDownloadCard = () => {
    if (!cardPreviewUrl) return;
    const link = document.createElement('a');
    link.href = cardPreviewUrl;
    link.download = 'ghure-dekha-amar-chandpur.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setCardFeedback('“ঘুরে দেখা আমার চাঁদপুর” কার্ডটি ডাউনলোড শুরু হয়েছে!');
  };

  const handleShareCard = async () => {
    const shareUrl = buildFullShareUrl('amar-chandpur');
    const visitedNames = CHANDPUR_UPAZILAS.filter(
      (u) => upazilaStatuses[u.id] === 'visited'
    )
      .map((u) => u.nameBn)
      .join(', ');
    const wishlistNames = CHANDPUR_UPAZILAS.filter(
      (u) => upazilaStatuses[u.id] === 'wishlist'
    )
      .map((u) => u.nameBn)
      .join(', ');

    const shareText = `ঘুরে দেখা আমার চাঁদপুর: ভ্রমণ করেছি ${toBnDigits(visitedUpazilaCount)}/৮ উপজেলা${
      visitedNames ? `\nঘুরে দেখা উপজেলা: ${visitedNames}` : ''
    }${wishlistNames ? `\nযেতে চাই: ${wishlistNames}` : ''}\nআপনার কার্ড তৈরি করুন: ${shareUrl}`;

    if (typeof navigator !== 'undefined' && navigator.share && cardPreviewUrl) {
      try {
        const res = await fetch(cardPreviewUrl);
        const blob = await res.blob();
        const file = new File([blob], 'ghure-dekha-amar-chandpur.png', {
          type: 'image/png',
        });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'ঘুরে দেখা আমার চাঁদপুর • ফ্রেম অব চাঁদপুর',
            text: shareText,
            files: [file],
          });
          setCardFeedback('আপনার কার্ড সফলভাবে শেয়ার হয়েছে!');
          return;
        }
      } catch {
        // Fallback below
      }
      try {
        await navigator.share({
          title: 'ঘুরে দেখা আমার চাঁদপুর • ফ্রেম অব চাঁদপুর',
          text: shareText,
          url: shareUrl,
        });
        setCardFeedback('ভ্রমণ তথ্য শেয়ার করা হয়েছে!');
        return;
      } catch {
        // Fallback below
      }
    }

    const copied = await copyTextReliably(shareText);
    setCardFeedback(
      copied
        ? 'ভ্রমণ তথ্য ও লিংক কপি হয়েছে — এখন যেকোনো মাধ্যমে শেয়ার করুন!'
        : 'কার্ড ডাউনলোড করে সরাসরি ফেসবুক বা হোয়াটসঅ্যাপে শেয়ার করতে পারেন।'
    );
  };

  useEffect(() => {
    if (!cardFeedback) return;
    const t = setTimeout(() => setCardFeedback(null), 4000);
    return () => clearTimeout(t);
  }, [cardFeedback]);

  return (
    <div className="min-h-screen bg-[#FAF8F5] pb-24">
      {/* Page Header */}
      <div className="bg-white border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h1 className="text-xl sm:text-3xl font-serif font-bold text-stone-900 tracking-tight">
              তৈরী করুন আপনার ঘুরে দেখা চাঁদপুর ট্রাভেল কার্ড
            </h1>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {(visitedUpazilaCount > 0 || wishlistUpazilaCount > 0) &&
                !confirmReset && (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="min-h-[44px] px-3 py-2 rounded-xl text-xs text-stone-600 hover:text-rose-700 hover:bg-rose-50 border border-stone-200 bg-white font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                    title="সকল চিহ্ন রিসেট করুন"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>রিসেট</span>
                  </button>
                )}

              {confirmReset && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleResetProgress}
                    className="min-h-[44px] px-3 py-2 rounded-xl text-xs bg-rose-600 text-white font-bold cursor-pointer"
                  >
                    নিশ্চিত মুছুন
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[44px] px-3 py-2 rounded-xl text-xs bg-stone-200 text-stone-800 font-semibold cursor-pointer"
                  >
                    বাতিল
                  </button>
                </div>
              )}

              <ShareLinkButton
                url={buildFullShareUrl('amar-chandpur')}
                title="তৈরী করুন আপনার ঘুরে দেখা চাঁদপুর ট্রাভেল কার্ড"
                label="শেয়ার"
              />

              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[44px] min-w-[44px] p-2.5 text-stone-600 hover:text-stone-900 bg-white border border-stone-200 hover:bg-stone-50 rounded-xl transition-colors flex items-center justify-center cursor-pointer"
                title="প্রিন্ট করুন"
                aria-label="প্রিন্ট করুন"
              >
                <Printer className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* DIRECT 4:5 TRAVEL CARD GENERATOR ("তৈরী করুন আপনার ঘুরে দেখা চাঁদপুর ট্রাভেল কার্ড") */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Customizer Form */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 shadow-xs space-y-5">
            <div className="space-y-1 pb-3 border-b border-stone-200">
              <h2 className="text-xl font-serif font-bold text-stone-900">
                ঘুরে দেখা আমার চাঁদপুর
              </h2>
              <p className="text-xs sm:text-sm text-stone-600">
                নাম, ছবি ও উপজেলা নির্বাচন করে ৪:৫ সাইজের বাংলা ট্রাভেল কার্ড তৈরি করুন
              </p>
            </div>

            <div className="space-y-4">
              {/* Name */}
              <div className="space-y-1.5">
                <label
                  htmlFor="traveler-name-input"
                  className="block text-xs sm:text-sm font-bold text-stone-800"
                >
                  ভ্রমণকারীর নাম
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="traveler-name-input"
                    type="text"
                    value={travelerName}
                    onChange={(e) => setTravelerName(e.target.value)}
                    placeholder="যেমন: তানভীর আহমেদ"
                    className="w-full min-h-[44px] pl-10 pr-4 py-2 bg-stone-50 border border-stone-300 rounded-xl text-sm text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-700/25 focus:border-emerald-700"
                  />
                </div>
              </div>

              {/* Photo Upload */}
              <div className="space-y-1.5">
                <span className="block text-xs sm:text-sm font-bold text-stone-800">
                  প্রোফাইল ছবি (ঐচ্ছিক)
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-900 border border-stone-300 text-xs font-bold flex items-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-emerald-800" />
                    <span>
                      {avatarDataUrl ? 'ছবি পরিবর্তন করুন' : 'ছবি আপলোড করুন'}
                    </span>
                  </button>
                  {avatarDataUrl && (
                    <button
                      type="button"
                      onClick={() => setAvatarDataUrl(null)}
                      className="min-h-[44px] px-3 py-2 rounded-xl text-rose-700 hover:bg-rose-50 text-xs font-bold cursor-pointer"
                    >
                      ছবি সরান
                    </button>
                  )}
                </div>
              </div>

              {/* Card Theme Selection */}
              <div className="space-y-2">
                <span className="block text-xs sm:text-sm font-bold text-stone-800">
                  কার্ডের রঙের থিম
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    {
                      id: 'emerald-delta' as TravelCardTheme,
                      label: 'মেঘনা সবুজ',
                      swatch: 'bg-emerald-800',
                    },
                    {
                      id: 'sunset-meghna' as TravelCardTheme,
                      label: 'গোধূলি পদ্মা',
                      swatch: 'bg-amber-700',
                    },
                    {
                      id: 'heritage-parchment' as TravelCardTheme,
                      label: 'ঐতিহ্য প্রিন্ট',
                      swatch: 'bg-stone-800',
                    },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTheme(t.id)}
                      className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        theme === t.id
                          ? 'border-emerald-800 bg-emerald-50 text-emerald-950 shadow-2xs'
                          : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      <span className={`w-5 h-2.5 rounded-full ${t.swatch}`} />
                      <span>{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Interactive 8 Upazila + Expandable Tourist Spots Selector */}
              <div className="space-y-2 pt-2 border-t border-stone-200">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-stone-800">
                    উপজেলা সিলেক্ট করে দর্শনীয় স্থান বাছাই করুন
                  </span>
                  <span className="font-bold text-emerald-800 tabular-nums">
                    {toBnDigits(visitedUpazilaCount)}/৮
                  </span>
                </div>

                <div className="space-y-2">
                  {CHANDPUR_UPAZILAS.map((u) => {
                    const st = upazilaStatuses[u.id] || 'unvisited';
                    const isExpanded = expandedCardUpazilaId === u.id;
                    const spots = spotsByUpazila[u.id] || [];
                    const stat = upazilaSpotStats[u.id];

                    return (
                      <div
                        key={u.id}
                        className={`rounded-xl border transition-colors ${
                          isExpanded
                            ? 'bg-emerald-50/40 border-emerald-300'
                            : 'bg-stone-50 border-stone-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedCardUpazilaId(isExpanded ? null : u.id)
                            }
                            className="flex-1 flex items-center gap-1.5 text-left font-bold text-stone-900 hover:text-emerald-900 cursor-pointer min-h-[34px]"
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-emerald-700 shrink-0" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-stone-500 shrink-0" />
                            )}
                            <span className="truncate">
                              {toBnDigits(u.order)}. {u.nameBn}
                            </span>
                            <span className="text-[11px] font-medium text-stone-500 tabular-nums shrink-0">
                              ({toBnDigits(stat?.visited || 0)}/
                              {toBnDigits(spots.length)})
                            </span>
                          </button>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setUpazilaStatus(
                                  u.id,
                                  st === 'visited' ? 'unvisited' : 'visited'
                                );
                                setExpandedCardUpazilaId(u.id);
                              }}
                              className={`px-2 py-1 rounded-lg font-bold cursor-pointer ${
                                st === 'visited'
                                  ? 'bg-emerald-700 text-white'
                                  : 'bg-white border border-stone-200 text-stone-600'
                              }`}
                            >
                              ভ্রমণ করেছি
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setUpazilaStatus(
                                  u.id,
                                  st === 'wishlist' ? 'unvisited' : 'wishlist'
                                );
                                setExpandedCardUpazilaId(u.id);
                              }}
                              className={`px-2 py-1 rounded-lg font-bold cursor-pointer ${
                                st === 'wishlist'
                                  ? 'bg-amber-500 text-stone-950'
                                  : 'bg-white border border-stone-200 text-stone-600'
                              }`}
                            >
                              যেতে চাই
                            </button>
                          </div>
                        </div>

                        {/* Expandable Local Tourist Spots for Selected Upazila */}
                        {isExpanded && (
                          <div className="px-3 pb-3 pt-1 border-t border-stone-200/70 space-y-1.5">
                            <p className="text-[11px] font-semibold text-emerald-900">
                              {u.nameBn}-এর দর্শনীয় স্থান (সিলেক্ট করুন):
                            </p>
                            <div className="space-y-1">
                              {spots.map((spot) => {
                                const spotSt =
                                  spotStatuses[spot.id] || 'unvisited';
                                const isChecked =
                                  spotSt === 'visited' || spotSt === 'wishlist';

                                return (
                                  <div
                                    key={spot.id}
                                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-xs ${
                                      spotSt === 'visited'
                                        ? 'bg-emerald-50 border-emerald-300'
                                        : spotSt === 'wishlist'
                                        ? 'bg-amber-50 border-amber-300'
                                        : 'bg-white border-stone-200'
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSpotStatus(
                                          u.id,
                                          spot.id,
                                          isChecked ? 'unvisited' : 'visited'
                                        )
                                      }
                                      className="flex items-center gap-2 text-left font-medium text-stone-800 flex-1 min-w-0 cursor-pointer"
                                    >
                                      <span
                                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                          spotSt === 'visited'
                                            ? 'bg-emerald-700 border-emerald-800 text-white'
                                            : spotSt === 'wishlist'
                                            ? 'bg-amber-500 border-amber-600 text-stone-950'
                                            : 'bg-white border-stone-300'
                                        }`}
                                      >
                                        {isChecked && (
                                          <Check className="w-3 h-3" />
                                        )}
                                      </span>
                                      <span className="truncate">
                                        {spot.titleBn}
                                      </span>
                                    </button>

                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setSpotStatus(
                                            u.id,
                                            spot.id,
                                            spotSt === 'visited'
                                              ? 'unvisited'
                                              : 'visited'
                                          )
                                        }
                                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                          spotSt === 'visited'
                                            ? 'bg-emerald-700 text-white'
                                            : 'bg-stone-100 text-stone-600'
                                        }`}
                                      >
                                        দেখেছি
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setSpotStatus(
                                            u.id,
                                            spot.id,
                                            spotSt === 'wishlist'
                                              ? 'unvisited'
                                              : 'wishlist'
                                          )
                                        }
                                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                          spotSt === 'wishlist'
                                            ? 'bg-amber-500 text-stone-950'
                                            : 'bg-stone-100 text-stone-600'
                                        }`}
                                      >
                                        ইচ্ছা
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Live 4:5 Travel Card Preview + Download & Share */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg sm:text-xl font-serif font-bold text-stone-900 flex items-center gap-2">
                  <Camera className="w-5 h-5 text-emerald-700" />
                  <span>ঘুরে দেখা আমার চাঁদপুর</span>
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadCard}
                  disabled={!cardPreviewUrl || isGeneratingCard}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white font-bold text-xs sm:text-sm flex items-center gap-2 transition-colors shadow-xs whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-4 h-4 text-amber-300" />
                  <span>কার্ড ডাউনলোড করুন</span>
                </button>

                <button
                  type="button"
                  onClick={handleShareCard}
                  disabled={!cardPreviewUrl}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-stone-950 font-bold text-xs sm:text-sm flex items-center gap-2 transition-colors shadow-xs whitespace-nowrap cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>শেয়ার করুন</span>
                </button>
              </div>
            </div>

            {cardFeedback && (
              <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{cardFeedback}</span>
              </div>
            )}

            <div className="relative rounded-2xl border border-stone-200 bg-stone-100 p-3 sm:p-5 flex items-center justify-center">
              {cardPreviewUrl ? (
                <img
                  src={cardPreviewUrl}
                  alt="ঘুরে দেখা আমার চাঁদপুর"
                  className="w-full max-w-[500px] aspect-[4/5] object-contain rounded-xl shadow-md border border-stone-200"
                />
              ) : (
                <div className="py-24 flex flex-col items-center gap-2 text-stone-500 text-sm">
                  <RefreshCw className="w-6 h-6 animate-spin text-emerald-700" />
                  <span>কার্ড তৈরি হচ্ছে…</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
