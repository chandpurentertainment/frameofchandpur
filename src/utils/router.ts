import { PageId } from '../types';

export interface ParsedRoute {
  page: PageId;
  itemId?: string;
}

const VALID_PAGES: PageId[] = [
  'home',
  'places',
  'amar-chandpur',
  'my-map',
  'food',
  'events',
  'blog',
  'emergency',
  'photography',
  'business',
  'frame-store',
  'quiz',
  'about',
  'admin',
  'admin-places',
];

function normalizeSegment(seg: string): string {
  try {
    return decodeURIComponent(seg).trim();
  } catch {
    return seg.trim();
  }
}

/**
 * Builds a clean, unique URL path for any menu, page, or individual post.
 */
export function buildRoutePath(page: PageId, itemId?: string): string {
  const cleanId = itemId ? encodeURIComponent(itemId) : '';

  switch (page) {
    case 'home':
      return '/';
    case 'places':
      return cleanId ? `/places/${cleanId}` : '/places';
    case 'amar-chandpur':
      return '/amar-chandpur';
    case 'my-map':
      return '/my-map';
    case 'food':
      return cleanId ? `/food/${cleanId}` : '/food';
    case 'events':
      return cleanId ? `/events/${cleanId}` : '/events';
    case 'blog':
      return cleanId ? `/blog/${cleanId}` : '/blog';
    case 'emergency':
      return '/emergency';
    case 'photography':
      return cleanId ? `/photography/${cleanId}` : '/photography';
    case 'frame-store':
      return cleanId ? `/frame-store/${cleanId}` : '/frame-store';
    case 'business':
      return '/business';
    case 'quiz':
      return cleanId ? `/quiz/result/${cleanId}` : '/quiz';
    case 'about':
      return '/about';
    case 'admin':
    case 'admin-places':
      return '/admin';
    default:
      return '/';
  }
}

/**
 * Returns the full shareable absolute URL for a page or post.
 */
export function buildFullShareUrl(page: PageId, itemId?: string): string {
  const path = buildRoutePath(page, itemId);
  if (typeof window === 'undefined') return path;
  return `${window.location.origin}${path}`;
}

/**
 * Parses a route from path, hash, or query parameters so shared links work seamlessly.
 */
export function parseRouteFromLocation(loc?: Location): ParsedRoute {
  const locationObj = loc || (typeof window !== 'undefined' ? window.location : undefined);
  if (!locationObj) return { page: 'home' };

  // 1. Check query params (?page=places&id=...)
  const searchParams = new URLSearchParams(locationObj.search || '');
  const queryPage = searchParams.get('page') || searchParams.get('p');
  const queryResultId = searchParams.get('result') || undefined;
  const queryId =
    searchParams.get('id') || searchParams.get('post') || searchParams.get('item') || queryResultId || undefined;
  if (queryResultId && !queryPage) {
    return {
      page: 'quiz',
      itemId: normalizeSegment(queryResultId),
    };
  }
  if (queryPage && VALID_PAGES.includes(queryPage as PageId)) {
    return {
      page: queryPage === 'admin-places' ? 'admin' : (queryPage as PageId),
      itemId: queryId ? normalizeSegment(queryId) : undefined,
    };
  }

  // 2. Check hash routes (#/places/...)
  const rawHash = (locationObj.hash || '').replace(/^#\/?/, '').trim();
  const rawPath = (locationObj.pathname || '/').replace(/^\/+/, '').trim();
  const effectivePath = rawHash || rawPath;

  if (!effectivePath) {
    return { page: 'home' };
  }

  const segments = effectivePath.split('/').filter(Boolean);
  const first = (segments[0] || '').toLowerCase();
  const second = segments[1] ? normalizeSegment(segments.slice(1).join('/')) : undefined;

  switch (first) {
    case 'places':
    case 'place':
      return { page: 'places', itemId: second };
    case 'amar-chandpur':
    case 'amarchandpur':
    case 'chandpur-tracker':
      return { page: 'amar-chandpur' };
    case 'my-map':
    case 'mymap':
      return { page: 'my-map' };
    case 'food':
    case 'foods':
      return { page: 'food', itemId: second };
    case 'events':
    case 'event':
      return { page: 'events', itemId: second };
    case 'blog':
    case 'blogs':
      return { page: 'blog', itemId: second };
    case 'emergency':
    case 'helpline':
      return { page: 'emergency' };
    case 'photography':
    case 'photo':
    case 'photos':
    case 'gallery':
      return { page: 'photography', itemId: second };
    case 'frame-store':
    case 'store':
    case 'product':
    case 'products':
      return { page: 'frame-store', itemId: second };
    case 'business':
    case 'promotion':
      return { page: 'business' };
    case 'quiz': {
      // Support /quiz/result/<id> or /quiz/<id>
      if (segments[1] && segments[1].toLowerCase() === 'result' && segments[2]) {
        return { page: 'quiz', itemId: normalizeSegment(segments.slice(2).join('/')) };
      }
      return { page: 'quiz', itemId: second };
    }
    case 'about':
      return { page: 'about' };
    case 'admin':
    case 'admin-places':
      return { page: 'admin' };
    default:
      return { page: 'home' };
  }
}

/**
 * Updates the browser URL without reloading the page.
 */
export function pushAppRoute(page: PageId, itemId?: string, replace = false): string {
  const nextPath = buildRoutePath(page, itemId);
  if (typeof window !== 'undefined') {
    const currentFull = `${window.location.pathname}${window.location.search}`;
    if (currentFull !== nextPath) {
      if (replace) {
        window.history.replaceState({ page, itemId }, '', nextPath);
      } else {
        window.history.pushState({ page, itemId }, '', nextPath);
      }
    }
  }
  return nextPath;
}

/**
 * Updates document title, canonical URL, OpenGraph, and Twitter Card meta tags for the active view.
 */
export function syncPageMeta(options: {
  title: string;
  description?: string;
  url?: string;
  image?: string;
  imageAlt?: string;
  type?: 'website' | 'article';
}) {
  if (typeof document === 'undefined') return;
  document.title = options.title;

  const ensureMeta = (attr: 'name' | 'property', key: string, content: string) => {
    let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  ensureMeta('property', 'og:title', options.title);
  ensureMeta('name', 'twitter:title', options.title);

  if (options.type) {
    ensureMeta('property', 'og:type', options.type);
  }
  if (options.description) {
    ensureMeta('name', 'description', options.description);
    ensureMeta('property', 'og:description', options.description);
    ensureMeta('name', 'twitter:description', options.description);
  }
  if (options.url) {
    ensureMeta('property', 'og:url', options.url);
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', options.url);
  }
  if (options.image) {
    const absImage =
      /^https?:\/\//i.test(options.image) || typeof window === 'undefined'
        ? options.image
        : `${window.location.origin}${options.image.startsWith('/') ? '' : '/'}${options.image}`;
    ensureMeta('property', 'og:image', absImage);
    ensureMeta('property', 'og:image:secure_url', absImage);
    ensureMeta('name', 'twitter:image', absImage);
  }
  if (options.imageAlt) {
    ensureMeta('property', 'og:image:alt', options.imageAlt);
    ensureMeta('name', 'twitter:image:alt', options.imageAlt);
  }
}

/**
 * Copies text reliably even inside restricted iframe environments.
 */
export async function copyTextReliably(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
