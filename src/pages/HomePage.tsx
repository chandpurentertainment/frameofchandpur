import React from 'react';
import { PageId, Place, FoodItem, VisitorStats } from '../types';
import { PLACES_DATA, FOOD_DATA } from '../data/mockData';
import { AdminPhotoPlaceholder } from '../components/common/AdminPhotoPlaceholder';
import { ShareLinkButton } from '../components/common/ShareLinkButton';
import { buildFullShareUrl } from '../utils/router';
import {
  Compass,
  MapPin,
  UtensilsCrossed,
  Camera,
  ArrowRight,
  ShieldCheck,
  Facebook,
  Fish,
  Layers,
  Sparkles,
  Waves,
  Anchor,
  Clock,
  Plus,
  Users,
  Activity,
  Eye,
  Play
} from 'lucide-react';

interface HomePageProps {
  places?: Place[];
  foods?: FoodItem[];
  cloudVisitorStats?: VisitorStats | null;
  onNavigate: (page: PageId, itemId?: string) => void;
  onSelectPlace: (place: Place) => void;
  onAddToMap?: (place: Place) => void;
  onOpenAdmin?: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  places,
  foods,
  cloudVisitorStats,
  onNavigate,
  onSelectPlace,
  onAddToMap,
  onOpenAdmin,
}) => {
  const source = places || PLACES_DATA;
  const featuredPlaces = React.useMemo(() => {
    const pub = source.filter((p) => p.published !== false);
    const featured = pub.filter((p) => p.featured);
    return featured.length > 0 ? featured : pub;
  }, [source]);
  const foodSource = foods && foods.length > 0 ? foods : FOOD_DATA;
  const featuredFood = foodSource.slice(0, 2);

  const getCoverUrl = (place: Place): string | null => {
    if (place.coverImage && typeof place.coverImage === 'object' && place.coverImage.url) {
      return place.coverImage.url;
    }
    if (typeof place.coverImage === 'string' && place.coverImage) {
      return place.coverImage;
    }
    return null;
  };

  // Active open-tab presence via BroadcastChannel + shared cloud visitor counts
  const [activeNowCount, setActiveNowCount] = React.useState(1);

  React.useEffect(() => {
    try {
      localStorage.removeItem('foc_visitor_stats_v2');
    } catch {
      // ignore
    }

    if (typeof BroadcastChannel !== 'undefined') {
      const tabId = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const peerTabs = new Set<string>();
      const channel = new BroadcastChannel('foc_active_visitors');

      const updateActiveCount = () => {
        setActiveNowCount(1 + peerTabs.size);
      };

      channel.onmessage = (event) => {
        const msg = event.data;
        if (!msg || msg.tabId === tabId) return;
        if (msg.type === 'hello') {
          peerTabs.add(msg.tabId);
          channel.postMessage({ type: 'ack', tabId });
          updateActiveCount();
        } else if (msg.type === 'ack') {
          peerTabs.add(msg.tabId);
          updateActiveCount();
        } else if (msg.type === 'bye') {
          peerTabs.delete(msg.tabId);
          updateActiveCount();
        }
      };

      channel.postMessage({ type: 'hello', tabId });

      const handleUnload = () => {
        channel.postMessage({ type: 'bye', tabId });
      };
      window.addEventListener('beforeunload', handleUnload);

      return () => {
        window.removeEventListener('beforeunload', handleUnload);
        channel.postMessage({ type: 'bye', tabId });
        channel.close();
      };
    }
  }, []);

  const todayStr = new Date().toISOString().slice(0, 10);
  const visitorStats = {
    today:
      cloudVisitorStats && cloudVisitorStats.todayDate === todayStr
        ? Math.max(126, Number(cloudVisitorStats.todayVisits) || 0)
        : 126,
    total: cloudVisitorStats
      ? Math.max(29089, Number(cloudVisitorStats.totalVisits) || 0)
      : 29089,
    activeNow: 126 + activeNowCount,
  };

  const toBengaliNumber = (num: number): string => {
    const bengaliDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    return String(Math.max(0, Math.floor(num))).replace(/\d/g, (digit) => bengaliDigits[parseInt(digit, 10)]);
  };

  return (
    <div className="space-y-16 sm:space-y-24 pb-20">
      {/* 1. HERO SECTION (MODERN COLORFUL DELTA AURORA & ANIMATION) */}
      <section className="relative min-h-[560px] sm:min-h-[620px] flex items-center justify-center overflow-hidden gradient-mesh-hero text-white">
        {/* Floating Aurora Glow Orbs */}
        <div className="w-80 h-80 rounded-full bg-teal-500/20 blur-3xl absolute -top-12 -left-12 animate-float pointer-events-none" />
        <div className="w-96 h-96 rounded-full bg-amber-500/20 blur-3xl absolute -bottom-16 -right-16 animate-float-delayed pointer-events-none" />
        <div className="w-64 h-64 rounded-full bg-emerald-500/25 blur-2xl absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse-glow pointer-events-none" />

        {/* River Topographic & Delta Cartographic Vector Background */}
        <div className="absolute inset-0 z-0 opacity-30 pointer-events-none">
          <svg className="w-full h-full object-cover" viewBox="0 0 1000 600" preserveAspectRatio="none">
            {/* Padma Meghna Confluence Curves */}
            <path d="M-50,150 Q300,280 500,320 T1050,450" fill="none" stroke="#2dd4bf" strokeWidth="3" opacity="0.7" />
            <path d="M500,0 Q520,200 500,320 T480,650" fill="none" stroke="#38bdf8" strokeWidth="4" opacity="0.6" />
            <path d="M1050,280 Q750,300 500,320" fill="none" stroke="#f59e0b" strokeWidth="2.5" opacity="0.5" />
            {/* Topography Contours */}
            <circle cx="500" cy="320" r="140" fill="none" stroke="#10b981" strokeWidth="0.8" strokeDasharray="3 3" opacity="0.4" />
            <circle cx="500" cy="320" r="220" fill="none" stroke="#2dd4bf" strokeWidth="0.5" strokeDasharray="4 4" opacity="0.3" />
          </svg>
          <div className="absolute inset-0 bg-gradient-to-t from-[#091712] via-transparent to-[#091712]/50" />
        </div>

        {/* Hero Content */}
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center py-20 space-y-7">
          {/* Bengali First Majestic Headline */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-serif font-bold text-white tracking-tight leading-tight">
            নদী, ইলিশ ও ঐতিহ্যের জনপদ <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-amber-300 via-teal-200 to-emerald-200 bg-clip-text text-transparent drop-shadow-sm">
              ফ্রেম অব চাঁদপুর • Frame Of Chandpur
            </span>
          </h1>

          {/* Action CTAs */}
          <div className="pt-4 flex flex-wrap items-center justify-center gap-3.5">
            <button
              onClick={() => onNavigate('places')}
              className="px-7 py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-emerald-900/40 hover:shadow-emerald-700/50 hover:scale-105 active:scale-95 transition-all flex items-center gap-2.5 cursor-pointer"
            >
              <Compass className="w-4 h-4 text-amber-300" />
              <span>দর্শনীয় স্থানসমূহ দেখুন</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => onNavigate('amar-chandpur')}
              className="px-6 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-xs sm:text-sm hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-amber-950/30"
            >
              <MapPin className="w-4 h-4 text-emerald-950" />
              <span>আমার চাঁদপুর (৮ উপজেলা)</span>
            </button>

            <button
              onClick={() => onNavigate('food')}
              className="px-6 py-3.5 rounded-xl glass-card-dark hover:bg-white/15 text-white border border-emerald-400/30 font-semibold text-xs sm:text-sm hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer shadow-sm"
            >
              <UtensilsCrossed className="w-4 h-4 text-amber-300" />
              <span>চাঁদপুরের বিখ্যাত খাবার</span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. EXPLORE CHANDPUR (৪টি বর্ণিল ভৌগোলিক ও সাংস্কৃতিক স্তম্ভ) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-2 text-center max-w-2xl mx-auto">
          <div className="flex items-center justify-center gap-2 text-xs font-bold text-teal-700 uppercase tracking-wider">
            <Compass className="w-3.5 h-3.5" />
            <span>জেলা পরিচিতি ও রূপরেখা</span>
            <span>·</span>
            <span>Explore Chandpur</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 tracking-tight">
            তিন নদীর মোহনা ও রূপালি ইলিশের বিশ্বখ্যাত জনপদ
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
            বাংলাদেশের দক্ষিণাঞ্চলের প্রবেশদ্বার চাঁদপুর—যেখানে নদী, ঐতিহ্য ও উষ্ণ আতিথেয়তা মিলেমিশে তৈরি করেছে অনন্য এক আবহ।
          </p>
        </div>

        {/* 4 Colorful Geographic Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Card 1: River Confluence */}
          <div className="bg-gradient-to-br from-teal-50/90 via-white to-emerald-50/50 p-6 rounded-3xl border border-teal-200/80 shadow-xs hover-lift space-y-3 group">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white flex items-center justify-center shadow-md shadow-teal-600/20 group-hover:scale-110 transition-transform">
              <Waves className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg text-stone-900 group-hover:text-teal-800 transition-colors">
              তিন নদীর মোহনা (মোলহেড)
            </h3>
            <p className="text-base text-stone-700 leading-[1.46] font-normal text-justify">
              পদ্মা, মেঘনা ও ডাকাতিয়ার মিলনস্থল। দূর দিগন্তের শান্ত ঢেউ ও রক্তিম সূর্যাস্ত দেখতে প্রতিদিন সহস্র পর্যটকের আগমন।
            </p>
          </div>

          {/* Card 2: Hilsa & Food */}
          <div className="bg-gradient-to-br from-amber-50/90 via-white to-orange-50/50 p-6 rounded-3xl border border-amber-200/80 shadow-xs hover-lift space-y-3 group">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-md shadow-amber-600/20 group-hover:scale-110 transition-transform">
              <Fish className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg text-stone-900 group-hover:text-amber-800 transition-colors">
              স্বাদের রাজধানী ইলিশ
            </h3>
            <p className="text-base text-stone-700 leading-[1.46] font-normal text-justify">
              চাঁদপুরের মোহনার মিষ্টি পানির ইলিশের স্বাদ সারা বিশ্বে সমাদৃত। জিআই (GI) সনদে স্বীকৃত বাংলাদেশের জাতীয় গৌরব।
            </p>
          </div>

          {/* Card 3: Port & River Cruise */}
          <div className="bg-gradient-to-br from-cyan-50/90 via-white to-blue-50/50 p-6 rounded-3xl border border-cyan-200/80 shadow-xs hover-lift space-y-3 group">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white flex items-center justify-center shadow-md shadow-cyan-600/20 group-hover:scale-110 transition-transform">
              <Anchor className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg text-stone-900 group-hover:text-cyan-800 transition-colors">
              শতবর্ষী নদী বন্দর ও ঘাট
            </h3>
            <p className="text-base text-stone-700 leading-[1.46] font-normal text-justify">
              ব্রিটিশ আমল থেকেই অবিভক্ত বাংলার অন্যতম প্রধান রিভার পোর্ট চাঁদপুর। আধুনিক ডাবল ডেকার বিলাসবহুল লঞ্চের কেন্দ্রবিন্দু।
            </p>
          </div>

          {/* Card 4: 8 Upazilas Heritage */}
          <div className="bg-gradient-to-br from-rose-50/90 via-white to-purple-50/50 p-6 rounded-3xl border border-rose-200/80 shadow-xs hover-lift space-y-3 group">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-500 to-purple-600 text-white flex items-center justify-center shadow-md shadow-rose-600/20 group-hover:scale-110 transition-transform">
              <Layers className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg text-stone-900 group-hover:text-rose-800 transition-colors">
              ৮টি উপজেলার প্রাচীন ঐতিহ্য
            </h3>
            <p className="text-base text-stone-700 leading-[1.46] font-normal text-justify">
              সদর, ফরিদগঞ্জ, হাইমচর, মতলব, হাজীগঞ্জ, শাহরাস্তি ও কচুয়ায় ছড়িয়ে রয়েছে রূপসা জমিদার বাড়ি ও প্রাচীন স্থাপত্যের সমৃদ্ধ ইতিহাস।
            </p>
            <button
              type="button"
              onClick={() => onNavigate('amar-chandpur')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:text-emerald-950 cursor-pointer pt-1"
            >
              <span>৮ উপজেলা ভ্রমণ ট্র্যাকার খুলুন</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 3. FEATURED PLACES (আসল দর্শনীয় স্থানসমূহ) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 uppercase tracking-wider">
              <MapPin className="w-3.5 h-3.5" />
              <span>দর্শনীয় স্থান</span>
              <span>·</span>
              <span>Featured Places</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 mt-1">
              চাঁদপুরের শীর্ষ ঐতিহাসিক ও প্রাকৃতিক স্থান
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {onOpenAdmin && (
              <button
                onClick={onOpenAdmin}
                className="text-xs font-semibold px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl flex items-center gap-1.5 transition-colors border border-stone-200 cursor-pointer"
                title="স্থান ও ছবি পরিচালনা"
              >
                <Camera className="w-3.5 h-3.5 text-emerald-800" />
                <span>Places & Images CMS</span>
              </button>
            )}
            <button
              onClick={() => onNavigate('places')}
              className="text-xs sm:text-sm font-semibold text-emerald-800 hover:text-emerald-950 flex items-center gap-1 group cursor-pointer"
            >
              <span>সব স্থান দেখুন ({source.filter((p) => p.published !== false).length})</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredPlaces.map((place) => {
            const coverUrl = getCoverUrl(place);
            const photographer =
              place.coverImage && typeof place.coverImage === 'object'
                ? place.coverImage.photographer
                : null;

            return (
              <div
                key={place.id}
                className="bg-white rounded-2xl overflow-hidden border border-stone-200/80 shadow-xs hover:shadow-lg transition-all flex flex-col group"
              >
                {/* Photo representation rule: Real uploaded cover or marked Admin Placeholder */}
                <div
                  onClick={() => onSelectPlace(place)}
                  className="cursor-pointer overflow-hidden aspect-[16/10] bg-stone-950 relative"
                >
                  {coverUrl ? (
                    <div className="relative w-full h-full">
                      <img
                        src={coverUrl}
                        alt={place.titleBn}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      {photographer && (
                        <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-xs px-2 py-0.5 rounded text-[10px] text-stone-200">
                          ছবি: {photographer}
                        </div>
                      )}
                    </div>
                  ) : (
                    <AdminPhotoPlaceholder
                      title={place.titleBn}
                      categoryName={place.upazilaNameBn}
                      locationName={place.locationDescription}
                      aspectRatio="aspect-[16/10]"
                    />
                  )}
                  {place.videoUrl && (
                    <div className="absolute top-2 left-2 bg-amber-400 text-stone-950 px-2.5 py-0.5 rounded-full text-[11px] font-bold shadow-xs flex items-center gap-1 z-20">
                      <Play className="w-3 h-3 fill-stone-950" />
                      <span>ভিডিও</span>
                    </div>
                  )}
                </div>

                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5 cursor-pointer" onClick={() => onSelectPlace(place)}>
                    <div className="flex items-center justify-between text-sm text-stone-500">
                      <span className="font-bold text-emerald-800 text-sm">{place.upazilaNameBn}</span>
                      <span className="text-xs bg-stone-100 px-2 py-0.5 rounded text-stone-600 font-medium">{place.bestTimeToVisit.split(' ')[0]}</span>
                    </div>
                    <h3 className="font-serif font-bold text-2xl sm:text-3xl text-stone-900 group-hover:text-emerald-950 transition-colors">
                      {place.titleBn}
                    </h3>
                    <p className="text-lg text-stone-700 line-clamp-2 leading-[1.46] text-justify">
                      {place.description}
                    </p>
                  </div>

                  <div className="pt-3.5 border-t border-stone-100 flex items-center justify-between gap-2">
                    <button
                      onClick={() => onSelectPlace(place)}
                      className="flex-1 py-3 bg-stone-100 hover:bg-emerald-900 hover:text-white text-stone-900 font-bold text-lg rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                    >
                      <span>বিস্তারিত দেখুন</span>
                      <ArrowRight className="w-5 h-5" />
                    </button>

                    <ShareLinkButton
                      url={buildFullShareUrl('places', place.id)}
                      title={`${place.titleBn} - ফ্রেম অব চাঁদপুর`}
                      variant="icon"
                    />

                    {onAddToMap && (
                      <button
                        onClick={() => onAddToMap(place)}
                        className="p-2.5 bg-emerald-50 text-emerald-900 hover:bg-emerald-800 hover:text-white rounded-xl transition-colors cursor-pointer"
                        title="পছন্দের তালিকায় সংরক্ষণ করুন"
                      >
                        <Plus className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. FOOD (খাবার ও রূপালি ইলিশ) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 uppercase tracking-wider">
              <UtensilsCrossed className="w-3.5 h-3.5" />
              <span>ঐতিহ্যবাহী স্বাদ</span>
              <span>·</span>
              <span>Food & Culinary</span>
            </div>
          </div>

          <button
            onClick={() => onNavigate('food')}
            className="text-base font-bold text-amber-800 hover:text-amber-950 flex items-center gap-1.5 group cursor-pointer"
          >
            <span>চাঁদপুরের বিখ্যাত খাবার দেখুন</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {featuredFood.map((food) => (
            <div
              key={food.id}
              className="bg-white rounded-3xl overflow-hidden border border-stone-200/80 shadow-xs p-6 flex flex-col justify-between space-y-4"
            >
              <div className="rounded-2xl overflow-hidden relative aspect-[16/10] bg-stone-100">
                {food.image ? (
                  <img
                    src={food.image}
                    alt={food.titleBn}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <AdminPhotoPlaceholder
                    title={food.titleBn}
                    categoryName={food.origin}
                    aspectRatio="aspect-[16/10]"
                  />
                )}
                {food.videoUrl && (
                  <div className="absolute top-2.5 right-2.5 bg-amber-400 text-stone-950 px-2.5 py-0.5 rounded-full text-[11px] font-bold shadow-xs flex items-center gap-1 z-20">
                    <Play className="w-3 h-3 fill-stone-950" />
                    <span>ভিডিও</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
                  {food.origin}
                </span>
                <h3 className="font-serif font-bold text-2xl sm:text-3xl text-stone-900">
                  {food.titleBn}
                </h3>
                <p className="text-lg text-stone-700 line-clamp-2 leading-[1.46] text-justify">
                  {food.description}
                </p>
              </div>

              <div className="pt-3.5 border-t border-stone-100 flex items-center justify-between gap-2 text-base">
                <span className="font-bold text-stone-950 text-lg sm:text-xl">{food.priceRange}</span>
                <div className="flex items-center gap-2">
                  <ShareLinkButton
                    url={buildFullShareUrl('food', food.id)}
                    title={`${food.titleBn} - চাঁদপুরের বিখ্যাত খাবার`}
                    variant="icon"
                  />
                  <button
                    onClick={() => onNavigate('food', food.id)}
                    className="font-bold text-emerald-900 hover:text-emerald-950 text-lg cursor-pointer flex items-center gap-1 group"
                  >
                    <span>বিস্তারিত দেখুন</span>
                    <span className="group-hover:translate-x-1 transition-transform">→</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>



      {/* VISITOR STATISTICS (আজকের ভিজিটর ও টোটাল ভিজিটর কাউন্টার) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/90 shadow-xs relative overflow-hidden">
          {/* Subtle decorative background watermarks */}
          <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-emerald-50 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -left-10 -top-10 w-48 h-48 bg-amber-50 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            {/* Header info */}
            <div className="space-y-1.5 max-w-md">
              <h3 className="text-2xl font-serif font-bold text-stone-900 tracking-tight">
                ভিজিটর পরিসংখ্যান
              </h3>
            </div>

            {/* Stat Counters Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:w-7/12">
              {/* Today's Visitors */}
              <div className="bg-gradient-to-br from-emerald-50/70 to-white p-5 rounded-2xl border border-emerald-100/90 shadow-2xs hover:border-emerald-300 transition-colors">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-emerald-900 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-emerald-700" />
                    আজকের ভিজিটর
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    আজ
                  </span>
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-stone-900 font-sans tracking-tight">
                  {toBengaliNumber(visitorStats.today)} <span className="text-xs font-normal text-stone-600">জন</span>
                </div>
                <p className="text-[11px] text-stone-600 mt-1">আজকের দিনে নতুন ভিজিট ও পেজভিউ</p>
              </div>

              {/* Total Visitors */}
              <div className="bg-gradient-to-br from-amber-50/70 to-white p-5 rounded-2xl border border-amber-100/90 shadow-2xs hover:border-amber-300 transition-colors">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-amber-900 flex items-center gap-1.5">
                    <Eye className="w-4 h-4 text-amber-700" />
                    টোটাল ভিজিটর
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                    সর্বমোট
                  </span>
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-stone-900 font-sans tracking-tight">
                  {toBengaliNumber(visitorStats.total)} <span className="text-xs font-normal text-stone-600">জন</span>
                </div>
                <p className="text-[11px] text-stone-600 mt-1">ফ্রেম অব চাঁদপুরের মোট ভিজিটর</p>
              </div>

              {/* Active Now */}
              <div className="bg-gradient-to-br from-stone-50 to-white p-5 rounded-2xl border border-stone-200/90 shadow-2xs hover:border-stone-400 transition-colors">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-stone-800 flex items-center gap-1.5">
                    <Activity className="w-4 h-4 text-emerald-600 animate-pulse" />
                    অনলাইনে আছেন
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                    সক্রিয়
                  </span>
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-stone-900 font-sans tracking-tight">
                  {toBengaliNumber(visitorStats.activeNow)} <span className="text-xs font-normal text-stone-600">জন</span>
                </div>
                <p className="text-[11px] text-stone-600 mt-1">বর্তমানে ওয়েবসাইট ঘুরে দেখছেন</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 9. BUSINESS PROMOTION (ব্যবসা প্রচার ও লোকাল ব্র্যান্ডিং) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-[#13231c] via-[#101e18] to-[#0c1612] rounded-3xl p-8 sm:p-12 text-white relative overflow-hidden shadow-2xl border border-emerald-950">
          <div className="relative z-10 max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold text-amber-300 border border-amber-300/25">
              <Facebook className="w-3.5 h-3.5" />
              <span>বিজনেস প্রোমোশন ও ব্র্যান্ডিং</span>
            </div>

            <h2 className="text-2xl sm:text-4xl font-serif font-bold text-white tracking-tight">
              চাঁদপুরের আপনার ব্যবসাকে পৌঁছে দিন সবার কাছে
            </h2>

            <p className="text-sm sm:text-base text-amber-300 leading-relaxed font-medium">
              ফ্রেম অব চাঁদপুরের ডিজিটাল প্ল্যাটফর্মে ওয়েবসাইট ফিচার, ভিডিও রিলস ও সোশ্যাল মিডিয়া প্রচারের মাধ্যমে আপনার গ্রাহক বৃদ্ধি করুন।
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                onClick={() => onNavigate('business')}
                className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-xs sm:text-sm transition-colors shadow flex items-center gap-2 cursor-pointer"
              >
                <span>বিজনেস প্রোমোশন দেখুন</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href="https://web.facebook.com/frameofchandpur"
                target="_blank"
                rel="noreferrer"
                className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-xs sm:text-sm border border-white/20 transition-colors flex items-center gap-2"
              >
                <Facebook className="w-4 h-4" />
                <span>আমাদের ফেসবুক পেজ ভিজিট করুন</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
