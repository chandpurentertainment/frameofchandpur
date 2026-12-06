import React, { useState, useEffect } from 'react';
import { PhotoItem } from '../types';
import { PHOTOS_DATA } from '../data/mockData';
import { AdminPhotoPlaceholder } from '../components/common/AdminPhotoPlaceholder';
import { ShareLinkButton } from '../components/common/ShareLinkButton';
import { buildFullShareUrl } from '../utils/router';
import { Camera, Plus, Heart } from 'lucide-react';
import { PhotoLightboxModal } from '../components/common/PhotoLightboxModal';
import { SubmitPhotoModal } from '../components/common/SubmitPhotoModal';

interface PhotographyPageProps {
  initialPhotoId?: string;
  photos?: PhotoItem[];
  onSelectPhotoId?: (photoId?: string) => void;
}

export const PhotographyPage: React.FC<PhotographyPageProps> = ({
  initialPhotoId,
  photos,
  onSelectPhotoId,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const photosSource = photos && photos.length > 0 ? photos : PHOTOS_DATA;
  const [activePhoto, setActivePhoto] = useState<PhotoItem | null>(() => {
    return initialPhotoId ? photosSource.find((p) => p.id === initialPhotoId) || null : null;
  });
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);

  useEffect(() => {
    if (initialPhotoId) {
      const found = photosSource.find((p) => p.id === initialPhotoId);
      if (found) setActivePhoto(found);
    } else {
      setActivePhoto(null);
    }
  }, [initialPhotoId, photosSource]);

  const openPhoto = (photo: PhotoItem) => {
    setActivePhoto(photo);
    onSelectPhotoId?.(photo.id);
  };

  const closePhoto = () => {
    setActivePhoto(null);
    onSelectPhotoId?.(undefined);
  };

  const filteredPhotos = photosSource.filter((p) => {
    if (selectedCategory === 'all') return true;
    return p.category === selectedCategory;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-800 uppercase tracking-wider">
            <Camera className="w-3.5 h-3.5" />
            <span>ভিজ্যুয়াল আর্কাইভ</span>
            <span>·</span>
            <span>Frame of Chandpur Visuals</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-stone-900 tracking-tight">
            ফটোগ্রাফি ও ভিজ্যুয়াল গ্যালারি
          </h1>
          <p className="text-sm sm:text-base text-stone-600 max-w-2xl">
            মেঘনার উত্তাল ঢেউ, গোধূলির লাল আভা, শতবর্ষী রূপসা সিংহদ্বার এবং জেলেনাওয়ের রূপকথা। আমাদের আলোকচিত্রী দলের চোখে চাঁদপুরের ফ্রেম।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <ShareLinkButton
            url={buildFullShareUrl('photography')}
            title="ফটোগ্রাফি ও ভিজ্যুয়াল গ্যালারি • ফ্রেম অব চাঁদপুর"
            label="গ্যালারি লিংক"
          />
          <button
            onClick={() => setIsSubmitModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white font-semibold text-xs sm:text-sm transition-colors shadow flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>আপনার ছবি জমা দিন</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto text-xs pb-1">
        <button
          onClick={() => setSelectedCategory('all')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
            selectedCategory === 'all'
              ? 'bg-rose-900 text-white'
              : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
          }`}
        >
          সকল আলোকচিত্র ({PHOTOS_DATA.length})
        </button>
        <button
          onClick={() => setSelectedCategory('river')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
            selectedCategory === 'river'
              ? 'bg-rose-900 text-white'
              : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
          }`}
        >
          নদী ও জীবন
        </button>
        <button
          onClick={() => setSelectedCategory('sunset')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
            selectedCategory === 'sunset'
              ? 'bg-rose-900 text-white'
              : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
          }`}
        >
          সূর্যাস্তের ফ্রেম
        </button>
        <button
          onClick={() => setSelectedCategory('culture')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
            selectedCategory === 'culture'
              ? 'bg-rose-900 text-white'
              : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
          }`}
        >
          ঐতিহ্য ও প্রত্নতত্ত্ব
        </button>
        <button
          onClick={() => setSelectedCategory('streets')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
            selectedCategory === 'streets'
              ? 'bg-rose-900 text-white'
              : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
          }`}
        >
          শহুরে পোর্ট ও মাছঘাট
        </button>
      </div>

      {/* Photography Grid Wall */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredPhotos.map((photo) => (
          <div
            key={photo.id}
            onClick={() => openPhoto(photo)}
            className="group relative rounded-2xl overflow-hidden bg-stone-900 border border-stone-200 cursor-pointer shadow-xs hover:shadow-xl transition-all aspect-[4/3]"
          >
            {photo.isRealPhotoUploaded && photo.imageUrl ? (
              <>
                <img
                  src={photo.imageUrl}
                  alt={photo.titleBn}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/20 to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between text-white text-[11px]">
                  <span className="bg-black/60 backdrop-blur-md px-2 py-0.5 rounded font-medium">
                    {photo.location}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center gap-1 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded text-rose-300">
                      <Heart className="w-3 h-3 fill-rose-400 text-rose-400" />
                      <span>{photo.likes}</span>
                    </div>
                    <ShareLinkButton
                      url={buildFullShareUrl('photography', photo.id)}
                      title={`${photo.titleBn} - ফ্রেম অব চাঁদপুর`}
                      variant="icon"
                      className="!p-1.5 !bg-black/60 !text-white hover:!bg-emerald-800 backdrop-blur-md"
                    />
                  </div>
                </div>
                <div className="absolute bottom-3 left-3 right-3 text-white space-y-1">
                  <h3 className="font-serif font-bold text-base text-white group-hover:text-amber-200 transition-colors truncate">
                    {photo.titleBn}
                  </h3>
                  <div className="flex items-center justify-between text-[11px] text-stone-300">
                    <span>ছবি: {photo.photographer}</span>
                    <span className="text-[10px] text-stone-400">{photo.gear.split('·')[0]}</span>
                  </div>
                </div>
              </>
            ) : (
              <div className="relative w-full h-full">
                <AdminPhotoPlaceholder
                  title={photo.titleBn}
                  categoryName={photo.location}
                  locationName={`ছবি: ${photo.photographer}`}
                  aspectRatio="aspect-[4/3]"
                />
                <div className="absolute top-3 right-3 z-20">
                  <ShareLinkButton
                    url={buildFullShareUrl('photography', photo.id)}
                    title={`${photo.titleBn} - ফ্রেম অব চাঁদপুর`}
                    variant="icon"
                    className="!p-1.5 !bg-black/60 !text-white hover:!bg-emerald-800 backdrop-blur-md"
                  />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Lightbox Modal */}
      <PhotoLightboxModal
        photo={activePhoto}
        onClose={closePhoto}
      />

      {/* Submit Photo Modal */}
      <SubmitPhotoModal
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
      />
    </div>
  );
};
