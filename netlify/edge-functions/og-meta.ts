const DEFAULT_ORIGIN = 'https://frameofchandpur.netlify.app';
const FIREBASE_PROJECT_ID = 'macro-ember-kh5g6';
const FIRESTORE_DATABASE_ID =
  'ai-studio-frameofchandpur-390859b7-b369-49d3-a366-c2f1eba165df';

interface EdgeContext {
  next: () => Promise<Response>;
}

export const config = {
  path: '/*',
  excludedPath: [
    '/assets/*',
    '/media/*',
    '/og/*',
    '/fonts/*',
    '/*.js',
    '/*.css',
    '/*.webp',
    '/*.jpg',
    '/*.jpeg',
    '/*.png',
    '/*.svg',
    '/*.ico',
    '/*.ttf',
    '/*.woff2',
    '/*.json',
    '/*.txt',
    '/*.xml',
  ],
};

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeText(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function cleanText(raw?: string, maxLen = 155): string {
  if (!raw) return '';
  const cleaned = raw.replace(/\s+/g, ' ').replace(/[*_#`]/g, '').trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

function readFsString(
  fields: Record<string, Record<string, unknown>> | undefined,
  key: string
): string {
  const val = fields?.[key];
  if (!val) return '';
  if (typeof val.stringValue === 'string') return val.stringValue;
  return '';
}

function readFsArrayFirstString(
  fields: Record<string, Record<string, unknown>> | undefined,
  key: string
): string {
  const arr = fields?.[key]?.arrayValue as
    | { values?: Array<{ stringValue?: string }> }
    | undefined;
  return arr?.values?.[0]?.stringValue || '';
}

function readFsCoverImage(
  fields: Record<string, Record<string, unknown>> | undefined,
  collection: string
): string {
  if (!fields) return '';
  if (collection === 'places') {
    const mapFields = (
      fields.coverImage?.mapValue as
        | { fields?: Record<string, Record<string, unknown>> }
        | undefined
    )?.fields;
    const url = readFsString(mapFields, 'url');
    if (url && !url.startsWith('data:')) return url;
  }
  const directKey =
    collection === 'foods'
      ? 'image'
      : collection === 'photos'
      ? 'imageUrl'
      : collection === 'store_products'
      ? 'mainImage'
      : 'coverImage';
  const directUrl = readFsString(fields, directKey);
  if (directUrl && !directUrl.startsWith('data:')) return directUrl;
  return '';
}

async function fetchDynamicFirestoreMeta(
  pathname: string,
  origin: string
): Promise<{
  title: string;
  description: string;
  imageUrl: string;
  canonicalUrl: string;
} | null> {
  const segments = pathname.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  if (segments.length < 2) return null;

  const section = segments[0].toLowerCase();
  let itemId = segments.slice(1).join('/');
  try {
    itemId = decodeURIComponent(itemId).trim();
  } catch {
    itemId = itemId.trim();
  }

  if (!itemId || !/^[a-zA-Z0-9_-]+$/.test(itemId)) return null;

  let collection = '';
  let titleSuffix = ' • ফ্রেম অব চাঁদপুর';
  if (section === 'places' || section === 'place') {
    collection = 'places';
  } else if (section === 'food' || section === 'foods') {
    collection = 'foods';
    titleSuffix = ' • চাঁদপুরের বিখ্যাত খাবার';
  } else if (section === 'events' || section === 'event') {
    collection = 'events';
    titleSuffix = " • ইভেন্ট'স • ফ্রেম অব চাঁদপুর";
  } else if (section === 'blog' || section === 'blogs') {
    collection = 'blogs';
    titleSuffix = ' • ব্লগ • ফ্রেম অব চাঁদপুর';
  } else if (
    section === 'photography' ||
    section === 'photo' ||
    section === 'photos' ||
    section === 'gallery'
  ) {
    collection = 'photos';
    titleSuffix = ' • ফটোগ্রাফি আর্কাইভ';
  } else if (
    section === 'frame-store' ||
    section === 'store' ||
    section === 'product' ||
    section === 'products'
  ) {
    collection = 'store_products';
    titleSuffix = ' • Frame Store';
  } else {
    return null;
  }

  const endpoint = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DATABASE_ID}/documents/${collection}/${encodeURIComponent(
    itemId
  )}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1600);

  try {
    const res = await fetch(endpoint, { signal: controller.signal });
    if (!res.ok) return null;
    const doc = (await res.json()) as {
      fields?: Record<string, Record<string, unknown>>;
    };
    const fields = doc.fields;
    if (!fields) return null;

    const titleBn = readFsString(fields, 'titleBn');
    if (!titleBn) return null;

    const rawDesc =
      readFsString(fields, 'tagline') ||
      readFsString(fields, 'excerpt') ||
      readFsString(fields, 'description') ||
      readFsArrayFirstString(fields, 'content') ||
      (collection === 'photos'
        ? `ছবি: ${readFsString(fields, 'photographer')} | স্থান: ${
            readFsString(fields, 'location') || 'চাঁদপুর'
          }`
        : '');

    const rawImage = readFsCoverImage(fields, collection);
    const imageUrl = rawImage
      ? /^https?:\/\//i.test(rawImage)
        ? rawImage
        : `${origin}${rawImage.startsWith('/') ? '' : '/'}${rawImage}`
      : `${origin}/og/boro-station-molhead.jpg`;

    return {
      title: `${titleBn}${titleSuffix}`,
      description:
        cleanText(rawDesc) ||
        'ফ্রেম অব চাঁদপুর • চাঁদপুরের পর্যটন, ইতিহাস, খাবার ও লোকাল গল্প।',
      imageUrl,
      canonicalUrl: `${origin}${pathname}`,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(request: Request, context: EdgeContext) {
  const response = await context.next();
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) {
    return response;
  }

  const reqUrl = new URL(request.url);
  const origin = reqUrl.origin.replace(/\/+$/, '');
  let html = await response.text();

  // Keep domain aligned with whichever host serves the page
  if (origin !== DEFAULT_ORIGIN) {
    html = html.split(DEFAULT_ORIGIN).join(origin);
  }

  // If this path wasn't statically prerendered (e.g. a newly added Firestore CMS post),
  // look up the live document via Firestore REST API and inject its OG tags.
  const isAlreadyPrerendered =
    html.includes(`<link rel="canonical" href="${origin}${reqUrl.pathname}"`) ||
    html.includes(
      `<link rel="canonical" href="${origin}${reqUrl.pathname.replace(/\/$/, '')}"`
    );

  if (!isAlreadyPrerendered && reqUrl.pathname !== '/') {
    const dynamicMeta = await fetchDynamicFirestoreMeta(
      reqUrl.pathname,
      origin
    );
    if (dynamicMeta) {
      const imageType = /\.png(\?|$)/i.test(dynamicMeta.imageUrl)
        ? 'image/png'
        : /\.webp(\?|$)/i.test(dynamicMeta.imageUrl)
        ? 'image/webp'
        : 'image/jpeg';

      html = html
        .replace(
          /<title>[\s\S]*?<\/title>/i,
          `<title>${escapeText(dynamicMeta.title)}</title>`
        )
        .replace(/<meta\s+name="description"[^>]*>\s*/gi, '')
        .replace(/<link\s+rel="canonical"[^>]*>\s*/gi, '')
        .replace(/<meta\s+property="og:[^"]+"[^>]*>\s*/gi, '')
        .replace(/<meta\s+name="twitter:[^"]+"[^>]*>\s*/gi, '');

      const tags = [
        `    <meta name="description" content="${escapeAttr(dynamicMeta.description)}" />`,
        `    <link rel="canonical" href="${escapeAttr(dynamicMeta.canonicalUrl)}" />`,
        `    <meta property="og:locale" content="bn_BD" />`,
        `    <meta property="og:site_name" content="ফ্রেম অব চাঁদপুর • Frame Of Chandpur" />`,
        `    <meta property="og:type" content="article" />`,
        `    <meta property="og:url" content="${escapeAttr(dynamicMeta.canonicalUrl)}" />`,
        `    <meta property="og:title" content="${escapeAttr(dynamicMeta.title)}" />`,
        `    <meta property="og:description" content="${escapeAttr(dynamicMeta.description)}" />`,
        `    <meta property="og:image" content="${escapeAttr(dynamicMeta.imageUrl)}" />`,
        `    <meta property="og:image:secure_url" content="${escapeAttr(dynamicMeta.imageUrl)}" />`,
        `    <meta property="og:image:type" content="${imageType}" />`,
        `    <meta property="og:image:width" content="1200" />`,
        `    <meta property="og:image:height" content="630" />`,
        `    <meta property="og:image:alt" content="${escapeAttr(dynamicMeta.title)}" />`,
        `    <meta name="twitter:card" content="summary_large_image" />`,
        `    <meta name="twitter:title" content="${escapeAttr(dynamicMeta.title)}" />`,
        `    <meta name="twitter:description" content="${escapeAttr(dynamicMeta.description)}" />`,
        `    <meta name="twitter:image" content="${escapeAttr(dynamicMeta.imageUrl)}" />`,
      ].join('\n');

      html = html.replace('</head>', `${tags}\n  </head>`);
    }
  }

  const headers = new Headers(response.headers);
  headers.delete('content-length');
  return new Response(html, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
