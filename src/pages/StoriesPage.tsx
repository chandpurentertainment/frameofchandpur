import React, { useState } from 'react';
import { Story } from '../types';
import { STORIES_DATA } from '../data/mockData';
import { AdminPhotoPlaceholder } from '../components/common/AdminPhotoPlaceholder';
import { BookOpen, Clock, User, Share2, ArrowLeft, Volume2, ArrowRight } from 'lucide-react';

interface StoriesPageProps {
  initialStoryId?: string;
}

export const StoriesPage: React.FC<StoriesPageProps> = ({ initialStoryId }) => {
  const [selectedStoryId, setSelectedStoryId] = useState<string | null>(initialStoryId || null);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);

  const selectedStory = STORIES_DATA.find((s) => s.id === selectedStoryId);

  const filteredStories = STORIES_DATA.filter((story) => {
    if (categoryFilter === 'all') return true;
    return story.category.includes(categoryFilter);
  });

  const handleShareStory = (story: Story) => {
    if (navigator.share) {
      navigator.share({
        title: `${story.titleBn} - ফ্রেম অব চাঁদপুর`,
        text: story.excerpt,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('গল্পের লিংক কপি করা হয়েছে!');
    }
  };

  // If viewing a full story article
  if (selectedStory) {
    return (
      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 animate-in fade-in">
        {/* Back Button */}
        <button
          onClick={() => setSelectedStoryId(null)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-800 hover:text-emerald-950 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>সব গল্পে ফিরে যান</span>
        </button>

        {/* Article Header */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs text-stone-500">
            <span className="font-semibold text-emerald-800">{selectedStory.category}</span>
            <span aria-hidden="true">·</span>
            <span>{selectedStory.publishedDate}</span>
            <span aria-hidden="true">·</span>
            <span>{selectedStory.readTime}</span>
          </div>

          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-serif font-bold text-stone-900 leading-tight">
            {selectedStory.titleBn}
          </h1>

          <p className="text-sm sm:text-lg text-stone-600 leading-[1.48] font-light text-justify">
            {selectedStory.excerpt}
          </p>

          {/* Author Bar */}
          <div className="pt-4 border-y border-stone-200/80 flex flex-wrap items-center justify-between gap-4 py-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-900 text-amber-200 flex items-center justify-center font-bold text-sm">
                <User className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-stone-900">{selectedStory.author}</p>
                <p className="text-xs text-stone-500">{selectedStory.authorRole}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsPlayingAudio(!isPlayingAudio)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 transition-colors ${
                  isPlayingAudio
                    ? 'bg-emerald-900 text-white border-emerald-900'
                    : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
                }`}
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{isPlayingAudio ? 'অডিও চলছে...' : 'গল্প শুনুন'}</span>
              </button>

              <button
                onClick={() => handleShareStory(selectedStory)}
                className="p-2 text-stone-600 hover:text-stone-900 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors"
                title="শেয়ার করুন"
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Featured Cover Area */}
        <div className="rounded-2xl overflow-hidden aspect-[16/9] shadow-md border border-stone-200">
          {selectedStory.isRealPhotoUploaded && selectedStory.coverImage ? (
            <img
              src={selectedStory.coverImage}
              alt={selectedStory.titleBn}
              className="w-full h-full object-cover"
            />
          ) : (
            <AdminPhotoPlaceholder
              title={selectedStory.titleBn}
              categoryName={selectedStory.category}
              locationName={selectedStory.author}
              aspectRatio="aspect-[16/9]"
            />
          )}
        </div>

        {/* Pull Quote */}
        {selectedStory.quote && (
          <div className="bg-emerald-50/70 border-l-4 border-emerald-800 p-6 rounded-r-2xl my-6">
            <p className="font-serif text-base sm:text-lg text-emerald-950 italic leading-[1.5] text-justify">
              "{selectedStory.quote}"
            </p>
          </div>
        )}

        {/* Article Paragraphs */}
        <div className="prose prose-stone max-w-none text-base sm:text-lg leading-[1.5] text-stone-800 space-y-3">
          {selectedStory.content.map((p, idx) => (
            <p key={idx} className="text-justify leading-[1.5]">
              {p}
            </p>
          ))}
        </div>

        {/* Tags */}
        <div className="pt-6 border-t border-stone-200 flex flex-wrap items-center gap-2 text-xs text-stone-600">
          <span className="font-semibold text-stone-800">বিষয়:</span>
          {selectedStory.tags.map((tag) => (
            <span key={tag} className="px-2.5 py-1 bg-stone-100 rounded-md">
              #{tag}
            </span>
          ))}
        </div>

        {/* Next Story Suggestions */}
        <div className="pt-8 border-t border-stone-200 space-y-4">
          <h3 className="text-lg font-serif font-bold text-stone-900">আরও গল্প ও স্মৃতি</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {STORIES_DATA.filter((s) => s.id !== selectedStory.id).map((s) => (
              <div
                key={s.id}
                onClick={() => {
                  setSelectedStoryId(s.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="p-4 bg-white rounded-xl border border-stone-200 hover:border-emerald-800/40 cursor-pointer transition-all space-y-1.5 group"
              >
                <span className="text-[10px] font-semibold text-emerald-800 uppercase">{s.category}</span>
                <h4 className="font-bold text-stone-900 group-hover:text-emerald-900 text-sm">{s.titleBn}</h4>
                <p className="text-xs text-stone-500 line-clamp-2">{s.excerpt}</p>
              </div>
            ))}
          </div>
        </div>
      </article>
    );
  }

  // Stories Index Grid
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 uppercase tracking-wider">
          <BookOpen className="w-3.5 h-3.5" />
          <span>সম্পাদকীয় ও ঐতিহ্য</span>
          <span>·</span>
          <span>Stories of Chandpur</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-serif font-bold text-stone-900 tracking-tight">
          চাঁদপুরের গল্প ও লোকঐতিহ্য
        </h1>
        <p className="text-sm sm:text-base text-stone-600 max-w-2xl">
          নদীর বুকে জেলেদের রূপালি লড়াই, শতাব্দী প্রাচীন মিষ্টি কারিগরদের স্মৃতি, প্রত্নতত্ত্ব এবং মুক্তিযুদ্ধকালীন বীরত্বের গভীর আখ্যান।
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto text-xs pb-1">
        <button
          onClick={() => setCategoryFilter('all')}
          className={`px-3 py-1.5 rounded-lg whitespace-nowrap font-medium transition-colors ${
            categoryFilter === 'all'
              ? 'bg-emerald-900 text-white'
              : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
          }`}
        >
          সব গল্প
        </button>
        <button
          onClick={() => setCategoryFilter('নদী')}
          className={`px-3 py-1.5 rounded-lg whitespace-nowrap font-medium transition-colors ${
            categoryFilter === 'নদী'
              ? 'bg-emerald-900 text-white'
              : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
          }`}
        >
          নদী ও লোকজীবন
        </button>
        <button
          onClick={() => setCategoryFilter('খাবার')}
          className={`px-3 py-1.5 rounded-lg whitespace-nowrap font-medium transition-colors ${
            categoryFilter === 'খাবার'
              ? 'bg-emerald-900 text-white'
              : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
          }`}
        >
          খাবার ও স্বাদ
        </button>
        <button
          onClick={() => setCategoryFilter('ইতিহাস')}
          className={`px-3 py-1.5 rounded-lg whitespace-nowrap font-medium transition-colors ${
            categoryFilter === 'ইতিহাস'
              ? 'bg-emerald-900 text-white'
              : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
          }`}
        >
          ইতিহাস ও জমিদার বাড়ি
        </button>
      </div>

      {/* Magazine Layout Stories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredStories.map((story) => (
          <div
            key={story.id}
            onClick={() => setSelectedStoryId(story.id)}
            className="bg-white rounded-2xl overflow-hidden border border-stone-200/80 shadow-xs hover:shadow-lg transition-all cursor-pointer flex flex-col group"
          >
            <div className="relative aspect-[16/10] overflow-hidden bg-stone-100">
              {story.isRealPhotoUploaded && story.coverImage ? (
                <img
                  src={story.coverImage}
                  alt={story.titleBn}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              ) : (
                <AdminPhotoPlaceholder
                  title={story.titleBn}
                  categoryName={story.category}
                  locationName={story.author}
                  aspectRatio="aspect-[16/10]"
                />
              )}
            </div>

            <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-stone-400">
                  <span>{story.publishedDate}</span>
                  <span aria-hidden="true">·</span>
                  <span>{story.readTime}</span>
                </div>

                <h3 className="font-serif font-bold text-lg text-stone-900 group-hover:text-emerald-950 transition-colors leading-snug">
                  {story.titleBn}
                </h3>

                <p className="text-xs text-stone-600 line-clamp-3 leading-relaxed">
                  {story.excerpt}
                </p>
              </div>

              <div className="pt-4 border-t border-stone-100 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-stone-800">{story.author}</p>
                  <p className="text-[10px] text-stone-400">{story.authorRole}</p>
                </div>

                <span className="text-xs font-semibold text-emerald-800 group-hover:translate-x-1 transition-transform flex items-center gap-1">
                  পড়ুন <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
