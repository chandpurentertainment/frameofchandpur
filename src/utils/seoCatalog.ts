import {
  BUNDLED_BLOGS,
  BUNDLED_EVENTS,
  BUNDLED_FOODS,
  BUNDLED_PHOTOS,
  BUNDLED_PLACES,
  BUNDLED_STORE_PRODUCTS,
} from '../data/bundledSnapshot';
import { PageId } from '../types';

export const DEFAULT_PUBLIC_ORIGIN = 'https://frameofchandpur.netlify.app';
export const SITE_NAME_BN = 'ফ্রেম অব চাঁদপুর • Frame Of Chandpur';
export const DEFAULT_OG_IMAGE_PATH = '/og/boro-station-molhead.jpg';

export interface ResolvedSeoMeta {
  title: string;
  description: string;
  imagePath: string;
  imageAlt: string;
  ogType: 'website' | 'article';
  canonicalPath: string;
}

const BUNDLED_OG_IMAGE_IDS = new Set<string>([
  ...BUNDLED_PLACES.map((p) => p.id),
  ...BUNDLED_FOODS.map((f) => f.id),
  ...BUNDLED_EVENTS.map((e) => e.id),
  ...BUNDLED_BLOGS.map((b) => b.id),
  ...BUNDLED_PHOTOS.map((p) => p.id),
  ...BUNDLED_STORE_PRODUCTS.map((s) => s.id),
]);

const SECTION_DEFAULT_META: Record<
  Exclude<PageId, 'admin' | 'admin-places' | 'stories'>,
  ResolvedSeoMeta
