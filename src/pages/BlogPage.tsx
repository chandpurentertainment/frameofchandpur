import React, { useState, useMemo, useEffect } from 'react';
import { BlogPost, BlogCategory } from '../types';
import { BLOG_DATA } from '../data/blogData';
import { AdminPhotoPlaceholder } from '../components/common/AdminPhotoPlaceholder';
import { SubmitBlogModal } from '../components/common/SubmitBlogModal';
import { ShareLinkButton } from '../components/common/ShareLinkButton';
import { VideoPlayerModal } from '../components/common/VideoPlayerModal';
import { buildFullShareUrl } from '../utils/router';
import { parseVideoUrl } from '../utils/videoEmbed';
import {
  BookOpen,
  User,
  Plus,
  Bookmark,
  Sparkles,
  Play,
  Images,
  Search,
  ArrowLeft,
  ArrowRight,
  X,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Calendar,
} from 'lucide-react';

interface BlogPageProps {
  blogs?: BlogPost[];
  initialBlogId?: string;
  onSelectBlogId?: (blogId?: string) => void;
  onSaveBlog?: (post: BlogPost) => void;
}

const CATEGORY_LABELS: Record<BlogCategory | 'all', string> = {
  all: 'সকল লেখা',
  travel: 'ভ্রমণ ও গাইড',
  'river-life': 'নদী ও লোকজীবন',
  'food-culture': 'খাবার ও ঐতিহ্য',
  history: 'ইতিহাস ও প্রত্নতত্ত্ব',
  photography: 'ফটোগ্রাফি টিপস',
  opinion: 'প্রবন্ধ ও মতামত',
};

function getAllBlogImages(post: BlogPost): string[] {
  const list: string[] = [];
  if (post.coverImage) list.push(post.coverImage);
  if (Array.isArray(post.galleryImages)) {
    for (const img of post.galleryImages) {
      if (img && !list.includes(img)) {
        list.push(img);
      }
    }
  }
  return list;
}

