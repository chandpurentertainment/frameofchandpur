import React, { useState, useEffect, useRef } from 'react';
import { LocalEvent } from '../../types';
import { compressImage } from '../../utils/imageCompressor';
import { parseVideoUrl } from '../../utils/videoEmbed';
import {
  X,
  Calendar,
  CheckCircle2,
  Upload,
  Trash2,
  Video,
  Image as ImageIcon,
  Star,
  Sparkles,
} from 'lucide-react';

interface SubmitEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddEvent?: (event: LocalEvent) => void;
  initialEvent?: LocalEvent | null;
}

export const SubmitEventModal: React.FC<SubmitEventModalProps> = ({
  isOpen,
  onClose,
  onAddEvent,
  initialEvent = null,
}) => {
  const [submitted, setSubmitted] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [titleBn, setTitleBn] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [category, setCategory] = useState<LocalEvent['category']>('festival');
  const [status, setStatus] = useState<LocalEvent['status']>('upcoming');
  const [dateStr, setDateStr] = useState('');
  const [timeStr, setTimeStr] = useState('');
  const [venueBn, setVenueBn] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [entry, setEntry] = useState('উন্মুক্ত প্রবেশ');
  const [contact, setContact] = useState('');
  const [description, setDescription] = useState('');
  const [highlight, setHighlight] = useState(false);
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [videoUrl, setVideoUrl] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setSubmitted(false);
    setUploadError(null);

    if (initialEvent) {
      setTitleBn(initialEvent.titleBn || '');
      setTitleEn(initialEvent.titleEn || '');
      setCategory(initialEvent.category || 'festival');
      setStatus(initialEvent.status || 'upcoming');
      setDateStr(initialEvent.dateStr || '');
      setTimeStr(initialEvent.timeStr || '');
      setVenueBn(initialEvent.venueBn || '');
      setOrganizer(initialEvent.organizer || '');
      setEntry(initialEvent.entry || 'উন্মুক্ত প্রবেশ');
      setContact(initialEvent.contact || '');
      setDescription(initialEvent.description || '');
      setHighlight(Boolean(initialEvent.highlight));
      const existingPhotos: string[] = [];
      if (initialEvent.coverImage) existingPhotos.push(initialEvent.coverImage);
      if (Array.isArray(initialEvent.galleryImages)) {
        for (const img of initialEvent.galleryImages) {
          if (img && !existingPhotos.includes(img)) {
            existingPhotos.push(img);
          }
        }
      }
      setUploadedPhotos(existingPhotos);
      setVideoUrl(initialEvent.videoUrl || '');
    } else {
      setTitleBn('');
      setTitleEn('');
      setCategory('festival');
      setStatus('upcoming');
      setDateStr('');
      setTimeStr('');
      setVenueBn('');
      setOrganizer('');
      setEntry('উন্মুক্ত প্রবেশ');
      setContact('');
      setDescription('');
      setHighlight(false);
      setUploadedPhotos([]);
      setVideoUrl('');
    }
  }, [isOpen, initialEvent]);

  if (!isOpen) return null;

  const parsedVideo = parseVideoUrl(videoUrl);

  const handleMultiImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsUploading(true);
    setUploadError(null);

    try {
      const compressedList: string[] = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const { dataUrl } = await compressImage(file, 1280, 1280, 0.76);
        compressedList.push(dataUrl);
      }

      if (compressedList.length === 0) {
        setUploadError('অনুগ্রহ করে সঠিক ছবি ফাইল (JPG, PNG, WebP) নির্বাচন করুন।');
      } else {
        setUploadedPhotos((prev) => [...prev, ...compressedList]);
      }
    } catch {
      setUploadError('ছবি প্রসেস করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemovePhoto = (index: number) => {
    setUploadedPhotos((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSetAsCover = (index: number) => {
    if (index === 0) return;
    setUploadedPhotos((prev) => {
      const chosen = prev[index];
      if (!chosen) return prev;
      return [chosen, ...prev.filter((_, idx) => idx !== index)];
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleBn.trim()) return;

    const cleanPhotos = uploadedPhotos.filter(Boolean);
    const eventPayload: LocalEvent = {
      id: initialEvent?.id || `event-${Date.now()}`,
      titleBn: titleBn.trim(),
      titleEn: titleEn.trim() || titleBn.trim(),
      dateStr: dateStr.trim() || 'শীঘ্রই ঘোষিত হবে',
      timeStr: timeStr.trim() || 'সারা দিনব্যাপী',
      venueBn: venueBn.trim() || 'চাঁদপুর সদর',
      category,
      description: description.trim() || `${titleBn.trim()} — চাঁদপুরের আয়োজন।`,
      organizer: organizer.trim() || 'স্থানীয় আয়োজক কমিটি',
      entry: entry.trim() || 'উন্মুক্ত প্রবেশ',
      contact: contact.trim() || undefined,
      coverImage: cleanPhotos[0] || undefined,
      galleryImages: cleanPhotos.length > 0 ? cleanPhotos : undefined,
      videoUrl: videoUrl.trim() || undefined,
      isRealPhotoUploaded: cleanPhotos.length > 0,
      highlight,
      status,
      createdAt: initialEvent?.createdAt || new Date().toISOString(),
    };

    if (onAddEvent) {
      onAddEvent(eventPayload);
    }

    setSubmitted(true);
  };

  const handleResetAndClose = () => {
    setSubmitted(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-stone-950/75 backdrop-blur-sm animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="bg-[#FAF8F5] w-full max-w-2xl rounded-3xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 bg-white border-b border-stone-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-900 text-amber-300 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-lg text-stone-900">
                {initialEvent ? 'ইভেন্ট তথ্য সম্পাদনা করুন' : 'নতুন ইভেন্ট যুক্ত করুন'}
              </h3>
              <p className="text-xs text-stone-500">
                একাধিক ছবি এবং ঐচ্ছিক ভিডিও লিংক (YouTube / Facebook) সহ চাঁদপুরের ইভেন্ট প্রকাশ করুন
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto">
          {submitted ? (
            <div className="py-10 text-center space-y-4">
              <div className="w-14 h-14 bg-emerald-100 text-emerald-800 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="font-serif font-bold text-xl text-stone-900">
                {initialEvent
                  ? 'ইভেন্ট সফলভাবে আপডেট হয়েছে!'
                  : 'ইভেন্ট সফলভাবে যুক্ত ও সংরক্ষণ হয়েছে!'}
              </h4>
              <p className="text-xs sm:text-sm text-stone-600 max-w-md mx-auto leading-relaxed">
                ইভেন্টের সকল ছবি ও তথ্য স্থায়ীভাবে সংরক্ষিত হয়েছে এবং এখন ওয়েবসাইটের &ldquo;ইভেন্ট&apos;স&rdquo; পাতায় দেখা যাচ্ছে।
              </p>
              <button
                type="button"
                onClick={handleResetAndClose}
                className="mt-2 px-6 py-2.5 bg-emerald-900 hover:bg-emerald-950 text-white text-xs sm:text-sm font-bold rounded-xl cursor-pointer shadow"
              >
                ইভেন্ট দেখুন
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
              {/* Event Title */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-800 mb-1">
                    ইভেন্টের নাম (বাংলা) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন: চাঁদপুরে বৈশাখী মেলা ২০২৬"
                    value={titleBn}
                    onChange={(e) => setTitleBn(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-800 mb-1">
                    ইংরেজি শিরোনাম (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Chandpur Boishakhi Fair 2026"
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 text-xs sm:text-sm"
                  />
                </div>
              </div>

              {/* Category, Status, Highlight */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-stone-800 mb-1">ধরন (Category)</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as LocalEvent['category'])}
                    className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 text-xs sm:text-sm"
                  >
                    <option value="festival">উৎসব (Festival)</option>
                    <option value="cultural">সাংস্কৃতিক অনুষ্ঠান</option>
                    <option value="fair">মেলা ও প্রদর্শনী (Fair)</option>
                    <option value="photography">আলোকচিত্র (Photography)</option>
                    <option value="sports">খেলাধুলা ও বাইচ</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-stone-800 mb-1">অবস্থা (Status)</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as LocalEvent['status'])}
                    className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 text-xs sm:text-sm"
                  >
                    <option value="upcoming">আসন্ন আয়োজন (Upcoming)</option>
                    <option value="ongoing">চলমান (Ongoing)</option>
                    <option value="annual">বাৎসরিক (Annual)</option>
                    <option value="past">সম্পন্ন (Past)</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <label className="w-full flex items-center gap-2 px-3 py-2.5 bg-amber-50 border border-amber-200 rounded-xl cursor-pointer text-xs font-semibold text-amber-950">
                    <input
                      type="checkbox"
                      checked={highlight}
                      onChange={(e) => setHighlight(e.target.checked)}
                      className="rounded text-emerald-800 focus:ring-emerald-700"
                    />
                    <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>মেগা হাইলাইট উৎসব</span>
                  </label>
                </div>
              </div>

              {/* Date, Time, Venue */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-800 mb-1">তারিখ *</label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন: ২০ - ২২ নভেম্বর ২০২৬"
                    value={dateStr}
                    onChange={(e) => setDateStr(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-800 mb-1">সময়</label>
                  <input
                    type="text"
                    placeholder="যেমন: বিকাল ৩:০০ - রাত ৯:০০"
                    value={timeStr}
                    onChange={(e) => setTimeStr(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 text-xs sm:text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-800 mb-1">স্থান / ভেন্যু *</label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন: বড় স্টেশন মোলহেড, চাঁদপুর"
                    value={venueBn}
                    onChange={(e) => setVenueBn(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-800 mb-1">আয়োজক *</label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন: চাঁদপুর শিল্পী সংসদ"
                    value={organizer}
                    onChange={(e) => setOrganizer(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 text-xs sm:text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-800 mb-1">প্রবেশ ফি / টিকিট</label>
                  <input
                    type="text"
                    placeholder="যেমন: উন্মুক্ত প্রবেশ"
                    value={entry}
                    onChange={(e) => setEntry(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-800 mb-1">
                    যোগাযোগ নম্বর (ঐচ্ছিক)
                  </label>
                  <input
                    type="tel"
                    placeholder="০১৭xxxxxxxx"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 text-xs sm:text-sm"
                  />
                </div>
              </div>

              {/* MULTIPLE IMAGES UPLOAD */}
              <div className="bg-white p-4 rounded-2xl border border-stone-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="font-bold text-stone-900 flex items-center gap-1.5 text-xs sm:text-sm">
                      <ImageIcon className="w-4 h-4 text-emerald-800" />
                      <span>ইভেন্টের একাধিক ছবি যুক্ত করুন ({uploadedPhotos.length}টি)</span>
                    </label>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      একসাথে একাধিক ছবি সিলেক্ট করতে পারবেন। প্রথম ছবিটি কভার হিসেবে প্রদর্শিত হবে।
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="px-3.5 py-2 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors disabled:opacity-60"
                  >
                    <Upload className="w-3.5 h-3.5 text-amber-300" />
                    <span>{isUploading ? 'প্রসেস হচ্ছে...' : 'ছবি বাছাই করুন'}</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleMultiImageUpload}
                    className="hidden"
                  />
                </div>

                {uploadError && (
                  <p className="text-xs text-rose-700 bg-rose-50 px-3 py-2 rounded-lg border border-rose-200">
                    {uploadError}
                  </p>
                )}

                {uploadedPhotos.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 pt-1">
                    {uploadedPhotos.map((imgUrl, idx) => (
                      <div
                        key={idx}
                        className={`relative group aspect-[4/3] rounded-xl overflow-hidden border ${
                          idx === 0
                            ? 'border-emerald-600 ring-2 ring-emerald-500/30'
                            : 'border-stone-200'
                        }`}
                      >
                        <img
                          src={imgUrl}
                          alt={`ইভেন্ট ছবি ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        {idx === 0 ? (
                          <span className="absolute top-1.5 left-1.5 bg-emerald-900 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 shadow">
                            <Star className="w-2.5 h-2.5 fill-amber-300" />
                            <span>কভার</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetAsCover(idx)}
                            className="absolute top-1.5 left-1.5 bg-stone-900/80 hover:bg-emerald-900 text-white text-[10px] font-semibold px-2 py-0.5 rounded-md opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            title="কভার ছবি বানান"
                          >
                            কভার করুন
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(idx)}
                          className="absolute top-1.5 right-1.5 p-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg shadow cursor-pointer"
                          title="ছবি সরান"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-5 border-2 border-dashed border-stone-300 hover:border-emerald-600 rounded-xl bg-stone-50/70 hover:bg-emerald-50/30 transition-colors flex flex-col items-center justify-center gap-1 text-stone-500 cursor-pointer"
                  >
                    <Upload className="w-5 h-5 text-emerald-800" />
                    <span className="text-xs font-semibold text-stone-700">
                      একাধিক ছবি আপলোড করতে এখানে ক্লিক করুন
                    </span>
                    <span className="text-[11px] text-stone-400">
                      স্বয়ংক্রিয়ভাবে অপ্টিমাইজ হয়ে গ্যালারিতে যুক্ত হবে
                    </span>
                  </button>
                )}
              </div>

              {/* OPTIONAL SINGLE VIDEO LINK BOX */}
              <div className="bg-white p-4 rounded-2xl border border-stone-200 space-y-2">
                <label className="font-bold text-stone-900 flex items-center gap-1.5 text-xs sm:text-sm">
                  <Video className="w-4 h-4 text-emerald-800" />
                  <span>ভিডিও লিংক (ঐচ্ছিক — YouTube বা Facebook)</span>
                </label>
                <input
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=... অথবা https://www.facebook.com/..."
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  className="w-full px-3 py-2.5 bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 text-xs sm:text-sm"
                />
                {videoUrl.trim() && (
                  <p className="text-[11px] font-medium text-emerald-800">
                    {parsedVideo
                      ? parsedVideo.platform === 'youtube'
                        ? '✓ YouTube ভিডিও লিংক শনাক্ত হয়েছে — সরাসরি ওয়েবসাইটে চালু হবে।'
                        : parsedVideo.platform === 'facebook'
                        ? '✓ Facebook ভিডিও লিংক শনাক্ত হয়েছে — সরাসরি ওয়েবসাইটে চালু হবে।'
                        : '✓ ভিডিও লিংক যুক্ত হয়েছে।'
                      : 'সঠিক YouTube বা Facebook ভিডিও লিংক প্রদান করুন।'}
                  </p>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block font-semibold text-stone-800 mb-1">
                  ইভেন্টের বিস্তারিত বিবরণ *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="ইভেন্টের মূল আকর্ষণ, সময়সূচি, অংশগ্রহণের নিয়ম এবং দর্শনার্থীদের করণীয়..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 text-xs sm:text-sm"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5 sticky bottom-0 bg-[#FAF8F5] py-2 border-t border-stone-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 border border-stone-300 text-stone-700 hover:bg-stone-100 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-emerald-900 hover:bg-emerald-950 text-white font-bold rounded-xl transition-colors shadow flex items-center justify-center gap-2 text-xs sm:text-sm cursor-pointer"
                >
                  <Calendar className="w-4 h-4 text-amber-300" />
                  <span>{initialEvent ? 'আপডেট সংরক্ষণ করুন' : 'ইভেন্ট প্রকাশ করুন'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
