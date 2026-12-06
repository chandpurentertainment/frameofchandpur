import React, { useState, useEffect, useRef } from 'react';
import { BlogPost, BlogCategory } from '../../types';
import { compressImage } from '../../utils/imageCompressor';
import { parseVideoUrl } from '../../utils/videoEmbed';
import {
  X,
  BookOpen,
  CheckCircle2,
  Upload,
  Trash2,
  Video,
  Image as ImageIcon,
  Star,
  Sparkles,
} from 'lucide-react';

interface SubmitBlogModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveBlog?: (post: BlogPost) => void;
  initialPost?: BlogPost | null;
}

export const SubmitBlogModal: React.FC<SubmitBlogModalProps> = ({
  isOpen,
  onClose,
  onSaveBlog,
  initialPost = null,
}) => {
  const [submitted, setSubmitted] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [titleBn, setTitleBn] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [category, setCategory] = useState<BlogCategory>('travel');
  const [author, setAuthor] = useState('');
  const [authorRole, setAuthorRole] = useState('অতিথি লেখক, ফ্রেম অব চাঁদপুর');
  const [publishedDate, setPublishedDate] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [contentText, setContentText] = useState('');
  const [quote, setQuote] = useState('');
  const [featured, setFeatured] = useState(false);
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [videoUrl, setVideoUrl] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setSubmitted(false);
    setUploadError(null);

    if (initialPost) {
      setTitleBn(initialPost.titleBn || '');
      setTitleEn(initialPost.titleEn || '');
      setCategory(initialPost.category || 'travel');
      setAuthor(initialPost.author || '');
      setAuthorRole(initialPost.authorRole || 'লেখক, ফ্রেম অব চাঁদপুর');
      setPublishedDate(initialPost.publishedDate || '');
      setExcerpt(initialPost.excerpt || '');
      setContentText(
        Array.isArray(initialPost.content) ? initialPost.content.join('\n\n') : ''
      );
      setQuote(initialPost.quote || '');
      setFeatured(Boolean(initialPost.featured));

      const existingPhotos: string[] = [];
      if (initialPost.coverImage) existingPhotos.push(initialPost.coverImage);
      if (Array.isArray(initialPost.galleryImages)) {
        for (const img of initialPost.galleryImages) {
          if (img && !existingPhotos.includes(img)) {
            existingPhotos.push(img);
          }
        }
      }
      setUploadedPhotos(existingPhotos);
      setVideoUrl(initialPost.videoUrl || '');
    } else {
      setTitleBn('');
      setTitleEn('');
      setCategory('travel');
      setAuthor('');
      setAuthorRole('কমিউনিটি লেখক, ফ্রেম অব চাঁদপুর');
      setPublishedDate(
        new Date().toLocaleDateString('bn-BD', { month: 'long', year: 'numeric' })
      );
      setExcerpt('');
      setContentText('');
      setQuote('');
      setFeatured(false);
      setUploadedPhotos([]);
      setVideoUrl('');
    }
  }, [isOpen, initialPost]);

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
    if (!titleBn.trim() || !contentText.trim()) return;

    const cleanPhotos = uploadedPhotos.filter(Boolean);
    const paragraphs = contentText
      .split(/\n{2,}|\n/)
      .map((p) => p.trim())
      .filter(Boolean);

    const postPayload: BlogPost = {
      id: initialPost?.id || `blog-${Date.now()}`,
      titleBn: titleBn.trim(),
      titleEn: titleEn.trim() || undefined,
      excerpt:
        excerpt.trim() ||
        (paragraphs[0] ? paragraphs[0].slice(0, 170) + (paragraphs[0].length > 170 ? '...' : '') : ''),
      content: paragraphs.length > 0 ? paragraphs : [contentText.trim()],
      author: author.trim() || 'ফ্রেম অব চাঁদপুর ডেস্ক',
      authorRole: authorRole.trim() || 'লেখক, ফ্রেম অব চাঁদপুর',
      publishedDate: publishedDate.trim() || 'নভেম্বর ২০২৬',
      readTime: '',
      category,
      coverImage: cleanPhotos[0] || undefined,
      galleryImages: cleanPhotos.length > 0 ? cleanPhotos : undefined,
      videoUrl: videoUrl.trim() || undefined,
      isRealPhotoUploaded: cleanPhotos.length > 0,
      quote: quote.trim() || undefined,
      tags: [],
      featured,
      createdAt: initialPost?.createdAt || new Date().toISOString(),
    };

    onSaveBlog?.(postPayload);
    setSubmitted(true);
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
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-lg text-stone-900">
                {initialPost ? 'ব্লগ লেখা সম্পাদনা করুন' : 'নতুন ব্লগ লিখুন ও প্রকাশ করুন'}
              </h3>
              <p className="text-xs text-stone-500">
                চাঁদপুরের গল্প, ভ্রমণ অভিজ্ঞতা, ইতিহাস বা রিভিউ একাধিক ছবি ও ভিডিওসহ শেয়ার করুন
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
                {initialPost ? 'ব্লগ পোস্ট সফলভাবে আপডেট হয়েছে!' : 'আপনার ব্লগটি সফলভাবে প্রকাশিত হয়েছে!'}
              </h4>
              <p className="text-xs sm:text-sm text-stone-600 max-w-md mx-auto leading-relaxed">
                ব্লগটির সকল লেখা ও ছবি স্থায়ীভাবে সংরক্ষিত হয়েছে এবং এখন ওয়েবসাইটের &ldquo;ব্লগ&rdquo; পাতায় দেখা যাচ্ছে।
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  onClose();
                }}
                className="mt-2 px-6 py-2.5 bg-emerald-900 hover:bg-emerald-950 text-white text-xs sm:text-sm font-bold rounded-xl cursor-pointer shadow"
              >
                ব্লগ পাতায় ফিরুন
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
              {/* Titles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-800 mb-1">
                    ব্লগের শিরোনাম (বাংলা) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন: বর্ষায় মেঘনা পাড়ের সন্ধ্যা ও আমার চাঁদপুর"
                    value={titleBn}
                    onChange={(e) => setTitleBn(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-800 mb-1">
                    ইংরেজি উপ-শিরোনাম (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Monsoon Evenings by the Meghna"
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 text-xs sm:text-sm"
                  />
                </div>
              </div>

              {/* Category & Featured */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-800 mb-1">বিষয় / ক্যাটাগরি *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as BlogCategory)}
                    className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 text-xs sm:text-sm"
                  >
                    <option value="travel">ভ্রমণ ও গাইড</option>
                    <option value="river-life">নদী ও লোকজীবন</option>
                    <option value="food-culture">খাবার ও ঐতিহ্য</option>
                    <option value="history">ইতিহাস ও প্রত্নতত্ত্ব</option>
                    <option value="photography">ফটোগ্রাফি টিপস</option>
                    <option value="opinion">প্রবন্ধ ও মতামত</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <label className="w-full flex items-center gap-2 px-3 py-2.5 bg-amber-50 border border-amber-200 rounded-xl cursor-pointer text-xs font-semibold text-amber-950">
                    <input
                      type="checkbox"
                      checked={featured}
                      onChange={(e) => setFeatured(e.target.checked)}
                      className="rounded text-emerald-800 focus:ring-emerald-700"
                    />
                    <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>ফিচার্ড ব্লগ</span>
                  </label>
                </div>
              </div>

              {/* Author & Date */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-stone-800 mb-1">লেখকের নাম *</label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন: রাফসান জানি"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-800 mb-1">পরিচিতি / পদবি</label>
                  <input
                    type="text"
                    placeholder="যেমন: ভ্রমণ লেখক / আলোকচিত্রী"
                    value={authorRole}
                    onChange={(e) => setAuthorRole(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-800 mb-1">প্রকাশের তারিখ</label>
                  <input
                    type="text"
                    placeholder="যেমন: নভেম্বর ২০২৬"
                    value={publishedDate}
                    onChange={(e) => setPublishedDate(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 text-xs sm:text-sm"
                  />
                </div>
              </div>

              {/* Excerpt */}
              <div>
                <label className="block font-semibold text-stone-800 mb-1">
                  সংক্ষিপ্ত সারসংক্ষেপ (Excerpt)
                </label>
                <input
                  type="text"
                  placeholder="ব্লগের মূল বিষয়টি ১-২ লাইনে লিখুন (খালি রাখলে প্রথম অনুচ্ছেদ থেকে নেওয়া হবে)..."
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 text-xs sm:text-sm"
                />
              </div>

              {/* Full Article Body */}
              <div>
                <label className="block font-semibold text-stone-800 mb-1">
                  সম্পূর্ণ ব্লগ লেখা * (প্রতিটি অনুচ্ছেদ এন্টার দিয়ে আলাদা করুন)
                </label>
                <textarea
                  rows={6}
                  required
                  placeholder="আপনার চাঁদপুর ভ্রমণের গল্প, ঐতিহাসিক তথ্য বা অভিজ্ঞতা বিস্তারিতভাবে লিখুন..."
                  value={contentText}
                  onChange={(e) => setContentText(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 text-xs sm:text-sm leading-relaxed"
                />
              </div>

              {/* Quote */}
              <div>
                <label className="block font-semibold text-stone-800 mb-1">
                  বিশেষ উদ্ধৃতি (Pull Quote — ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  placeholder="যেমন: চাঁদপুরের নদী ও মানুষের ভালোবাসা চিরন্তন..."
                  value={quote}
                  onChange={(e) => setQuote(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 text-xs sm:text-sm"
                />
              </div>

              {/* Multi Image Upload */}
              <div className="bg-white p-4 rounded-2xl border border-stone-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="font-bold text-stone-900 flex items-center gap-1.5 text-xs sm:text-sm">
                      <ImageIcon className="w-4 h-4 text-emerald-800" />
                      <span>ব্লগের ছবি যুক্ত করুন ({uploadedPhotos.length}টি)</span>
                    </label>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      একাধিক ছবি আপলোড করতে পারবেন। প্রথম ছবিটি কভার হিসেবে দেখানো হবে।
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

                {uploadedPhotos.length > 0 && (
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
                          alt={`ব্লগ ছবি ${idx + 1}`}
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
                )}
              </div>

              {/* Optional Video Link */}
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
                        ? '✓ YouTube ভিডিও লিংক শনাক্ত হয়েছে।'
                        : parsedVideo.platform === 'facebook'
                        ? '✓ Facebook ভিডিও লিংক শনাক্ত হয়েছে।'
                        : '✓ ভিডিও লিংক যুক্ত হয়েছে।'
                      : 'সঠিক YouTube বা Facebook ভিডিও লিংক প্রদান করুন।'}
                  </p>
                )}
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
                  <BookOpen className="w-4 h-4 text-amber-300" />
                  <span>{initialPost ? 'আপডেট সংরক্ষণ করুন' : 'ব্লগ প্রকাশ করুন'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