> = {
  home: {
    title: 'ফ্রেম অব চাঁদপুর • Frame Of Chandpur',
    description:
      'চাঁদপুরের পর্যটন আকর্ষণ, ঐতিহাসিক স্থান, নদী ও ইলিশ ঐতিহ্য, ফটোগ্রাফি এবং লোকাল গল্পের ডিজিটাল আর্কাইভ।',
    imagePath: '/og/boro-station-molhead.jpg',
    imageAlt: 'বড় স্টেশন মোলহেড ও তিন নদীর মোহনা • ফ্রেম অব চাঁদপুর',
    ogType: 'website',
    canonicalPath: '/',
  },
  places: {
    title: 'চাঁদপুরের দর্শনীয় স্থানসমূহ • ফ্রেম অব চাঁদপুর',
    description:
      'পদ্মা-মেঘনার মোহনা থেকে প্রাচীন জমিদার বাড়ি ও ঐতিহাসিক স্থাপনা — চাঁদপুরের সকল দর্শনীয় স্থানের পূর্ণাঙ্গ গাইড।',
    imagePath: '/og/boro-station-molhead.jpg',
    imageAlt: 'চাঁদপুরের দর্শনীয় স্থানসমূহ • ফ্রেম অব চাঁদপুর',
    ogType: 'website',
    canonicalPath: '/places',
  },
  'amar-chandpur': {
    title: 'তৈরী করুন আপনার ঘুরে দেখা চাঁদপুর ট্রাভেল কার্ড • ফ্রেম অব চাঁদপুর',
    description:
      'আপনার নাম, ছবি ও চাঁদপুরের ৮ উপজেলার ভ্রমণ তালিকা দিয়ে ৪:৫ সাইজের ঘুরে দেখা চাঁদপুর ট্রাভেল কার্ড তৈরি করুন।',
    imagePath: '/og/chandpur-launch-ghat.jpg',
    imageAlt: 'ঘুরে দেখা চাঁদপুর ট্রাভেল কার্ড • ফ্রেম অব চাঁদপুর',
    ogType: 'website',
    canonicalPath: '/amar-chandpur',
  },
  'my-map': {
    title: 'মূল ম্যাপ ও কাস্টম রুট স্টুডিও • ফ্রেম অব চাঁদপুর',
    description:
      'চাঁদপুর জেলার ইন্টারেক্টিভ ভ্রমণ মানচিত্র এবং কাস্টম রুট পরিকল্পনা স্টুডিও।',
    imagePath: '/og/boro-station-molhead.jpg',
    imageAlt: 'চাঁদপুর ভ্রমণ মানচিত্র • ফ্রেম অব চাঁদপুর',
    ogType: 'website',
    canonicalPath: '/my-map',
  },
  food: {
    title: 'চাঁদপুরের বিখ্যাত খাবার • ফ্রেম অব চাঁদপুর',
    description:
      'পদ্মার সরিষা ইলিশ, মতলবের খাঁটি ক্ষীর, হাজী আউয়ালের মিষ্টি, ওয়ান মিনিট আইসক্রিম ও হাইমচরের মিষ্টি পানের স্বাদ ও ঠিকানা।',
    imagePath: '/og/food-shorshe-ilish.jpg',
    imageAlt: 'চাঁদপুরের বিখ্যাত খাবার ও ঐতিহ্য • ফ্রেম অব চাঁদপুর',
    ogType: 'website',
    canonicalPath: '/food',
  },
  events: {
    title: "ইভেন্ট'স ও উৎসব • ফ্রেম অব চাঁদপুর",
    description:
      'চাঁদপুরের ঐতিহ্যবাহী বিজয় মেলা, পিঠা উৎসব, ফটোগ্রাফি প্রদর্শনী ও সাম্প্রতিক সাংস্কৃতিক আয়োজনের সময়সূচি।',
    imagePath: '/og/event-1794931300341.jpg',
    imageAlt: 'চাঁদপুরের উৎসব ও ইভেন্টসমূহ • ফ্রেম অব চাঁদপুর',
    ogType: 'website',
    canonicalPath: '/events',
  },
  blog: {
    title: 'ব্লগ ও ভ্রমণ গল্প • ফ্রেম অব চাঁদপুর',
    description:
      'মেঘনার জেলে জীবন, ইলিশ ঐতিহ্য, ইতিহাস এবং চাঁদপুরের মানুষের প্রাণের গল্প পড়ুন ফ্রেম অব চাঁদপুর ব্লগে।',
    imagePath: '/og/blog-1794929055883.jpg',
    imageAlt: 'ফ্রেম অব চাঁদপুর ব্লগ ও লোকাল গল্প',
    ogType: 'website',
    canonicalPath: '/blog',
  },
  emergency: {
    title: 'চাঁদপুর জরুরী সেবা ও হেল্পলাইন • ফ্রেম অব চাঁদপুর',
    description:
      'চাঁদপুর জেলার জরুরি পুলিশ, ফায়ার সার্ভিস, হাসপাতাল, অ্যাম্বুলেন্স, নৌ-পুলিশ ও কন্ট্রোল রুম নম্বরসমূহ।',
    imagePath: '/og/roktodhara-monument.jpg',
    imageAlt: 'চাঁদপুর জরুরী সেবা ও হেল্পলাইন • ফ্রেম অব চাঁদপুর',
    ogType: 'website',
    canonicalPath: '/emergency',
  },
  photography: {
    title: 'ফটোগ্রাফি ও ভিজ্যুয়াল গ্যালারি • ফ্রেম অব চাঁদপুর',
    description:
      'চাঁদপুরের নদী, সূর্যাস্ত, জনজীবন ও ঐতিহ্যের অসাধারণ সব স্থিরচিত্রের ভিজ্যুয়াল গ্যালারি।',
    imagePath: '/og/photo-1794844747151.jpg',
    imageAlt: 'ফ্রেম অব চাঁদপুর ফটোগ্রাফি গ্যালারি',
    ogType: 'website',
    canonicalPath: '/photography',
  },
  business: {
    title: 'বিজনেস প্রোমোশন • ফ্রেম অব চাঁদপুর',
    description:
      'চাঁদপুরের স্থানীয় ব্যবসা, ব্র্যান্ড, রেস্টুরেন্ট ও উদ্যোগের ডিজিটাল প্রচারণা প্যাকেজসমূহ।',
    imagePath: '/og/place-1794845761246.jpg',
    imageAlt: 'ফ্রেম অব চাঁদপুর বিজনেস প্রোমোশন',
    ogType: 'website',
    canonicalPath: '/business',
  },
  'frame-store': {
    title: 'Frame Store • চাঁদপুরের খাঁটি পণ্যের সমাহার',
    description:
      'ইলিশের বাড়ি চাঁদপুর থেকে পদ্মা-মেঘনার তাজা রুপালি ইলিশ ও ঐতিহ্যবাহী পণ্য সরাসরি আপনার ঠিকানায়।',
    imagePath: '/og/prod-1794842915940.jpg',
    imageAlt: 'Frame Store • চাঁদপুরের খাঁটি পণ্য',
    ogType: 'website',
    canonicalPath: '/frame-store',
  },
  quiz: {
    title: 'মহান বিজয় দিবস চাঁদপুর কুইজ প্রতিযোগিতা • ফ্রেম অব চাঁদপুর',
    description:
      'মহান বিজয় দিবস উপলক্ষ্যে চাঁদপুর সম্পর্কিত ২০টি প্রশ্নের কুইজে সবচেয়ে কম সময়ে সঠিক উত্তর দিয়ে জিতে নিন আকর্ষণীয় গিফট।',
    imagePath: '/og/hajiganj-grand-mosque.jpg',
    imageAlt: 'মহান বিজয় দিবস চাঁদপুর কুইজ প্রতিযোগিতা • ফ্রেম অব চাঁদপুর',
    ogType: 'website',
    canonicalPath: '/quiz',
  },
  about: {
    title: 'আমাদের সম্পর্কে • ফ্রেম অব চাঁদপুর',
    description:
      'আমাদের চোখে আমাদের চাঁদপুর — চাঁদপুরের ঐতিহ্য, সংস্কৃতি, পর্যটন ও মানুষের গল্প তুলে ধরার ডিজিটাল প্ল্যাটফর্ম।',
    imagePath: '/og/lohogor-moth.jpg',
    imageAlt: 'ফ্রেম অব চাঁদপুর সম্পর্কে',
    ogType: 'website',
    canonicalPath: '/about',
  },
};

