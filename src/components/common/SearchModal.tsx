import React, { useState, useMemo } from 'react';
import { Search, X, MapPin, BookOpen, Utensils, Camera, ArrowRight } from 'lucide-react';
import { PLACES_DATA, STORIES_DATA, FOOD_DATA, PHOTOS_DATA } from '../../data/mockData';
import { PageId, Place } from '../../types';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (page: PageId, itemId?: string) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({ isOpen, onClose, onNavigate }) => {
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'places' | 'stories' | 'food' | 'photos'>('all');

  const results = useMemo(() => {
    if (!query.trim()) return { places: [], stories: [], food: [], photos: [] };
    const q = query.toLowerCase();

    // Load active published places from localStorage or default
    let activePlaces: Place[] = PLACES_DATA;
    try {
      const stored = localStorage.getItem('frame_of_chandpur_places');
      if (stored) {
        activePlaces = JSON.parse(stored);
      }
    } catch {
      // fallback
    }

    const places = (filterType === 'all' || filterType === 'places')
      ? activePlaces.filter(p => p.published !== false && (p.titleBn.toLowerCase().includes(q) || p.titleEn.toLowerCase().includes(q) || p.tagline.toLowerCase().includes(q) || p.upazilaNameBn.toLowerCase().includes(q)))
      : [];

    const stories = (filterType === 'all' || filterType === 'stories')
      ? STORIES_DATA.filter(s => s.titleBn.toLowerCase().includes(q) || s.excerpt.toLowerCase().includes(q) || s.category.toLowerCase().includes(q))
      : [];

    const food = (filterType === 'all' || filterType === 'food')
      ? FOOD_DATA.filter(f => f.titleBn.toLowerCase().includes(q) || f.titleEn.toLowerCase().includes(q) || f.description.toLowerCase().includes(q))
      : [];

    const photos = (filterType === 'all' || filterType === 'photos')
      ? PHOTOS_DATA.filter(p => p.titleBn.toLowerCase().includes(q) || p.photographer.toLowerCase().includes(q) || p.location.toLowerCase().includes(q))
      : [];

    return { places, stories, food, photos };
  }, [query, filterType]);

  const totalResults = results.places.length + results.stories.length + results.food.length + results.photos.length;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="bg-[#FAF8F5] w-full max-w-2xl rounded-2xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[85vh]">
        {/* Search Input Bar */}
        <div className="p-4 border-b border-stone-200 bg-white flex items-center gap-3">
          <Search className="w-5 h-5 text-emerald-800 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="চাঁদপুরের যেকোনো স্থান, ইলিশ, খাবার বা গল্প খুঁজুন..."
            autoFocus
            className="w-full bg-transparent text-stone-900 placeholder-stone-400 focus:outline-none text-base sm:text-lg"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 rounded-md text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="px-2 py-1 text-xs font-medium text-stone-500 hover:text-stone-800 rounded bg-stone-100 hover:bg-stone-200 transition-colors"
          >
            ESC
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="px-4 py-2 bg-stone-50 border-b border-stone-200 flex items-center gap-1 overflow-x-auto text-xs">
          <button
            onClick={() => setFilterType('all')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${filterType === 'all' ? 'bg-emerald-900 text-white' : 'text-stone-600 hover:bg-stone-200'}`}
          >
            সব ফলাফল
          </button>
          <button
            onClick={() => setFilterType('places')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${filterType === 'places' ? 'bg-emerald-900 text-white' : 'text-stone-600 hover:bg-stone-200'}`}
          >
            দর্শনীয় স্থান
          </button>
          <button
            onClick={() => setFilterType('food')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${filterType === 'food' ? 'bg-emerald-900 text-white' : 'text-stone-600 hover:bg-stone-200'}`}
          >
            খাবার ও ইলিশ
          </button>
          <button
            onClick={() => setFilterType('stories')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${filterType === 'stories' ? 'bg-emerald-900 text-white' : 'text-stone-600 hover:bg-stone-200'}`}
          >
            গল্প ও ঐতিহ্য
          </button>
          <button
            onClick={() => setFilterType('photos')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${filterType === 'photos' ? 'bg-emerald-900 text-white' : 'text-stone-600 hover:bg-stone-200'}`}
          >
            ফটোগ্রাফি
          </button>
        </div>

        {/* Results Container */}
        <div className="overflow-y-auto p-4 space-y-4">
          {!query.trim() ? (
            <div className="py-8 text-center text-stone-500 space-y-2">
              <p className="text-sm">খুঁজতে টাইপ করুন: যেমন “মোলহেড”, “ইলিশ”, “রূপসা” বা “হাইমচর”</p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {['বড় স্টেশন', 'ওয়ান মিনিট', 'রূপসা জমিদার বাড়ি', 'মেঘনা চর', 'সরিষা ইলিশ'].map((sample) => (
                  <button
                    key={sample}
                    onClick={() => setQuery(sample)}
                    className="px-2.5 py-1 text-xs bg-stone-200/70 hover:bg-emerald-100 hover:text-emerald-900 text-stone-700 rounded-md transition-colors"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          ) : totalResults === 0 ? (
            <div className="py-12 text-center text-stone-500">
              <p className="text-base font-medium text-stone-700">কোনো তথ্য পাওয়া যায়নি</p>
              <p className="text-xs text-stone-400 mt-1">ভিন্ন কোনো শব্দ দিয়ে আবার চেষ্টা করুন</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Places */}
              {results.places.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-emerald-950 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-700" /> দর্শনীয় স্থান ({results.places.length})
                  </h4>
                  <div className="space-y-1.5">
                    {results.places.map((place) => (
                      <div
                        key={place.id}
                        onClick={() => {
                          onNavigate('places', place.id);
                          onClose();
                        }}
                        className="p-2.5 bg-white hover:bg-emerald-50/70 border border-stone-200 rounded-lg cursor-pointer transition-colors flex items-center justify-between group"
                      >
                        <div className="flex items-center gap-3">
                          {(() => {
                            const coverUrl = place.coverImage && typeof place.coverImage === 'object'
                              ? place.coverImage.url
                              : typeof place.coverImage === 'string'
                              ? place.coverImage
                              : null;

                            return coverUrl ? (
                              <img
                                src={coverUrl}
                                alt={place.titleBn}
                                className="w-10 h-10 rounded-lg object-cover shrink-0 border border-stone-200"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center shrink-0 text-stone-400">
                                <Camera className="w-4 h-4" />
                              </div>
                            );
                          })()}
                          <div>
                            <p className="text-sm font-semibold text-stone-900 group-hover:text-emerald-900">{place.titleBn}</p>
                            <p className="text-xs text-stone-500">{place.upazilaNameBn} · {place.tagline}</p>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-emerald-800 transition-transform group-hover:translate-x-1" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Food */}
              {results.food.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-amber-950 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Utensils className="w-3.5 h-3.5 text-amber-700" /> খাবার ও স্বাদ ({results.food.length})
                  </h4>
                  <div className="space-y-1.5">
                    {results.food.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => {
                          onNavigate('food', item.id);
                          onClose();
                        }}
                        className="p-2.5 bg-white hover:bg-amber-50/70 border border-stone-200 rounded-lg cursor-pointer transition-colors flex items-center justify-between group"
                      >
                        <div className="flex items-center gap-3">
                          <img src={item.image} alt={item.titleBn} className="w-10 h-10 rounded object-cover" />
                          <div>
                            <p className="text-sm font-semibold text-stone-900 group-hover:text-amber-900">{item.titleBn}</p>
                            <p className="text-xs text-stone-500">{item.origin} · {item.priceRange}</p>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-amber-800 transition-transform group-hover:translate-x-1" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Stories */}
              {results.stories.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-teal-950 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-teal-700" /> গল্প ও ইতিহাস ({results.stories.length})
                  </h4>
                  <div className="space-y-1.5">
                    {results.stories.map((story) => (
                      <div
                        key={story.id}
                        onClick={() => {
                          onNavigate('stories', story.id);
                          onClose();
                        }}
                        className="p-2.5 bg-white hover:bg-teal-50/70 border border-stone-200 rounded-lg cursor-pointer transition-colors flex items-center justify-between group"
                      >
                        <div>
                          <p className="text-sm font-semibold text-stone-900 group-hover:text-teal-900">{story.titleBn}</p>
                          <p className="text-xs text-stone-500">{story.category} · {story.readTime}</p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-teal-800 transition-transform group-hover:translate-x-1" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Photos */}
              {results.photos.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-stone-950 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-stone-700" /> ফটোগ্রাফি ({results.photos.length})
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {results.photos.map((photo) => (
                      <div
                        key={photo.id}
                        onClick={() => {
                          onNavigate('photography', photo.id);
                          onClose();
                        }}
                        className="group relative rounded-lg overflow-hidden border border-stone-200 aspect-video cursor-pointer"
                      >
                        <img src={photo.imageUrl} alt={photo.titleBn} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-2 flex flex-col justify-end text-white">
                          <p className="text-xs font-medium truncate">{photo.titleBn}</p>
                          <p className="text-[10px] text-stone-300">ছবি: {photo.photographer}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
