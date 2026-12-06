import React, { useState, useEffect } from 'react';
import { PhotoItem } from '../../types';
import { AdminPhotoPlaceholder } from './AdminPhotoPlaceholder';
import { buildFullShareUrl, copyTextReliably } from '../../utils/router';
import { X, Heart, MapPin, Camera, Calendar, Download, Share2, Check } from 'lucide-react';

interface PhotoLightboxModalProps {
  photo: PhotoItem | null;
  onClose: () => void;
}

export const PhotoLightboxModal: React.FC<PhotoLightboxModalProps> = ({ photo, onClose }) => {
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(photo?.likes || 0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLikesCount(photo?.likes || 0);
    setLiked(false);
    setCopied(false);
  }, [photo?.id]);

  if (!photo) return null;

  const toggleLike = () => {
    if (liked) {
      setLiked(false);
      setLikesCount(prev => prev - 1);
    } else {
      setLiked(true);
      setLikesCount(prev => prev + 1);
    }
  };

  const handleShare = async () => {
    const shareUrl = buildFullShareUrl('photography', photo.id);
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${photo.titleBn} - ফ্রেম অব চাঁদপুর ফটোগ্রাফি`,
          text: `ছবি: ${photo.photographer} | স্থান: ${photo.location}`,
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 bg-black/90 backdrop-blur-md animate-in fade-in">
      {/* Close button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-50 p-2.5 rounded-full bg-stone-900/80 text-white hover:bg-stone-800 transition-colors"
      >
        <X className="w-5 h-5" />
      </button>

      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col lg:flex-row bg-[#1c1917] rounded-2xl overflow-hidden border border-stone-800 shadow-2xl">
        {/* Main Photo Area */}
        <div className="relative flex-1 bg-black flex items-center justify-center min-h-[320px] lg:min-h-[550px]">
          {photo.isRealPhotoUploaded && photo.imageUrl ? (
            <img
              src={photo.imageUrl}
              alt={photo.titleBn}
              className="w-full h-full max-h-[75vh] object-contain"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-6">
              <AdminPhotoPlaceholder
                title={photo.titleBn}
                categoryName={photo.location}
                locationName={`ফটোগ্রাফার: ${photo.photographer}`}
                aspectRatio="aspect-[16/10]"
                className="max-w-xl shadow-2xl"
              />
            </div>
          )}
        </div>

        {/* Info & Camera EXIF Sidebar */}
        <div className="w-full lg:w-80 p-5 bg-[#171514] text-stone-200 flex flex-col justify-between shrink-0 space-y-4">
          <div className="space-y-4">
            <div>
              <span className="text-[10px] font-semibold tracking-wider uppercase text-emerald-400">
                ফ্রেম অব চাঁদপুর গ্যালারি
              </span>
              <h2 className="text-lg font-serif font-bold text-white mt-0.5">
                {photo.titleBn}
              </h2>
              <p className="text-xs text-stone-400">{photo.titleEn}</p>
            </div>

            {/* Photographer */}
            <div className="p-3 rounded-xl bg-stone-900/90 border border-stone-800 space-y-1">
              <p className="text-[11px] text-stone-400 uppercase tracking-wider font-semibold">
                আলোকচিত্রী
              </p>
              <p className="text-sm font-semibold text-emerald-300">
                {photo.photographer}
              </p>
              <p className="text-xs text-stone-400">ফ্রেম অব চাঁদপুর ক্রিয়েটর কমিউনিটি</p>
            </div>

            {/* Photo Details */}
            <div className="space-y-2.5 text-xs text-stone-300">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{photo.location}</span>
              </div>
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{photo.gear}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-teal-400 shrink-0" />
                <span>ধারণের সময়: {photo.date}</span>
              </div>
            </div>
          </div>

          {/* Engagement & Actions */}
          <div className="space-y-3 pt-3 border-t border-stone-800">
            <div className="flex items-center justify-between">
              <button
                onClick={toggleLike}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  liked
                    ? 'bg-rose-950/80 text-rose-300 border border-rose-800'
                    : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-rose-400 text-rose-400' : ''}`} />
                <span>{likesCount} পছন্দ</span>
              </button>

              <button
                onClick={handleShare}
                className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                  copied
                    ? 'bg-emerald-800 text-amber-300'
                    : 'bg-stone-800 hover:bg-stone-700 text-stone-200'
                }`}
                title="ছবির আলাদা লিংক শেয়ার বা কপি করুন"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copied ? 'কপি হয়েছে!' : 'শেয়ার'}</span>
              </button>
            </div>

            <a
              href={photo.imageUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full py-2.5 px-3 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors shadow"
            >
              <Download className="w-4 h-4" />
              <span>হাই-রেজোলিউশন ছবি দেখুন</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