export function cleanMetaText(raw?: string | null, maxLen = 155): string {
  if (!raw) return '';
  const cleaned = raw.replace(/\s+/g, ' ').replace(/[*_#`]/g, '').trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

export function resolveItemOgImagePath(
  itemId?: string,
  fallbackMediaUrl?: string
): string {
  if (itemId && BUNDLED_OG_IMAGE_IDS.has(itemId)) {
    return `/og/${encodeURIComponent(itemId)}.jpg`;
  }
  if (fallbackMediaUrl && !fallbackMediaUrl.startsWith('data:')) {
    return fallbackMediaUrl;
  }
  return DEFAULT_OG_IMAGE_PATH;
}

export function toAbsoluteAssetUrl(origin: string, assetPathOrUrl: string): string {
  if (/^https?:\/\//i.test(assetPathOrUrl)) {
    return assetPathOrUrl;
  }
  const cleanOrigin = origin.replace(/\/+$/, '');
  const cleanPath = assetPathOrUrl.startsWith('/')
    ? assetPathOrUrl
    : `/${assetPathOrUrl}`;
  return `${cleanOrigin}${cleanPath}`;
}

export function resolveSeoMetaFromUrl(rawUrl: string): ResolvedSeoMeta {
  let pathname = '/';
  let searchParams = new URLSearchParams();

  try {
    const parsed = new URL(rawUrl, DEFAULT_PUBLIC_ORIGIN);
    pathname = parsed.pathname || '/';
    searchParams = parsed.searchParams;
  } catch {
    pathname = rawUrl.split('?')[0] || '/';
  }

  const queryPage = searchParams.get('page') || searchParams.get('p');
  const queryId =
    searchParams.get('id') || searchParams.get('post') || searchParams.get('item');

  let section = '';
  let itemId = '';

  if (queryPage) {
    section = queryPage.toLowerCase().trim();
    itemId = queryId ? decodeURIComponent(queryId).trim() : '';
  } else {
    const segments = pathname
      .replace(/^\/+|\/+$/g, '')
      .split('/')
      .filter(Boolean);
    section = (segments[0] || '').toLowerCase();
    if (segments[1]) {
      try {
        itemId = decodeURIComponent(segments.slice(1).join('/')).trim();
      } catch {
        itemId = segments.slice(1).join('/').trim();
      }
    }
  }

  if (section === 'places' || section === 'place') {
    if (itemId) {
      const place = BUNDLED_PLACES.find((p) => p.id === itemId);
      if (place) {
        return {
          title: `${place.titleBn} • ফ্রেম অব চাঁদপুর`,
          description:
            cleanMetaText(place.tagline || place.description) ||
            SECTION_DEFAULT_META.places.description,
          imagePath: resolveItemOgImagePath(place.id, place.coverImage?.url),
          imageAlt: `${place.titleBn} • ${place.upazilaNameBn || 'চাঁদপুর'}`,
          ogType: 'article',
          canonicalPath: `/places/${encodeURIComponent(place.id)}`,
        };
      }
    }
    return SECTION_DEFAULT_META.places;
  }

  if (section === 'food' || section === 'foods') {
    if (itemId) {
      const food = BUNDLED_FOODS.find((f) => f.id === itemId);
      if (food) {
        return {
          title: `${food.titleBn} • চাঁদপুরের বিখ্যাত খাবার`,
          description:
            cleanMetaText(food.description) ||
            SECTION_DEFAULT_META.food.description,
          imagePath: resolveItemOgImagePath(food.id, food.image),
          imageAlt: `${food.titleBn} • ফ্রেম অব চাঁদপুর`,
          ogType: 'article',
          canonicalPath: `/food/${encodeURIComponent(food.id)}`,
        };
      }
    }
    return SECTION_DEFAULT_META.food;
  }

  if (section === 'events' || section === 'event') {
    if (itemId) {
      const ev = BUNDLED_EVENTS.find((e) => e.id === itemId);
      if (ev) {
        return {
          title: `${ev.titleBn} • ইভেন্ট'স • ফ্রেম অব চাঁদপুর`,
          description:
            cleanMetaText(ev.description) ||
            SECTION_DEFAULT_META.events.description,
          imagePath: resolveItemOgImagePath(ev.id, ev.coverImage),
          imageAlt: `${ev.titleBn} • ফ্রেম অব চাঁদপুর`,
          ogType: 'article',
          canonicalPath: `/events/${encodeURIComponent(ev.id)}`,
        };
      }
    }
    return SECTION_DEFAULT_META.events;
  }

  if (section === 'blog' || section === 'blogs') {
    if (itemId) {
      const post = BUNDLED_BLOGS.find((b) => b.id === itemId);
      if (post) {
        return {
          title: `${post.titleBn} • ব্লগ • ফ্রেম অব চাঁদপুর`,
          description:
            cleanMetaText(post.excerpt || post.content?.[0]) ||
            SECTION_DEFAULT_META.blog.description,
          imagePath: resolveItemOgImagePath(post.id, post.coverImage),
          imageAlt: `${post.titleBn} • ফ্রেম অব চাঁদপুর`,
          ogType: 'article',
          canonicalPath: `/blog/${encodeURIComponent(post.id)}`,
        };
      }
    }
    return SECTION_DEFAULT_META.blog;
  }

  if (
    section === 'photography' ||
    section === 'photo' ||
    section === 'photos' ||
    section === 'gallery'
  ) {
    if (itemId) {
      const photo = BUNDLED_PHOTOS.find((p) => p.id === itemId);
      if (photo) {
        return {
          title: `${photo.titleBn} • ফটোগ্রাফি আর্কাইভ`,
          description: cleanMetaText(
            `ছবি: ${photo.photographer} | স্থান: ${photo.location || 'চাঁদপুর'}`
          ),
          imagePath: resolveItemOgImagePath(photo.id, photo.imageUrl),
          imageAlt: `${photo.titleBn} • ফ্রেম অব চাঁদপুর`,
          ogType: 'article',
          canonicalPath: `/photography/${encodeURIComponent(photo.id)}`,
        };
      }
    }
    return SECTION_DEFAULT_META.photography;
  }

  if (
    section === 'frame-store' ||
    section === 'store' ||
    section === 'product' ||
    section === 'products'
  ) {
    if (itemId) {
      const product = BUNDLED_STORE_PRODUCTS.find((p) => p.id === itemId);
      if (product) {
        return {
          title: `${product.titleBn} • Frame Store`,
          description:
            cleanMetaText(product.tagline || product.description) ||
            SECTION_DEFAULT_META['frame-store'].description,
          imagePath: resolveItemOgImagePath(product.id, product.mainImage),
          imageAlt: `${product.titleBn} • Frame Store`,
          ogType: 'article',
          canonicalPath: `/frame-store/${encodeURIComponent(product.id)}`,
        };
      }
    }
    return SECTION_DEFAULT_META['frame-store'];
  }

  if (
    section === 'amar-chandpur' ||
    section === 'amarchandpur' ||
    section === 'chandpur-tracker'
  ) {
    return SECTION_DEFAULT_META['amar-chandpur'];
  }
  if (section === 'my-map' || section === 'mymap') {
    return SECTION_DEFAULT_META['my-map'];
  }
  if (section === 'emergency' || section === 'helpline') {
    return SECTION_DEFAULT_META.emergency;
  }
  if (section === 'business' || section === 'promotion') {
    return SECTION_DEFAULT_META.business;
  }
  if (section === 'quiz') {
    if (itemId) {
      return {
        ...SECTION_DEFAULT_META.quiz,
        title: 'কুইজ ফলাফল ও উত্তরপত্র কার্ড • ফ্রেম অব চাঁদপুর',
        description:
          'মহান বিজয় দিবস উপলক্ষ্যে ফ্রেম অব চাঁদপুর আয়োজিত চাঁদপুর বিষয়ক কুইজের ব্যক্তিগত ফলাফল ও ৪:৫ উত্তরপত্র কার্ড।',
        canonicalPath: `/quiz/result/${encodeURIComponent(itemId)}`,
      };
    }
    return SECTION_DEFAULT_META.quiz;
  }
  if (section === 'about') {
    return SECTION_DEFAULT_META.about;
  }

  return SECTION_DEFAULT_META.home;
}

export function getAllPrerenderRoutes(): string[] {
  return [
    '/',
    '/places',
    '/amar-chandpur',
    '/my-map',
    '/food',
    '/events',
    '/blog',
    '/emergency',
    '/photography',
    '/business',
    '/frame-store',
    '/quiz',
    '/about',
    ...BUNDLED_PLACES.map((p) => `/places/${encodeURIComponent(p.id)}`),
    ...BUNDLED_FOODS.map((f) => `/food/${encodeURIComponent(f.id)}`),
    ...BUNDLED_EVENTS.map((e) => `/events/${encodeURIComponent(e.id)}`),
    ...BUNDLED_BLOGS.map((b) => `/blog/${encodeURIComponent(b.id)}`),
    ...BUNDLED_PHOTOS.map((p) => `/photography/${encodeURIComponent(p.id)}`),
    ...BUNDLED_STORE_PRODUCTS.map(
      (s) => `/frame-store/${encodeURIComponent(s.id)}`
    ),
  ];
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Replaces or injects all title, canonical, OpenGraph, and Twitter Card meta tags
 * in an HTML document string so social crawlers get exact per-page/per-post previews.
 */
export function injectSeoMetaIntoHtml(
  html: string,
  origin: string,
  meta: ResolvedSeoMeta
): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const fullUrl = toAbsoluteAssetUrl(cleanOrigin, meta.canonicalPath);
  const fullImage = toAbsoluteAssetUrl(cleanOrigin, meta.imagePath);
  const imageType = /\.png(\?|$)/i.test(fullImage)
    ? 'image/png'
    : /\.webp(\?|$)/i.test(fullImage)
    ? 'image/webp'
    : 'image/jpeg';

  let out = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtmlText(meta.title)}</title>`
  );

  // Strip existing dynamic SEO tags before inserting fresh canonical/OG/Twitter block
  out = out
    .replace(/<meta\s+name="description"[^>]*>\s*/gi, '')
    .replace(/<link\s+rel="canonical"[^>]*>\s*/gi, '')
    .replace(/<meta\s+property="og:[^"]+"[^>]*>\s*/gi, '')
    .replace(/<meta\s+name="twitter:[^"]+"[^>]*>\s*/gi, '');

  const seoTags = [
    `    <meta name="description" content="${escapeHtmlAttr(meta.description)}" />`,
    `    <link rel="canonical" href="${escapeHtmlAttr(fullUrl)}" />`,
    `    <meta property="og:locale" content="bn_BD" />`,
    `    <meta property="og:site_name" content="${escapeHtmlAttr(SITE_NAME_BN)}" />`,
    `    <meta property="og:type" content="${meta.ogType}" />`,
    `    <meta property="og:url" content="${escapeHtmlAttr(fullUrl)}" />`,
    `    <meta property="og:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `    <meta property="og:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `    <meta property="og:image" content="${escapeHtmlAttr(fullImage)}" />`,
    `    <meta property="og:image:secure_url" content="${escapeHtmlAttr(fullImage)}" />`,
    `    <meta property="og:image:type" content="${imageType}" />`,
    `    <meta property="og:image:width" content="1200" />`,
    `    <meta property="og:image:height" content="630" />`,
    `    <meta property="og:image:alt" content="${escapeHtmlAttr(meta.imageAlt)}" />`,
    `    <meta name="twitter:card" content="summary_large_image" />`,
    `    <meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `    <meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `    <meta name="twitter:image" content="${escapeHtmlAttr(fullImage)}" />`,
    `    <meta name="twitter:image:alt" content="${escapeHtmlAttr(meta.imageAlt)}" />`,
  ].join('\n');

  return out.replace('</head>', `${seoTags}\n  </head>`);
}