export const BlogPage: React.FC<BlogPageProps> = ({
  blogs,
  initialBlogId,
  onSelectBlogId,
  onSaveBlog,
}) => {
  const allPosts = blogs ?? BLOG_DATA;

  const [categoryFilter, setCategoryFilter] = useState<BlogCategory | 'all'>('all');
  const [onlyFeatured, setOnlyFeatured] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [savedPosts, setSavedPosts] = useState<string[]>([]);
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(() =>
    initialBlogId ? allPosts.find((p) => p.id === initialBlogId) || null : null
  );
  const [activeVideoPost, setActiveVideoPost] = useState<BlogPost | null>(null);
  const [lightboxState, setLightboxState] = useState<{ images: string[]; index: number } | null>(
    null
  );

  useEffect(() => {
    if (initialBlogId) {
      const matched = allPosts.find((p) => p.id === initialBlogId) || null;
      setSelectedPost(matched);
    } else {
      setSelectedPost(null);
    }
  }, [initialBlogId, allPosts]);

  const openPostDetail = (post: BlogPost) => {
    setSelectedPost(post);
    onSelectBlogId?.(post.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closePostDetail = () => {
    setSelectedPost(null);
    onSelectBlogId?.(undefined);
  };

  const toggleSavePost = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setSavedPosts((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredPosts = useMemo(() => {
    return allPosts.filter((post) => {
      if (onlyFeatured && !post.featured) return false;
      if (categoryFilter !== 'all' && post.category !== categoryFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${post.titleBn} ${post.titleEn || ''} ${post.author} ${post.excerpt} ${post.content.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allPosts, onlyFeatured, categoryFilter, searchQuery]);

  // FULL-PAGE ARTICLE READER VIEW
  if (selectedPost) {
    const photos = getAllBlogImages(selectedPost);
    const parsedVideo = parseVideoUrl(selectedPost.videoUrl);
    const relatedPosts = allPosts.filter((p) => p.id !== selectedPost.id).slice(0, 2);

    return (
      <div className="min-h-screen bg-[#FAF8F5]">
        {/* Sticky Top Bar */}
        <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-stone-200 px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={closePostDetail}
              className="px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>সকল ব্লগে ফিরে যান</span>
            </button>

            <div className="flex items-center gap-2">
              {parsedVideo && (
                <button
                  type="button"
                  onClick={() => setActiveVideoPost(selectedPost)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-amber-300 text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow cursor-pointer transition-colors"
                >
                  <Play className="w-4 h-4 fill-amber-300" />
                  <span>ভিডিও দেখুন</span>
                </button>
              )}

              <ShareLinkButton
                url={buildFullShareUrl('blog', selectedPost.id)}
                title={`${selectedPost.titleBn} • ফ্রেম অব চাঁদপুর ব্লগ`}
                text={selectedPost.excerpt}
                variant="compact"
                label="লিংক শেয়ার"
              />

              <button
                type="button"
                onClick={closePostDetail}
                className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 cursor-pointer"
                title="বন্ধ করুন"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          {/* Article Header */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
              <span className="bg-emerald-900 text-amber-300 font-bold px-3 py-1 rounded-full">
                {CATEGORY_LABELS[selectedPost.category]}
              </span>
              {selectedPost.featured && (
                <span className="bg-amber-400 text-stone-950 font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  <span>ফিচার্ড</span>
                </span>
              )}
              <span className="flex items-center gap-1 text-stone-600 font-medium">
                <Calendar className="w-3.5 h-3.5 text-emerald-800" />
                {selectedPost.publishedDate}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-serif font-bold text-stone-900 leading-tight">
              {selectedPost.titleBn}
            </h1>
            {selectedPost.titleEn && selectedPost.titleEn !== selectedPost.titleBn && (
              <p className="text-sm sm:text-base text-stone-500 font-medium">
                {selectedPost.titleEn}
              </p>
            )}

            <p className="text-base sm:text-lg text-stone-700 leading-[1.48] text-justify">
              {selectedPost.excerpt}
            </p>

            {/* Author Bar */}
            <div className="pt-4 border-y border-stone-200 flex flex-wrap items-center justify-between gap-4 py-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-900 text-amber-300 flex items-center justify-center font-bold text-sm shrink-0">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-stone-900">{selectedPost.author}</p>
                  <p className="text-xs text-stone-500">{selectedPost.authorRole}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => toggleSavePost(e, selectedPost.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors cursor-pointer ${
                  savedPosts.includes(selectedPost.id)
                    ? 'bg-emerald-900 text-white border-emerald-900'
                    : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
                }`}
              >
                <Bookmark
                  className={`w-3.5 h-3.5 ${
                    savedPosts.includes(selectedPost.id) ? 'fill-amber-300 text-amber-300' : ''
                  }`}
                />
                <span>{savedPosts.includes(selectedPost.id) ? 'সংরক্ষিত' : 'বুকমার্ক করুন'}</span>
              </button>
            </div>
          </div>

          {/* Hero Cover Photo */}
          <div
            className={`rounded-3xl overflow-hidden aspect-[16/9] shadow-sm border border-stone-200 bg-stone-100 relative ${
              photos.length > 0 ? 'cursor-pointer group' : ''
            }`}
            onClick={() => {
              if (photos.length > 0) setLightboxState({ images: photos, index: 0 });
            }}
          >
            {photos[0] ? (
              <img
                src={photos[0]}
                alt={selectedPost.titleBn}
                className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-300"
              />
            ) : (
              <AdminPhotoPlaceholder
                title={selectedPost.titleBn}
                categoryName={CATEGORY_LABELS[selectedPost.category]}
                locationName={selectedPost.author}
                aspectRatio="aspect-[16/9]"
              />
            )}

            {photos.length > 1 && (
              <div className="absolute bottom-4 right-4 bg-stone-950/80 text-white text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 backdrop-blur-xs z-20">
                <Images className="w-4 h-4 text-amber-300" />
                <span>{photos.length}টি ছবি দেখুন</span>
              </div>
            )}
          </div>

          {/* Pull Quote */}
          {selectedPost.quote && (
            <div className="bg-emerald-50/80 border-l-4 border-emerald-800 p-6 rounded-r-2xl shadow-2xs">
              <p className="font-serif text-base sm:text-xl text-emerald-950 italic leading-[1.5] text-justify">
                &ldquo;{selectedPost.quote}&rdquo;
              </p>
            </div>
          )}

          {/* Article Body */}
          <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-xs space-y-3 content-body">
            {selectedPost.content.map((paragraph, idx) => (
              <p
                key={idx}
                className="text-base sm:text-lg leading-[1.5] text-stone-800 text-justify"
              >
                {paragraph}
              </p>
            ))}
          </div>

          {/* Video Spotlight Card */}
          {parsedVideo && (
            <div className="bg-emerald-950 rounded-3xl p-5 sm:p-6 border border-emerald-800 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                  <Play className="w-4 h-4 fill-amber-300" />
                  <span>ব্লগ সংযুক্ত ভিডিও</span>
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
                  {selectedPost.titleBn} — ভিডিও দেখুন
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setActiveVideoPost(selectedPost)}
                className="px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer shrink-0"
              >
                <Play className="w-4 h-4 fill-stone-950" />
                <span>ভিডিও প্লে করুন</span>
              </button>
            </div>
          )}

          {/* Multi-Photo Gallery Grid */}
          {photos.length > 1 && (
            <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 space-y-4 shadow-xs">
              <h2 className="font-serif font-bold text-xl text-stone-900 flex items-center gap-2">
                <Images className="w-5 h-5 text-emerald-800" />
                <span>ব্লগ ফটো গ্যালারি ({photos.length}টি ছবি)</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {photos.map((photoUrl, idx) => (
                  <div
                    key={idx}
                    onClick={() => setLightboxState({ images: photos, index: idx })}
                    className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-stone-200 bg-stone-100 cursor-pointer group shadow-xs hover:shadow-md transition-all"
                  >
                    <img
                      src={photoUrl}
                      alt={`${selectedPost.titleBn} - ছবি ${idx + 1}`}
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

          {/* Related Articles */}
          {relatedPosts.length > 0 && (
            <div className="pt-6 border-t border-stone-200 space-y-4">
              <h3 className="text-xl font-serif font-bold text-stone-900">আরও ব্লগ পড়ুন</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {relatedPosts.map((post) => (
                  <div
                    key={post.id}
                    onClick={() => openPostDetail(post)}
                    className="p-5 bg-white rounded-2xl border border-stone-200 hover:border-emerald-800/40 hover:shadow-md cursor-pointer transition-all space-y-2 group"
                  >
                    <div className="flex items-center justify-between text-[11px] text-emerald-800 font-bold">
                      <span>{CATEGORY_LABELS[post.category]}</span>
                      <span className="text-stone-400 font-normal">{post.publishedDate}</span>
                    </div>
                    <h4 className="font-serif font-bold text-base text-stone-900 group-hover:text-emerald-900 leading-snug">
                      {post.titleBn}
                    </h4>
                    <p className="text-xs text-stone-600 line-clamp-2">{post.excerpt}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </article>

        {/* Video Modal */}
        <VideoPlayerModal
          isOpen={Boolean(activeVideoPost)}
          videoUrl={activeVideoPost?.videoUrl}
          title={activeVideoPost?.titleBn || ''}
          subtitle={activeVideoPost?.author}
          onClose={() => setActiveVideoPost(null)}
        />

        {/* Lightbox */}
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
                {selectedPost.titleBn} — ছবি {lightboxState.index + 1} /{' '}
                {lightboxState.images.length}
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }

  // BLOG INDEX VIEW
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 uppercase tracking-wider">
            <BookOpen className="w-3.5 h-3.5" />
            <span>সম্পাদকীয়, ভ্রমণ ও লোকঐতিহ্য</span>
            <span>·</span>
            <span>Blog</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-stone-900 tracking-tight">
            ফ্রেম অব চাঁদপুর ব্লগ
          </h1>
          <p className="text-sm sm:text-base text-stone-600 max-w-2xl">
            চাঁদপুরের ভ্রমণ গাইড, মেঘনার জীবনগাঁথা, ঐতিহাসিক স্থাপত্য, খাবারের স্বাদ ও আলোকচিত্র অভিজ্ঞতা নিয়ে সাজানো ব্লগ সম্ভার।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          <ShareLinkButton
            url={buildFullShareUrl('blog')}
            title="ফ্রেম অব চাঁদপুর ব্লগ"
            text="চাঁদপুরের ভ্রমণ, ইতিহাস, খাবার ও জীবনধারার গল্প পড়ুন ফ্রেম অব চাঁদপুর ব্লগে"
            variant="compact"
            label="পেজ লিংক শেয়ার"
          />

          <button
            type="button"
            onClick={() => setIsSubmitModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white font-bold text-xs sm:text-sm transition-colors shadow flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-amber-300" />
            <span>নতুন ব্লগ লিখুন</span>
          </button>
        </div>
      </div>

      {/* Search & Category Filter Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200/80 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="flex items-center gap-2 overflow-x-auto text-xs pb-1 md:pb-0">
            <button
              type="button"
              onClick={() => setOnlyFeatured(false)}
              className={`px-3.5 py-2 rounded-xl font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                !onlyFeatured
                  ? 'bg-emerald-900 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              সব ব্লগ ({allPosts.length})
            </button>
            <button
              type="button"
              onClick={() => setOnlyFeatured(true)}
              className={`px-3.5 py-2 rounded-xl font-semibold transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1 ${
                onlyFeatured
                  ? 'bg-emerald-900 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>ফিচার্ড লেখা</span>
            </button>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="ব্লগের শিরোনাম, লেখক বা বিষয় খুঁজুন..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-[#FAF8F5] border border-stone-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-emerald-700"
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto text-xs pt-2 border-t border-stone-100">
          {(Object.keys(CATEGORY_LABELS) as (BlogCategory | 'all')[]).map((catKey) => (
            <button
              key={catKey}
              type="button"
              onClick={() => setCategoryFilter(catKey)}
              className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer ${
                categoryFilter === catKey
                  ? 'bg-emerald-100 text-emerald-950 font-bold border border-emerald-300'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              {CATEGORY_LABELS[catKey]}
            </button>
          ))}
        </div>
      </div>

      {/* Blog Articles Grid */}
      {filteredPosts.length === 0 ? (
        <div className="bg-white rounded-3xl border border-stone-200 p-12 text-center space-y-4">
          <div className="w-14 h-14 bg-stone-100 text-stone-400 rounded-2xl flex items-center justify-center mx-auto">
            <BookOpen className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="font-serif font-bold text-lg text-stone-900">কোনো ব্লগ লেখা পাওয়া যায়নি</h3>
            <p className="text-xs sm:text-sm text-stone-500">
              অন্য ক্যাটাগরি নির্বাচন করুন অথবা প্রথম ব্লগটি লিখুন।
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsSubmitModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl text-xs sm:text-sm font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4 text-amber-300" />
            <span>নতুন ব্লগ লিখুন</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredPosts.map((post) => {
            const isSaved = savedPosts.includes(post.id);
            const photos = getAllBlogImages(post);
            const coverPhoto = photos[0];
            const parsedVideo = parseVideoUrl(post.videoUrl);

            return (
              <article
                key={post.id}
                onClick={() => openPostDetail(post)}
                className={`bg-white rounded-2xl overflow-hidden border transition-all flex flex-col justify-between cursor-pointer group ${
                  post.featured
                    ? 'border-emerald-700/60 shadow-md hover:shadow-lg'
                    : 'border-stone-200/80 shadow-xs hover:shadow-md'
                }`}
              >
                <div>
                  <div className="relative aspect-[16/10] overflow-hidden bg-stone-100">
                    {coverPhoto ? (
                      <img
                        src={coverPhoto}
                        alt={post.titleBn}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <AdminPhotoPlaceholder
                        title={post.titleBn}
                        categoryName={CATEGORY_LABELS[post.category]}
                        locationName={post.author}
                        aspectRatio="aspect-[16/10]"
                      />
                    )}

                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-20">
                      {post.featured && (
                        <div className="bg-amber-400 text-stone-950 font-bold text-[10px] px-2.5 py-0.5 rounded-md shadow flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          <span>ফিচার্ড</span>
                        </div>
                      )}
                      {photos.length > 1 && (
                        <div className="bg-stone-950/80 text-white font-bold text-[10px] px-2 py-0.5 rounded-md shadow flex items-center gap-1 backdrop-blur-xs">
                          <Images className="w-3 h-3 text-amber-300" />
                          <span>{photos.length}টি ছবি</span>
                        </div>
                      )}
                    </div>

                    {parsedVideo && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveVideoPost(post);
                        }}
                        className="absolute top-3 right-3 bg-emerald-950/90 hover:bg-emerald-900 text-amber-300 text-[10px] font-bold px-2.5 py-1 rounded-md shadow z-20 flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3 h-3 fill-amber-300" />
                        <span>ভিডিও</span>
                      </button>
                    )}
                  </div>

                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-emerald-800">
                        {CATEGORY_LABELS[post.category]}
                      </span>
                      <span className="text-stone-400">{post.publishedDate}</span>
                    </div>

                    <h2 className="font-serif font-bold text-lg text-stone-900 leading-snug group-hover:text-emerald-900 transition-colors">
                      {post.titleBn}
                    </h2>

                    <p className="text-xs sm:text-sm text-stone-600 line-clamp-3 leading-[1.48] text-justify">
                      {post.excerpt}
                    </p>

                    <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-900 flex items-center justify-center shrink-0">
                          <User className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-stone-900 truncate">{post.author}</p>
                          <p className="text-[10px] text-stone-500 truncate">{post.authorRole}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="p-3.5 bg-stone-50 border-t border-stone-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openPostDetail(post);
                    }}
                    className="flex-1 py-2 px-3 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>সম্পূর্ণ পড়ুন</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={(e) => toggleSavePost(e, post.id)}
                    className={`p-2 rounded-xl text-xs font-semibold flex items-center justify-center transition-colors cursor-pointer border ${
                      isSaved
                        ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                        : 'bg-white border-stone-200 hover:bg-emerald-50 text-stone-700'
                    }`}
                    title={isSaved ? 'বুকমার্ক সরান' : 'বুকমার্ক করুন'}
                  >
                    <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-emerald-800 text-emerald-800' : 'opacity-60'}`} />
                  </button>

                  <ShareLinkButton
                    url={buildFullShareUrl('blog', post.id)}
                    title={`${post.titleBn} • ফ্রেম অব চাঁদপুর ব্লগ`}
                    text={post.excerpt}
                    variant="icon"
                    label="শেয়ার করুন"
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}

      <SubmitBlogModal
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        onSaveBlog={(newPost) => {
          onSaveBlog?.(newPost);
        }}
      />

      <VideoPlayerModal
        isOpen={Boolean(activeVideoPost)}
        videoUrl={activeVideoPost?.videoUrl}
        title={activeVideoPost?.titleBn || ''}
        subtitle={activeVideoPost?.author}
        onClose={() => setActiveVideoPost(null)}
      />
    </div>
  );
};
