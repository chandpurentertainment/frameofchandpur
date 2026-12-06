import React, { useState, useMemo } from 'react';
import { Place } from '../types';
import { PLACES_DATA } from '../data/mockData';
import { AdminPhotoPlaceholder } from '../components/common/AdminPhotoPlaceholder';
import { ShareLinkButton } from '../components/common/ShareLinkButton';
import { buildFullShareUrl } from '../utils/router';
import {
  MapPin,
  Clock,
  Ticket,
  Filter,
  Plus,
  Compass,
  ArrowRight,
  LayoutGrid,
  List,
  Camera,
  Star,
  Search,
  X,
  Play
} from 'lucide-react';

interface PlacesPageProps {
  places?: Place[];
  onSelectPlace: (place: Place) => void;
  onAddToMap: (place: Place) => void;
  onOpenAdmin?: () => void;
}

export const PlacesPage: React.FC<PlacesPageProps> = ({
  places,
  onSelectPlace,
  onAddToMap,
  onOpenAdmin,
}) => {
  const [selectedUpazila, setSelectedUpazila] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const dataSource = places || PLACES_DATA;

  const filteredPlaces = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return dataSource.filter((place) => {
      // Only show published places on public list
      if (place.published === false) return false;

      const matchUpazila =
        selectedUpazila === 'all' || place.upazila === selectedUpazila;
      const matchCat =
        selectedCategory === 'all' || place.category === selectedCategory;

      const matchSearch =
        !query ||
        place.titleBn.toLowerCase().includes(query) ||
        (place.titleEn && place.titleEn.toLowerCase().includes(query)) ||
        (place.upazilaNameBn && place.upazilaNameBn.toLowerCase().includes(query)) ||
        (place.upazila && place.upazila.toLowerCase().includes(query)) ||
        (place.locationDescription && place.locationDescription.toLowerCase().includes(query)) ||
        (place.tagline && place.tagline.toLowerCase().includes(query)) ||
        (place.description && place.description.toLowerCase().includes(query));

      return matchUpazila && matchCat && matchSearch;
    });
  }, [dataSource, selectedUpazila, selectedCategory, searchQuery]);

  const getCoverUrl = (place: Place): string | null => {
    if (place.coverImage && typeof place.coverImage === 'object' && place.coverImage.url) {
      return place.coverImage.url;
    }
    if (typeof place.coverImage === 'string' && place.coverImage) {
      return place.coverImage;
    }
    return null;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 uppercase tracking-wider">
            <Compass className="w-3.5 h-3.5" />
            <span>ট্যুরিজম ডিরেক্টরি</span>
            <span>·</span>
            <span>Chandpur Destinations</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-stone-900 tracking-tight">
            চাঁদপুরের দর্শনীয় স্থানসমূহ
          </h1>
          <p className="text-sm sm:text-base text-stone-600 max-w-2xl leading-[1.48] text-justify">
            পদ্মা-মেঘনা-ডাকাতিয়ার মোহনা থেকে ঐতিহাসিক জমিদার বাড়ি ও নদীর বিস্তীর্ণ বালুচর। চাঁদপুরের প্রতিটি উপজেলায় লুকিয়ে থাকা পর্যটনের সেরা ঠিকানা।
          </p>
        </div>

        {/* Header Actions: Share Page + Admin Jump */}
        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto shrink-0">
          <ShareLinkButton
            url={buildFullShareUrl('places')}
            title="চাঁদপুরের দর্শনীয় স্থানসমূহ • ফ্রেম অব চাঁদপুর"
            label="পেজ লিংক শেয়ার"
          />
          {onOpenAdmin && (
            <button
              onClick={onOpenAdmin}
              className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-stone-100 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-xs transition-colors shrink-0 cursor-pointer"
              title="নতুন স্থান ও ছবি যোগ করুন"
            >
              <Camera className="w-4 h-4 text-emerald-400" />
              <span>Places & Images পরিচালনা</span>
              <span className="bg-emerald-800 text-white text-[9px] px-1.5 py-0.2 rounded font-bold">CMS</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200/80 shadow-xs space-y-4">
        {/* Search Input Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="নাম বা উপজেলা দিয়ে দর্শনীয় স্থান খুঁজুন... যেমন: বড় স্টেশন, লোহাগড় মঠ, বড়কুল জমিদার বাড়ি, মেঘনা মোহনা..."
            className="w-full pl-10 pr-10 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900 placeholder:text-stone-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 transition-all font-sans"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700 rounded-md transition-colors cursor-pointer"
              title="অনুসন্ধান মুছুন"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Upazila Tabs & View Toggle */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs pb-1 w-full sm:w-auto">
            <span className="font-semibold text-stone-600 shrink-0 mr-1 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" />
              উপজেলা:
            </span>
            {[
              { id: 'all', label: 'সব এলাকা' },
              { id: 'sadar', label: 'চাঁদপুর সদর' },
              { id: 'faridganj', label: 'ফরিদগঞ্জ' },
              { id: 'haimchar', label: 'হাইমচর' },
              { id: 'hajiganj', label: 'হাজীগঞ্জ' },
              { id: 'matlab-uttar', label: 'মতলব উত্তর' },
              { id: 'matlab-dakshin', label: 'মতলব দক্ষিণ' },
              { id: 'kachua', label: 'কচুয়া' },
              { id: 'shahrasti', label: 'শাহরাস্তি' },
            ].map((u) => (
              <button
                key={u.id}
                onClick={() => setSelectedUpazila(u.id)}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors font-medium cursor-pointer ${
                  selectedUpazila === u.id
                    ? 'bg-emerald-900 text-white shadow-xs'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {u.label}
              </button>
            ))}
          </div>

          {/* Grid / List Mode */}
          <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl self-end sm:self-auto shrink-0">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-500 hover:text-stone-900'
              }`}
              title="গ্রিড ভিউ"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-500 hover:text-stone-900'
              }`}
              title="লিস্ট ভিউ"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Tabs & Results Counter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-stone-100">
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs pb-1 sm:pb-0">
            <span className="font-semibold text-stone-600 shrink-0 mr-1">ধরণ:</span>
            {[
              { id: 'all', label: 'সব ক্যাটাগরি' },
              { id: 'river', label: 'নদী ও মোহনা' },
              { id: 'historical', label: 'ঐতিহাসিক ও প্রত্নতত্ত্ব' },
              { id: 'nature', label: 'প্রকৃতি ও চর' },
              { id: 'monument', label: 'স্মৃতিসৌধ' },
              { id: 'culture', label: 'স্থাপত্য ও ধর্মীয়' },
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-2.5 py-1 rounded-md whitespace-nowrap transition-colors font-medium cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-amber-900 text-white'
                    : 'text-stone-500 hover:text-stone-900 hover:bg-stone-100'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="text-xs text-stone-600 shrink-0">
            মোট <span className="font-bold text-emerald-900">{filteredPlaces.length}</span> টি স্থান পাওয়া গেছে
          </div>
        </div>
      </div>

      {/* Places Display */}
      {filteredPlaces.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-stone-200 text-stone-500 space-y-3">
          <MapPin className="w-10 h-10 text-stone-300 mx-auto" />
          <h3 className="font-bold text-lg text-stone-800">কোনো স্থান খুঁজে পাওয়া যায়নি</h3>
          <p className="text-sm text-stone-600 max-w-md mx-auto">
            {searchQuery
              ? `"${searchQuery}" এর সাথে মিলে এমন কোনো স্থান পাওয়া যায়নি।`
              : 'নির্বাচিত ফিল্টারের সাথে মিলে এমন কোনো স্থান পাওয়া যায়নি।'}
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedUpazila('all');
              setSelectedCategory('all');
            }}
            className="mt-2 px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            সব দর্শনীয় স্থান দেখুন (রিসেট)
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPlaces.map((place) => {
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
                <div
                  onClick={() => onSelectPlace(place)}
                  className="relative aspect-[16/10] overflow-hidden bg-stone-950 cursor-pointer"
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
                      {place.featured && (
                        <div className="absolute top-2 right-2 bg-amber-500 text-stone-950 px-2 py-0.5 rounded text-[10px] font-bold shadow-xs flex items-center gap-1">
                          <Star className="w-3 h-3 fill-stone-950 text-stone-950" />
                          <span>ফিচার্ড</span>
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
                  <div className="space-y-2 cursor-pointer" onClick={() => onSelectPlace(place)}>
                    <div className="flex items-center justify-between text-sm text-stone-500">
                      <span className="font-bold text-emerald-800 text-sm">{place.upazilaNameBn}</span>
                      <span className="text-xs bg-stone-100 px-2 py-0.5 rounded text-stone-600 font-medium">{place.bestTimeToVisit.split(' ')[0]}</span>
                    </div>
                    <h3 className="font-serif font-bold text-2xl sm:text-3xl text-stone-900 group-hover:text-emerald-950 transition-colors">
                      {place.titleBn}
                    </h3>
                    <p className="text-sm text-stone-400 font-medium">
                      {place.titleEn}
                    </p>
                    <p className="text-lg text-stone-700 leading-[1.46] line-clamp-2 mt-1 text-justify">
                      {place.tagline || place.description}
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

                    <button
                      onClick={() => onAddToMap(place)}
                      className="p-2.5 bg-emerald-50 text-emerald-900 hover:bg-emerald-800 hover:text-white rounded-xl transition-colors cursor-pointer"
                      title="পছন্দের তালিকায় সংরক্ষণ করুন"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div className="space-y-4">
          {filteredPlaces.map((place) => {
            const coverUrl = getCoverUrl(place);
            const photographer =
              place.coverImage && typeof place.coverImage === 'object'
                ? place.coverImage.photographer
                : null;

            return (
              <div
                key={place.id}
                className="bg-white rounded-2xl overflow-hidden border border-stone-200/80 shadow-xs hover:shadow-md transition-all p-5 flex flex-col sm:flex-row items-center gap-5 group"
              >
                <div
                  onClick={() => onSelectPlace(place)}
                  className="w-full sm:w-56 aspect-[16/10] sm:aspect-square rounded-xl overflow-hidden shrink-0 cursor-pointer bg-stone-950 relative"
                >
                  {coverUrl ? (
                    <div className="relative w-full h-full">
                      <img
                        src={coverUrl}
                        alt={place.titleBn}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      {photographer && (
                        <div className="absolute bottom-1.5 left-1.5 bg-black/60 backdrop-blur-xs px-2 py-0.5 rounded text-[10px] text-stone-200">
                          ছবি: {photographer}
                        </div>
                      )}
                    </div>
                  ) : (
                    <AdminPhotoPlaceholder
                      title={place.titleBn}
                      categoryName={place.upazilaNameBn}
                      aspectRatio="aspect-square"
                    />
                  )}
                  {place.videoUrl && (
                    <div className="absolute top-2 left-2 bg-amber-400 text-stone-950 px-2.5 py-0.5 rounded-full text-[11px] font-bold shadow-xs flex items-center gap-1 z-20">
                      <Play className="w-3 h-3 fill-stone-950" />
                      <span>ভিডিও</span>
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-2.5 cursor-pointer w-full" onClick={() => onSelectPlace(place)}>
                  <div className="flex items-center gap-2 text-sm text-emerald-800 font-bold">
                    <MapPin className="w-4 h-4" />
                    <span>{place.upazilaNameBn}</span>
                    <span>·</span>
                    <span className="text-stone-500 font-normal text-sm">{place.locationDescription}</span>
                  </div>
                  <h3 className="font-serif font-bold text-2xl sm:text-3xl text-stone-900 group-hover:text-emerald-950">
                    {place.titleBn}
                  </h3>
                  <p className="text-lg text-stone-700 leading-[1.46] line-clamp-2 text-justify">
                    {place.description}
                  </p>
                  <div className="flex items-center gap-4 text-base sm:text-lg text-stone-600 pt-1">
                    <span>ভ্রমণের সময়: <strong className="text-stone-900">{place.bestTimeToVisit}</strong></span>
                    <span>·</span>
                    <span>ফি: <strong className="text-stone-900">{place.entryFee}</strong></span>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center gap-2.5 w-full sm:w-auto shrink-0 justify-end">
                  <button
                    onClick={() => onSelectPlace(place)}
                    className="flex-1 sm:flex-initial px-6 py-3 bg-emerald-900 hover:bg-emerald-950 text-white font-bold text-lg rounded-xl transition-colors cursor-pointer shadow-xs"
                  >
                    বিস্তারিত দেখুন
                  </button>
                  <div className="flex items-center gap-2">
                    <ShareLinkButton
                      url={buildFullShareUrl('places', place.id)}
                      title={`${place.titleBn} - ফ্রেম অব চাঁদপুর`}
                      variant="icon"
                    />
                    <button
                      onClick={() => onAddToMap(place)}
                      className="p-2.5 bg-stone-100 hover:bg-emerald-50 text-stone-700 hover:text-emerald-900 rounded-xl transition-colors cursor-pointer"
                      title="পছন্দের তালিকায় সংরক্ষণ করুন"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
