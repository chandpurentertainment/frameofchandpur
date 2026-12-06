import React, { useState, useMemo, useEffect } from 'react';
import { FoodItem } from '../types';
import { FOOD_DATA } from '../data/mockData';
import { AdminPhotoPlaceholder } from '../components/common/AdminPhotoPlaceholder';
import { VideoPlayerModal } from '../components/common/VideoPlayerModal';
import { ShareLinkButton } from '../components/common/ShareLinkButton';
import { parseVideoUrl } from '../utils/videoEmbed';
import { buildFullShareUrl, copyTextReliably } from '../utils/router';
import {
  UtensilsCrossed,
  Fish,
  Sparkles,
  MapPin,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  Filter,
  ArrowLeft,
  Share2,
  X,
  Camera,
  Info,
  DollarSign,
  Play,
  Video
} from 'lucide-react';

interface FoodPageProps {
  foods?: FoodItem[];
  initialFoodId?: string;
  onSelectFoodId?: (foodId?: string) => void;
}

export const FoodPage: React.FC<FoodPageProps> = ({ foods, initialFoodId, onSelectFoodId }) => {
  const [activeCategory, setActiveCategory] = useState<'all' | 'ilish' | 'sweet' | 'traditional'>('all');
  const [selectedUpazila, setSelectedUpazila] = useState<string>('all');
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [showVideoPlayer, setShowVideoPlayer] = useState(false);
  const [copied, setCopied] = useState(false);

  const foodSource = foods && foods.length > 0 ? foods : FOOD_DATA;

  const openFoodDetail = (food: FoodItem) => {
    setSelectedFood(food);
    onSelectFoodId?.(food.id);
  };

  const closeFoodDetail = () => {
    setSelectedFood(null);
    onSelectFoodId?.(undefined);
  };

  useEffect(() => {
    setShowVideoPlayer(false);
  }, [selectedFood?.id]);

  // Sync initialFoodId when navigated from URL, Home Page, or browser Back/Forward
  useEffect(() => {
    if (initialFoodId) {
      const found = foodSource.find((f) => f.id === initialFoodId);
      if (found) {
        setSelectedFood(found);
      }
    } else {
      setSelectedFood(null);
    }
  }, [initialFoodId, foodSource]);

  // Lock scroll and listen to Escape key when full-page food detail is active
  useEffect(() => {
    if (selectedFood) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          if (showVideoPlayer) {
            setShowVideoPlayer(false);
          } else {
            closeFoodDetail();
          }
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = '';
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [selectedFood, showVideoPlayer]);

  const handleShareFood = async (food: FoodItem) => {
    const shareUrl = buildFullShareUrl('food', food.id);
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${food.titleBn} - চাঁদপুরের বিখ্যাত খাবার`,
          text: `${food.titleBn}: ${food.description.slice(0, 100)}...`,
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

  const filteredFood = useMemo(() => {
    return foodSource.filter((item) => {
      const matchCategory = activeCategory === 'all' || item.category === activeCategory;
      const matchUpazila = selectedUpazila === 'all' || item.upazila === selectedUpazila;
      return matchCategory && matchUpazila;
    });
  }, [foodSource, activeCategory, selectedUpazila]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
      {/* 1. Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 uppercase tracking-wider">
            <UtensilsCrossed className="w-3.5 h-3.5" />
            <span>ঐতিহ্যবাহী স্বাদ ও রন্ধনশিল্প</span>
            <span>·</span>
            <span>Authentic Taste of Chandpur</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-stone-900 tracking-tight">
            চাঁদপুরের বিখ্যাত খাবার ও স্বাদ ঐতিহ্য
          </h1>
          <p className="text-base sm:text-lg text-stone-700 max-w-3xl leading-[1.48] text-justify">
            পদ্মা-মেঘনার তাজা সরিষা ইলিশ ও গরম কড়াই ভাজা, মতলবের শতবর্ষের খাঁটি ছানার ক্ষীর, ওয়ান মিনিটের আইসক্রিম, ফরিদগঞ্জের আউয়ালের মিষ্টি, হাইমচরের মিষ্টি পান এবং কচুয়ার বিষমুক্ত রসালো বড়ই।
          </p>
        </div>

        <ShareLinkButton
          url={buildFullShareUrl('food')}
          title="চাঁদপুরের বিখ্যাত খাবার • ফ্রেম অব চাঁদপুর"
          label="পেজ লিংক শেয়ার"
          className="self-start md:self-auto shrink-0"
        />
      </div>

      {/* 2. SPECIAL FEATURE: Masterclass on Authentic Chandpur Hilsa */}
      <div className="bg-[#182a24] text-white rounded-3xl p-6 sm:p-10 border border-emerald-800/40 shadow-xl space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-emerald-800/60 pb-6">
          <div className="space-y-1">
            <span className="text-sm font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-2">
              <Fish className="w-5 h-5" />
              <span>ফ্রেম অব চাঁদপুর খাদ্য নির্দেশিকা</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white">
              আসল চাঁদপুরের মেঘনা-পদ্মার ইলিশ চেনার উপায়
            </h2>
          </div>
          <div className="bg-emerald-900/80 px-4 py-2 rounded-xl border border-amber-300/30 text-sm text-amber-300 font-medium">
            নদীর মিষ্টি পানির ভৌগোলিক নির্দেশক (GI) গৌরব
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-base text-amber-200">
          <div className="bg-white/5 p-5 rounded-2xl border border-white/10 space-y-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-800 text-amber-300 flex items-center justify-center font-bold text-base">
              ১
            </div>
            <h3 className="font-bold text-white text-lg">গোলাকার পেট ও চওড়া দেহ</h3>
            <p className="text-amber-300 leading-[1.48] text-base text-justify">
              সাগরের ইলিশ লম্বাটে হলেও চাঁদপুরের মিষ্টি পানিতে অবস্থানরত মেঘনার ইলিশের পিঠ বাঁকানো ও পেট তুলনামূলক চওড়া থাকে।
            </p>
          </div>

          <div className="bg-white/5 p-5 rounded-2xl border border-white/10 space-y-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-800 text-amber-300 flex items-center justify-center font-bold text-base">
              ২
            </div>
            <h3 className="font-bold text-white text-lg">রূপার মতো চকচকে আঁশ</h3>
            <p className="text-amber-300 leading-[1.48] text-base text-justify">
              টাটকা মেঘনার ইলিশের গায়ে হালকা গোলাপি আভা ও চোখের রঙ স্পষ্ট স্বচ্ছ থাকে। কোনো কৃত্রিম বরফের গন্ধ থাকবে না।
            </p>
          </div>

          <div className="bg-white/5 p-5 rounded-2xl border border-white/10 space-y-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-800 text-amber-300 flex items-center justify-center font-bold text-base">
              ৩
            </div>
            <h3 className="font-bold text-white text-lg">রান্নার স্বাভাবিক তেলের সুবাস</h3>
            <p className="text-amber-300 leading-[1.48] text-base text-justify">
              চাঁদপুরের ইলিশ ভাজলে আলাদা তেলের প্রয়োজন হয় না; মাছের নিজস্ব চর্বির সুগন্ধে পুরো চারপাশ মুখরিত হয়ে ওঠে।
            </p>
          </div>
        </div>
      </div>

      {/* 3. FILTER CONTROLS: Category & Place */}
      <div className="bg-white p-5 rounded-3xl border border-stone-200/80 shadow-xs space-y-4">
        {/* Place (Upazila) Filter */}
        <div className="flex items-center gap-2 overflow-x-auto text-sm pb-1">
          <span className="font-bold text-stone-850 shrink-0 mr-1 flex items-center gap-1.5 text-base">
            <MapPin className="w-4 h-4 text-emerald-800" />
            স্থান / উপজেলা:
          </span>
          {[
            { id: 'all', label: 'সব স্থান (৬টি ঐতিহ্য)' },
            { id: 'sadar', label: 'চাঁদপুর সদর (ইলিশ ও আইসক্রিম)' },
            { id: 'matlab-dakshin', label: 'মতলব দক্ষিণ (ক্ষীর ও রসগোল্লা)' },
            { id: 'faridganj', label: 'ফরিদগঞ্জ (আউয়ালের মিষ্টি)' },
            { id: 'haimchar', label: 'হাইমচর (মিষ্টি পান)' },
            { id: 'kachua', label: 'কচুয়া (বড়ই ও কুল)' },
          ].map((u) => (
            <button
              key={u.id}
              onClick={() => setSelectedUpazila(u.id)}
              className={`px-3.5 py-1.5 rounded-xl whitespace-nowrap transition-colors font-medium text-sm sm:text-base cursor-pointer ${
                selectedUpazila === u.id
                  ? 'bg-emerald-900 text-white shadow'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {u.label}
            </button>
          ))}
        </div>

        {/* Category Filter */}
        <div className="flex items-center gap-2 overflow-x-auto text-sm pt-2 border-t border-stone-100">
          <span className="font-bold text-stone-850 shrink-0 mr-1 flex items-center gap-1.5 text-base">
            <Filter className="w-4 h-4 text-amber-800" />
            খাবারের ধরণ:
          </span>
          <button
            onClick={() => setActiveCategory('all')}
            className={`px-3.5 py-1.5 rounded-xl font-medium transition-colors text-sm sm:text-base cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-amber-900 text-white shadow'
                : 'bg-stone-50 border border-stone-200 text-stone-700 hover:bg-stone-100'
            }`}
          >
            সব ক্যাটাগরি
          </button>
          <button
            onClick={() => setActiveCategory('ilish')}
            className={`px-3.5 py-1.5 rounded-xl font-medium transition-colors text-sm sm:text-base cursor-pointer ${
              activeCategory === 'ilish'
                ? 'bg-amber-900 text-white shadow'
                : 'bg-stone-50 border border-stone-200 text-stone-700 hover:bg-stone-100'
            }`}
          >
            ইলিশের পদসমূহ
          </button>
          <button
            onClick={() => setActiveCategory('sweet')}
            className={`px-3.5 py-1.5 rounded-xl font-medium transition-colors text-sm sm:text-base cursor-pointer ${
              activeCategory === 'sweet'
                ? 'bg-amber-900 text-white shadow'
                : 'bg-stone-50 border border-stone-200 text-stone-700 hover:bg-stone-100'
            }`}
          >
            ঐতিহ্যবাহী মিষ্টান্ন ও আইসক্রিম
          </button>
          <button
            onClick={() => setActiveCategory('traditional')}
            className={`px-3.5 py-1.5 rounded-xl font-medium transition-colors text-sm sm:text-base cursor-pointer ${
              activeCategory === 'traditional'
                ? 'bg-amber-900 text-white shadow'
                : 'bg-stone-50 border border-stone-200 text-stone-700 hover:bg-stone-100'
            }`}
          >
            লোকজ কৃষিপণ্য ও পান
          </button>
        </div>
      </div>

      {/* 4. FOODS GRID (বক্স আকারে দর্শনীয় স্থানের মতোই কার্ড গ্রিড) */}
      {filteredFood.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl border border-stone-200 text-stone-500 space-y-2">
          <UtensilsCrossed className="w-8 h-8 text-stone-400 mx-auto" />
          <p className="font-bold text-lg text-stone-800">কোনো খাবার পদ পাওয়া যায়নি</p>
          <p className="text-base text-stone-600">ফিল্টার পরিবর্তন করে আবার চেষ্টা করুন।</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {filteredFood.map((food) => (
            <div
              key={food.id}
              className="bg-white rounded-3xl overflow-hidden border border-stone-200/90 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between group"
            >
              {/* Photo Box */}
              <div
                className="relative aspect-[16/10] bg-stone-100 overflow-hidden cursor-pointer"
                onClick={() => openFoodDetail(food)}
              >
                {food.isRealPhotoUploaded && food.image ? (
                  <img
                    src={food.image}
                    alt={food.titleBn}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                ) : (
                  <AdminPhotoPlaceholder
                    title={food.titleBn}
                    categoryName={food.upazilaNameBn || food.origin}
                    aspectRatio="aspect-[16/10]"
                  />
                )}

                {/* Location Badge */}
                <div className="absolute top-3 left-3 flex items-center gap-1.5">
                  <span className="px-3 py-1 rounded-full bg-emerald-900/90 text-amber-300 font-bold text-xs backdrop-blur-xs flex items-center gap-1 shadow">
                    <MapPin className="w-3.5 h-3.5 text-amber-300" />
                    <span>{food.upazilaNameBn || food.origin}</span>
                  </span>
                </div>

                {parseVideoUrl(food.videoUrl) && (
                  <div className="absolute top-3 right-3">
                    <span className="px-2.5 py-1 rounded-full bg-amber-400 text-stone-950 font-bold text-xs flex items-center gap-1 shadow">
                      <Play className="w-3 h-3 fill-stone-950" />
                      <span>ভিডিও</span>
                    </span>
                  </div>
                )}
              </div>

              {/* Card Body */}
              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2 cursor-pointer" onClick={() => openFoodDetail(food)}>
                  <div className="flex items-center justify-between text-sm text-stone-500">
                    <span className="text-xs font-semibold text-amber-900 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                      {food.origin}
                    </span>
                    <span className="text-sm font-bold text-emerald-900">{food.priceRange}</span>
                  </div>

                  <h3 className="font-serif font-bold text-2xl sm:text-3xl text-stone-900 group-hover:text-emerald-950 transition-colors">
                    {food.titleBn}
                  </h3>
                  <p className="text-sm text-stone-400 font-medium">
                    {food.titleEn}
                  </p>
                  <p className="text-lg text-stone-700 leading-[1.48] line-clamp-2 mt-1 text-justify">
                    {food.description}
                  </p>
                </div>

                {/* Button: "বিস্তারিত দেখুন" & Share Button */}
                <div className="pt-3.5 border-t border-stone-100 flex items-center gap-2">
                  <button
                    onClick={() => openFoodDetail(food)}
                    className="flex-1 py-3 bg-stone-100 hover:bg-emerald-900 hover:text-white text-stone-900 font-bold text-lg rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs group"
                  >
                    <span>বিস্তারিত দেখুন</span>
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                  <ShareLinkButton
                    url={buildFullShareUrl('food', food.id)}
                    title={`${food.titleBn} - চাঁদপুরের বিখ্যাত খাবার`}
                    variant="icon"
                    className="p-3"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 5. FULL-PAGE FOOD DETAILS VIEW (এক পাতায় সুন্দর করে ডিটেইলস) */}
      {selectedFood && (
        <div className="fixed inset-0 z-50 bg-[#FAF8F5] overflow-y-auto text-stone-900 animate-in fade-in duration-200">
          {/* Sticky Top Navigation Bar */}
          <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200/90 py-3.5 px-4 sm:px-8 shadow-xs flex items-center justify-between gap-4">
            <button
              onClick={closeFoodDetail}
              className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-900 font-bold text-base sm:text-lg flex items-center gap-2 transition-all cursor-pointer shadow-xs shrink-0"
            >
              <ArrowLeft className="w-5 h-5 text-emerald-800" />
              <span>ফিরে যান</span>
            </button>

            <div className="hidden md:flex items-center gap-2 truncate max-w-lg">
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-sm font-bold shrink-0">
                {selectedFood.upazilaNameBn || selectedFood.origin}
              </span>
              <span className="font-serif font-bold text-lg text-stone-900 truncate">
                {selectedFood.titleBn}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {parseVideoUrl(selectedFood.videoUrl) && (
                <button
                  onClick={() => setShowVideoPlayer(true)}
                  className="px-3.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 transition-colors flex items-center gap-1.5 cursor-pointer font-bold text-sm sm:text-base shadow-xs"
                >
                  <Play className="w-4 h-4 fill-stone-950" />
                  <span>ভিডিও দেখুন</span>
                </button>
              )}

              <button
                onClick={() => handleShareFood(selectedFood)}
                className="px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 transition-colors flex items-center gap-2 cursor-pointer font-bold text-base"
                title="লিংক কপি বা শেয়ার করুন"
              >
                <Share2 className="w-4 h-4 text-emerald-800" />
                <span className="hidden sm:inline">{copied ? 'কপি হয়েছে!' : 'শেয়ার'}</span>
              </button>

              <button
                onClick={closeFoodDetail}
                className="p-2.5 rounded-xl bg-stone-100 hover:bg-rose-50 hover:text-rose-700 text-stone-600 transition-colors cursor-pointer"
                title="বন্ধ করুন"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </header>

          {/* Cinematic Food Hero Banner */}
          <div className="relative w-full bg-stone-950">
            {selectedFood.isRealPhotoUploaded && selectedFood.image ? (
              <div className="relative h-[360px] sm:h-[480px] lg:h-[560px] w-full max-w-7xl mx-auto overflow-hidden">
                <img
                  src={selectedFood.image}
                  alt={selectedFood.titleBn}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/45 to-stone-950/20" />

                {selectedFood.photoCredit && (
                  <div className="absolute top-5 left-5 bg-black/70 backdrop-blur-md px-3.5 py-1.5 rounded-xl text-sm text-stone-100 border border-white/15 z-20 flex items-center gap-2 shadow-lg">
                    <Camera className="w-4 h-4 text-amber-300" />
                    <span>আলোকচিত্রী: <strong>{selectedFood.photoCredit}</strong></span>
                  </div>
                )}

                <div className="absolute bottom-6 sm:bottom-12 left-4 sm:left-10 right-4 sm:right-10 text-white z-20 max-w-4xl space-y-2">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-900/85 backdrop-blur-xs text-sm sm:text-base text-amber-300 font-semibold border border-emerald-700/60 shadow-md">
                    <MapPin className="w-4 h-4 text-amber-300" />
                    <span>{selectedFood.upazilaNameBn || 'চাঁদপুর'}</span>
                    <span>·</span>
                    <span>{selectedFood.origin}</span>
                  </div>
                  <h1 className="text-3xl sm:text-5xl lg:text-6xl font-serif font-bold text-white drop-shadow-md leading-tight">
                    {selectedFood.titleBn}
                  </h1>
                  <p className="text-base sm:text-xl text-stone-200 font-light tracking-wide">
                    {selectedFood.titleEn}
                  </p>
                </div>
              </div>
            ) : (
              <div className="max-w-7xl mx-auto py-8 px-4">
                <AdminPhotoPlaceholder
                  title={selectedFood.titleBn}
                  categoryName={selectedFood.upazilaNameBn || selectedFood.origin}
                  locationName={selectedFood.origin}
                  aspectRatio="aspect-[16/9]"
                  className="min-h-[280px]"
                />
              </div>
            )}
          </div>

          {/* Full Page Content Area (Large, High-Contrast Typography) */}
          <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-12">
            {/* Quick Price & Origin Overview */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 bg-white p-6 sm:p-8 rounded-3xl border border-stone-200/90 shadow-xs">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0 shadow-inner">
                  <MapPin className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-stone-500 text-sm sm:text-base uppercase tracking-wider">
                    ঐতিহ্যবাহী এলাকা ও উৎস
                  </p>
                  <p className="text-stone-900 font-bold text-xl sm:text-2xl">
                    {selectedFood.upazilaNameBn || 'চাঁদপুর সদর'} ({selectedFood.origin})
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-800 flex items-center justify-center shrink-0 shadow-inner">
                  <UtensilsCrossed className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-stone-500 text-sm sm:text-base uppercase tracking-wider">
                    বর্তমান বাজারদর / আনুমানিক মূল্য
                  </p>
                  <p className="text-stone-900 font-bold text-xl sm:text-2xl">{selectedFood.priceRange}</p>
                </div>
              </div>
            </div>

            {/* Video Watch Spotlight Box if videoUrl is set */}
            {parseVideoUrl(selectedFood.videoUrl) && (
              <div className="bg-gradient-to-r from-[#13231c] via-[#182a24] to-[#13231c] rounded-3xl p-6 sm:p-8 border border-emerald-800/60 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-amber-400 text-stone-950 flex items-center justify-center shrink-0 shadow-md">
                    <Video className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                      {parseVideoUrl(selectedFood.videoUrl)?.platform === 'youtube'
                        ? 'YouTube ভিডিও'
                        : parseVideoUrl(selectedFood.videoUrl)?.platform === 'facebook'
                        ? 'Facebook ভিডিও'
                        : 'ভিডিও শোকেস'}
                    </span>
                    <h3 className="text-xl sm:text-2xl font-serif font-bold text-white">
                      {selectedFood.titleBn}-এর সরাসরি ভিডিও দেখুন
                    </h3>
                    <p className="text-sm sm:text-base text-amber-300 font-medium">
                      "ভিডিও দেখুন" বাটনে ক্লিক করলেই এই খাবারের ভিডিও সরাসরি চালু হবে।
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

            {/* Detailed Story & Taste Characteristics */}
            <article className="space-y-5 bg-white p-7 sm:p-10 rounded-3xl border border-stone-200/90 shadow-xs">
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 border-b border-stone-200 pb-3 flex items-center gap-3">
                <Info className="w-7 h-7 text-emerald-800" />
                <span>খাবারের পূর্ণাঙ্গ বিবরণ ও স্বাদ-বৈশিষ্ট্য</span>
              </h2>
              <div className="text-xl sm:text-2xl text-stone-850 leading-[1.5] font-normal whitespace-pre-line space-y-2.5 text-justify">
                {selectedFood.description}
              </div>
            </article>

            {/* Authenticity Tip */}
            {selectedFood.authenticityTip && (
              <section className="space-y-4 bg-amber-50/80 p-7 sm:p-10 rounded-3xl border border-amber-200/90 shadow-xs">
                <h2 className="text-2xl sm:text-3xl font-serif font-bold text-amber-950 flex items-center gap-3">
                  <ShieldCheck className="w-7 h-7 text-amber-800" />
                  <span>আসল স্বাদ ও খাঁটি চেনার বিশেষ টিপ</span>
                </h2>
                <div className="text-xl sm:text-2xl text-stone-850 leading-[1.5] font-normal whitespace-pre-line text-justify">
                  {selectedFood.authenticityTip}
                </div>
              </section>
            )}

            {/* Where to Get (Famous Spots) */}
            {selectedFood.famousSpots && selectedFood.famousSpots.length > 0 && (
              <section className="space-y-5 bg-white p-7 sm:p-10 rounded-3xl border border-stone-200/90 shadow-xs">
                <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 flex items-center gap-3">
                  <MapPin className="w-7 h-7 text-emerald-800" />
                  <span>কোথায় পাওয়া যায় (আসল ও নির্ভরযোগ্য ঠিকানা)</span>
                </h2>

                <div className="space-y-4">
                  {selectedFood.famousSpots.map((spot, i) => (
                    <div
                      key={i}
                      className="p-5 rounded-2xl bg-stone-50 border border-stone-200/80 flex items-start gap-4"
                    >
                      <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-1" />
                      <div className="space-y-1">
                        <h4 className="text-xl sm:text-2xl font-bold text-stone-950">
                          {spot.name}
                        </h4>
                        <p className="text-lg text-stone-700">
                          ঠিকানা: {spot.location}
                        </p>
                        {spot.note && (
                          <p className="text-base sm:text-lg text-amber-900 font-medium pt-1">
                            ★ {spot.note}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Bottom Actions Card */}
            <div className="p-8 sm:p-10 bg-white rounded-3xl border border-stone-200/90 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-5">
              <button
                onClick={() => setSelectedFood(null)}
                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-900 font-bold text-lg sm:text-xl flex items-center justify-center gap-2.5 transition-all cursor-pointer shadow-xs"
              >
                <ArrowLeft className="w-5 h-5 text-emerald-800" />
                <span>সকল বিখ্যাত খাবারে ফিরে যান</span>
              </button>

              <button
                onClick={() => handleShareFood(selectedFood)}
                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-emerald-900 hover:bg-emerald-950 text-white font-bold text-lg sm:text-xl transition-all flex items-center justify-center gap-2.5 shadow-md cursor-pointer"
              >
                <Share2 className="w-5 h-5" />
                <span>বন্ধুদের সাথে শেয়ার করুন</span>
              </button>
            </div>
          </main>

          {/* Embedded YouTube / Facebook Video Player Modal */}
          <VideoPlayerModal
            isOpen={showVideoPlayer}
            videoUrl={selectedFood.videoUrl}
            title={selectedFood.titleBn}
            subtitle={selectedFood.upazilaNameBn || selectedFood.origin}
            onClose={() => setShowVideoPlayer(false)}
          />
        </div>
      )}
    </div>
  );
};
