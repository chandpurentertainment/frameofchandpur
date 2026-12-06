import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  limit,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, isAuthorizedAdminEmail, OperationType } from '../firebase';
import {
  clearCollectionPendingUpserts,
  clearPendingDelete,
  clearPendingUpsert,
  clearSettingsDirty,
  clearSyncInFlight,
  getPendingQueue,
  getPendingSyncCount,
  markSettingsDirty,
  markSyncInFlight,
  prunePendingCollection,
  queuePendingDelete,
  queuePendingUpsert,
} from './pendingSyncQueue';
import type {
  BlogPost,
  BusinessPackage,
  BusinessPromotionApplication,
  FoodItem,
  LocalEvent,
  PageId,
  PhotoItem,
  Place,
  QuizConfig,
  QuizLotteryState,
  QuizQuestion,
  QuizSubmission,
  SiteVisit,
  StoreOrder,
  StoreOrderStatus,
  StoreProduct,
  VisitorStats,
} from '../types';
import { normalizeEmail, normalizeMobile } from '../data/quizData';

export const COLLECTIONS = {
  places: 'places',
  foods: 'foods',
  events: 'events',
  blogs: 'blogs',
  photos: 'photos',
  storeProducts: 'store_products',
  storeOrders: 'store_orders',
  businessPackages: 'business_packages',
  businessApplications: 'business_applications',
  quizQuestions: 'quiz_questions',
  quizSubmissions: 'quiz_submissions',
  quizResultCards: 'quiz_result_cards',
  quizParticipantHashes: 'quiz_participant_hashes',
  siteSettings: 'site_settings',
  visitorStats: 'visitor_stats',
  siteVisits: 'site_visits',
  admins: 'admins',
} as const;

export const PAGE_LABELS_BN: Record<PageId, string> = {
  home: 'হোম পেজ',
  places: 'দর্শনীয় স্থানসমূহ',
  'amar-chandpur': 'আমার চাঁদপুর',
  'my-map': 'আমার ম্যাপ',
  stories: 'লোকাল গল্প',
  blog: 'ব্লগ',
  events: "ইভেন্ট'স ও উৎসব",
  emergency: 'জরুরী সেবা',
  food: 'চাঁদপুরের খাবার',
  photography: 'ফটোগ্রাফি গ্যালারি',
  business: 'বিজনেস প্রোমোশন',
  about: 'আমাদের সম্পর্কে',
  'frame-store': 'Frame Store',
  quiz: 'চাঁদপুর কুইজ',
  admin: 'অ্যাডমিন প্যানেল',
  'admin-places': 'অ্যাডমিন প্যানেল',
};

const MAX_FIRESTORE_DOC_BYTES = 880_000;

export function sanitizeDocId(raw: string | number): string {
  const normalized = String(raw)
    .trim()
    .replace(/[^a-zA-Z0-9_\-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return (normalized || `item-${Date.now()}`).slice(0, 128);
}

export function stripUndefined<T>(input: T): T {
  if (input === null || input === undefined) {
    return input;
  }
  if (Array.isArray(input)) {
    return input
      .filter((item) => item !== undefined)
      .map((item) => stripUndefined(item)) as unknown as T;
  }
  if (typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
      if (val !== undefined) {
        out[key] = stripUndefined(val);
      }
    }
    return out as T;
  }
  return input;
}

function estimateJsonBytes(data: unknown): number {
  try {
    return new TextEncoder().encode(JSON.stringify(data)).length;
  } catch {
    return 0;
  }
}

const ALLOWED_COLLECTION_KEYS: Record<string, ReadonlySet<string>> = {
  [COLLECTIONS.places]: new Set([
    'id', 'titleBn', 'titleEn', 'tagline', 'category', 'upazila', 'upazilaNameBn',
    'locationDescription', 'coordinates', 'coverImage', 'galleryImages', 'videoUrl',
    'description', 'historicalContext', 'bestTimeToVisit', 'entryFee', 'howToGo',
    'tips', 'featured', 'published', 'updatedAt',
  ]),
  [COLLECTIONS.foods]: new Set([
    'id', 'titleBn', 'titleEn', 'origin', 'category', 'upazila', 'upazilaNameBn',
    'description', 'priceRange', 'famousSpots', 'image', 'isRealPhotoUploaded',
    'photoCredit', 'authenticityTip', 'videoUrl',
  ]),
  [COLLECTIONS.events]: new Set([
    'id', 'titleBn', 'titleEn', 'dateStr', 'timeStr', 'venueBn', 'category',
    'description', 'organizer', 'entry', 'coverImage', 'galleryImages',
    'videoUrl', 'contact', 'createdAt', 'isRealPhotoUploaded', 'highlight', 'status',
  ]),
  [COLLECTIONS.blogs]: new Set([
    'id', 'titleBn', 'titleEn', 'excerpt', 'content', 'author', 'authorRole',
    'publishedDate', 'readTime', 'category', 'coverImage', 'galleryImages',
    'videoUrl', 'isRealPhotoUploaded', 'photoCredit', 'quote', 'tags',
    'featured', 'createdAt',
  ]),
  [COLLECTIONS.photos]: new Set([
    'id', 'titleBn', 'titleEn', 'photographer', 'category', 'location',
    'gear', 'date', 'imageUrl', 'isRealPhotoUploaded', 'likes', 'featured',
  ]),
  [COLLECTIONS.storeProducts]: new Set([
    'id', 'titleBn', 'titleEn', 'category', 'categoryNameBn', 'regularPrice',
    'discountPrice', 'unit', 'minQuantity', 'quantityStep', 'tagline',
    'description', 'richDetails', 'features', 'mainImage', 'galleryImages',
    'videoUrl', 'videoTitle', 'packagingOptions', 'deliveryZones',
    'customDeliveryCharges', 'badge', 'inStock',
  ]),
  [COLLECTIONS.businessPackages]: new Set([
    'id', 'nameBn', 'nameEn', 'tagline', 'features', 'recommendedFor', 'priceNote', 'popular',
  ]),
  [COLLECTIONS.quizQuestions]: new Set([
    'id', 'question', 'options', 'correctIndex',
  ]),
  [COLLECTIONS.siteSettings]: new Set([
    'id', 'quizMenuEnabled', 'quizConfig', 'quizLottery', 'deletedPlaceIds', 'deletedFoodIds',
    'deletedEventIds', 'deletedBlogIds', 'deletedPhotoIds', 'updatedAt',
  ]),
  [COLLECTIONS.storeOrders]: new Set([
    'id', 'orderReference', 'productId', 'productTitleBn', 'productCategoryNameBn',
    'unit', 'unitPrice', 'quantity', 'itemsTotal', 'packagingName', 'packagingCost',
    'deliveryOptionKey', 'deliveryOptionLabel', 'deliveryChargeText', 'deliveryCost',
    'savings', 'grandTotal', 'customerName', 'customerPhone', 'customerAddress',
    'customerNote', 'status', 'createdAt',
  ]),
  [COLLECTIONS.businessApplications]: new Set([
    'id', 'referenceNo', 'packageId', 'packageNameBn', 'businessName', 'businessType',
    'businessTypeLabelBn', 'ownerName', 'phone', 'location', 'message', 'status',
    'adminNote', 'submittedAt',
  ]),
  [COLLECTIONS.siteVisits]: new Set([
    'id', 'sessionId', 'page', 'pageLabelBn', 'dateStr', 'deviceType', 'referrerHost', 'createdAt',
  ]),
};

function sanitizeCollectionPayload<T extends Record<string, unknown>>(
  collectionName: string,
  payload: T
): T {
  const allowed = ALLOWED_COLLECTION_KEYS[collectionName];
  const base: Record<string, unknown> = {};
  if (allowed) {
    for (const key of Object.keys(payload)) {
      if (allowed.has(key)) {
        base[key] = payload[key];
      }
    }
  } else {
    Object.assign(base, payload);
  }

  const clipOpt = (field: string, maxLen: number) => {
    if (typeof base[field] === 'string') {
      base[field] = (base[field] as string).slice(0, maxLen);
    }
  };

  if (collectionName === COLLECTIONS.places) {
    base.featured = Boolean(base.featured);
    base.published = base.published !== undefined ? Boolean(base.published) : true;
    base.category = typeof base.category === 'string' && base.category ? base.category.slice(0, 64) : 'tourist-attraction';
    base.upazila = typeof base.upazila === 'string' && base.upazila ? base.upazila.slice(0, 64) : 'sadar';
    base.titleBn = typeof base.titleBn === 'string' && base.titleBn.trim() ? base.titleBn.trim().slice(0, 200) : 'চাঁদপুরের স্থান';
    clipOpt('titleEn', 200);
    clipOpt('tagline', 400);
    clipOpt('upazilaNameBn', 120);
    clipOpt('locationDescription', 500);
    clipOpt('description', 15000);
    clipOpt('historicalContext', 8000);
    clipOpt('bestTimeToVisit', 300);
    clipOpt('entryFee', 200);
    clipOpt('howToGo', 3000);
    clipOpt('videoUrl', 1000);
    clipOpt('updatedAt', 64);
    if (Array.isArray(base.galleryImages)) base.galleryImages = base.galleryImages.slice(0, 25);
    if (Array.isArray(base.tips)) base.tips = base.tips.slice(0, 30);
  } else if (collectionName === COLLECTIONS.foods) {
    const validFoodCats = new Set(['ilish', 'sweet', 'snack', 'traditional']);
    base.titleBn = typeof base.titleBn === 'string' && base.titleBn.trim() ? base.titleBn.trim().slice(0, 200) : 'চাঁদপুরের খাবার';
    clipOpt('titleEn', 200);
    clipOpt('origin', 200);
    base.category = validFoodCats.has(String(base.category)) ? base.category : 'traditional';
    clipOpt('upazila', 64);
    clipOpt('upazilaNameBn', 120);
    base.description = typeof base.description === 'string' ? base.description.slice(0, 8000) : '';
    clipOpt('priceRange', 200);
    clipOpt('photoCredit', 200);
    clipOpt('authenticityTip', 2000);
    clipOpt('videoUrl', 1000);
    base.isRealPhotoUploaded = Boolean(base.isRealPhotoUploaded);
    if (Array.isArray(base.famousSpots)) base.famousSpots = base.famousSpots.slice(0, 25);
  } else if (collectionName === COLLECTIONS.events) {
    const validEventCats = new Set(['festival', 'cultural', 'fair', 'photography', 'sports']);
    const validEventStatuses = new Set(['upcoming', 'ongoing', 'annual', 'past']);
    base.titleBn = typeof base.titleBn === 'string' && base.titleBn.trim() ? base.titleBn.trim().slice(0, 250) : 'চাঁদপুর ইভেন্ট';
    clipOpt('titleEn', 250);
    clipOpt('dateStr', 120);
    clipOpt('timeStr', 120);
    clipOpt('venueBn', 300);
    base.category = validEventCats.has(String(base.category)) ? base.category : 'festival';
    base.status = validEventStatuses.has(String(base.status)) ? base.status : 'upcoming';
    base.description = typeof base.description === 'string' && base.description.trim() ? base.description.slice(0, 8000) : String(base.titleBn);
    clipOpt('organizer', 200);
    clipOpt('entry', 200);
    clipOpt('videoUrl', 1000);
    clipOpt('contact', 100);
    clipOpt('createdAt', 64);
    base.isRealPhotoUploaded = Boolean(base.isRealPhotoUploaded);
    if (Array.isArray(base.galleryImages)) base.galleryImages = base.galleryImages.slice(0, 12);
  } else if (collectionName === COLLECTIONS.blogs) {
    const validBlogCats = new Set(['travel', 'river-life', 'food-culture', 'history', 'photography', 'opinion']);
    base.titleBn = typeof base.titleBn === 'string' && base.titleBn.trim() ? base.titleBn.trim().slice(0, 250) : 'চাঁদপুর ব্লগ';
    clipOpt('titleEn', 250);
    base.category = validBlogCats.has(String(base.category)) ? base.category : 'travel';
    base.author = typeof base.author === 'string' && base.author.trim() ? base.author.trim().slice(0, 150) : 'ফ্রেম অব চাঁদপুর';
    clipOpt('authorRole', 150);
    clipOpt('publishedDate', 80);
    clipOpt('readTime', 40);
    base.excerpt = typeof base.excerpt === 'string' ? base.excerpt.slice(0, 1500) : '';
    if (!Array.isArray(base.content) || base.content.length === 0) {
      base.content = [base.excerpt || String(base.titleBn)];
    } else {
      base.content = base.content.slice(0, 100).map((c) => String(c || '').slice(0, 8000));
    }
    clipOpt('videoUrl', 1000);
    clipOpt('photoCredit', 200);
    clipOpt('quote', 1000);
    clipOpt('createdAt', 64);
    base.isRealPhotoUploaded = Boolean(base.isRealPhotoUploaded);
    if (Array.isArray(base.galleryImages)) base.galleryImages = base.galleryImages.slice(0, 15);
    if (Array.isArray(base.tags)) base.tags = base.tags.slice(0, 15);
  } else if (collectionName === COLLECTIONS.photos) {
    const validPhotoCats = new Set(['river', 'sunset', 'culture', 'people', 'streets']);
    base.titleBn = typeof base.titleBn === 'string' && base.titleBn.trim() ? base.titleBn.trim().slice(0, 200) : 'চাঁদপুর আলোকচিত্র';
    clipOpt('titleEn', 200);
    base.photographer = typeof base.photographer === 'string' && base.photographer.trim() ? base.photographer.trim().slice(0, 150) : 'ফ্রেম অব চাঁদপুর';
    base.category = validPhotoCats.has(String(base.category)) ? base.category : 'river';
    clipOpt('location', 200);
    clipOpt('gear', 200);
    clipOpt('date', 80);
    base.isRealPhotoUploaded = Boolean(base.isRealPhotoUploaded);
    base.likes = Math.max(0, Math.round(Number(base.likes) || 0));
  } else if (collectionName === COLLECTIONS.storeProducts) {
    const validStoreCats = new Set(['ilish', 'awal-sweets', 'matlab-kheer', 'tshirt', 'winter', 'gadgets']);
    base.titleBn = typeof base.titleBn === 'string' && base.titleBn.trim() ? base.titleBn.trim().slice(0, 200) : 'ফ্রেম স্টোর পণ্য';
    clipOpt('titleEn', 200);
    base.category = validStoreCats.has(String(base.category)) ? base.category : 'ilish';
    base.categoryNameBn = typeof base.categoryNameBn === 'string' ? base.categoryNameBn.slice(0, 150) : 'চাঁদপুরের পণ্য';
    const regNum = Number(base.regularPrice);
    base.regularPrice = Number.isFinite(regNum) && regNum >= 0 ? regNum : 0;
    if (base.discountPrice !== undefined && base.discountPrice !== null) {
      const discNum = Number(base.discountPrice);
      if (Number.isFinite(discNum) && discNum >= 0) {
        base.discountPrice = discNum;
      } else {
        delete base.discountPrice;
      }
    }
    base.unit = typeof base.unit === 'string' ? base.unit.slice(0, 60) : 'পিস';
    clipOpt('tagline', 400);
    base.description = typeof base.description === 'string' ? base.description.slice(0, 8000) : '';
    clipOpt('richDetails', 8000);
    clipOpt('videoUrl', 1000);
    clipOpt('videoTitle', 200);
    clipOpt('badge', 80);
    base.inStock = base.inStock !== undefined ? Boolean(base.inStock) : true;
    if (Array.isArray(base.features)) base.features = base.features.slice(0, 30);
    if (Array.isArray(base.galleryImages)) base.galleryImages = base.galleryImages.slice(0, 15);
    if (Array.isArray(base.packagingOptions)) base.packagingOptions = base.packagingOptions.slice(0, 10);
  } else if (collectionName === COLLECTIONS.quizQuestions) {
    base.id = Math.max(1, Math.round(Number(base.id) || 1));
    base.question = typeof base.question === 'string' && base.question.trim() ? base.question.trim().slice(0, 600) : 'প্রশ্ন';
    const rawOpts = Array.isArray(base.options) ? base.options : ['', '', '', ''];
    base.options = [0, 1, 2, 3].map((i) => String(rawOpts[i] ?? '').slice(0, 300));
    base.correctIndex = Math.min(3, Math.max(0, Math.round(Number(base.correctIndex) || 0)));
  } else if (collectionName === COLLECTIONS.businessPackages) {
    base.nameBn = typeof base.nameBn === 'string' && base.nameBn.trim() ? base.nameBn.trim().slice(0, 200) : 'বিজনেস প্যাকেজ';
    clipOpt('nameEn', 200);
    base.tagline = typeof base.tagline === 'string' ? base.tagline.slice(0, 400) : '';
    base.features = Array.isArray(base.features) ? base.features.slice(0, 20).map((f) => String(f || '')) : [];
    base.recommendedFor = typeof base.recommendedFor === 'string' ? base.recommendedFor.slice(0, 250) : '';
    base.priceNote = typeof base.priceNote === 'string' ? base.priceNote.slice(0, 200) : '';
  } else if (collectionName === COLLECTIONS.siteVisits) {
    const validDevices = new Set(['mobile', 'tablet', 'desktop']);
    base.id = sanitizeDocId(typeof base.id === 'string' ? base.id : `visit-${Date.now()}`);
    base.sessionId = sanitizeDocId(typeof base.sessionId === 'string' ? base.sessionId : `vis-${Date.now()}`);
    base.page = typeof base.page === 'string' && base.page.trim() ? base.page.trim().slice(0, 64) : 'home';
    base.pageLabelBn =
      typeof base.pageLabelBn === 'string' && base.pageLabelBn.trim()
        ? base.pageLabelBn.trim().slice(0, 150)
        : String(base.page);
    base.dateStr =
      typeof base.dateStr === 'string' && base.dateStr.trim()
        ? base.dateStr.trim().slice(0, 20)
        : new Date().toISOString().slice(0, 10);
    base.deviceType = validDevices.has(String(base.deviceType)) ? base.deviceType : 'desktop';
    base.referrerHost =
      typeof base.referrerHost === 'string' && base.referrerHost.trim()
        ? base.referrerHost.trim().slice(0, 200)
        : 'direct';
    base.createdAt =
      typeof base.createdAt === 'string' && base.createdAt.trim()
        ? base.createdAt.trim().slice(0, 64)
        : new Date().toISOString();
  }

  return base as T;
}

function fitDocumentPayload<T extends Record<string, unknown>>(payload: T): T {
  const clean = stripUndefined(payload);
  if (estimateJsonBytes(clean) <= MAX_FIRESTORE_DOC_BYTES) {
    return clean;
  }

  // Progressively trim excess gallery arrays if a single document approaches Firestore 1MiB cap
  const cloned: Record<string, unknown> = { ...clean };
  if (Array.isArray(cloned.galleryImages) && cloned.galleryImages.length > 1) {
    const trimmedGallery = [...cloned.galleryImages];
    while (trimmedGallery.length > 1 && estimateJsonBytes({ ...cloned, galleryImages: trimmedGallery }) > MAX_FIRESTORE_DOC_BYTES) {
      trimmedGallery.pop();
    }
    cloned.galleryImages = trimmedGallery;
  }
  if (Array.isArray(cloned.questionsSnapshot) && estimateJsonBytes(cloned) > MAX_FIRESTORE_DOC_BYTES) {
    delete cloned.questionsSnapshot;
  }
  return cloned as T;
}

function removeServerMeta<T extends Record<string, unknown>>(docData: T): T {
  const copy = { ...docData };
  delete copy._serverCreatedAt;
  delete copy._serverUpdatedAt;
  return copy as T;
}

export async function sha256Hex(value: string): Promise<string> {
  const normalized = value.trim().toLowerCase();
  try {
    const encoded = new TextEncoder().encode(`foc_hash_${normalized}`);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    let hash = 0;
    for (let i = 0; i < normalized.length; i++) {
      hash = (hash << 5) - hash + normalized.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash).toString(16);
  }
}

const READ_QUOTA_PAUSED_UNTIL_KEY = 'foc_firestore_read_quota_paused_until_v2';
const READ_QUOTA_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes cooldown instead of 24h UTC lock
let readQuotaWarnedThisSession = false;

export function isReadQuotaPaused(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = localStorage.getItem(READ_QUOTA_PAUSED_UNTIL_KEY);
    if (!raw) return false;
    const until = Number(raw);
    if (Number.isFinite(until) && Date.now() < until) {
      return true;
    }
    localStorage.removeItem(READ_QUOTA_PAUSED_UNTIL_KEY);
    return false;
  } catch {
    return readQuotaWarnedThisSession;
  }
}

export function markReadQuotaPaused(): void {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(READ_QUOTA_PAUSED_UNTIL_KEY, String(Date.now() + READ_QUOTA_COOLDOWN_MS));
    } catch {
      // ignore storage errors
    }
  }
  if (!readQuotaWarnedThisSession) {
    readQuotaWarnedThisSession = true;
    console.warn(
      '[Firestore] Free daily read quota reached; running cleanly from bundled static media & IndexedDB cache (rechecking automatically after cooldown).'
    );
  }
}

export function clearReadQuotaPaused(): void {
  readQuotaWarnedThisSession = false;
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(READ_QUOTA_PAUSED_UNTIL_KEY);
    } catch {
      // ignore
    }
  }
}

function isQuotaError(error: unknown): boolean {
  const code = String((error as { code?: string })?.code || '').toLowerCase();
  if (code.includes('resource-exhausted')) return true;
  return extractReadableError(error).isQuota;
}

export function subscribeToCollection<T extends Record<string, unknown>>(
  collectionName: string,
  onData: (items: T[]) => void,
  orderByField?: string,
  maxItems = 250
): Unsubscribe {
  if (isReadQuotaPaused()) {
    return () => {};
  }

  const colRef = collection(db, collectionName);
  const q = orderByField
    ? query(colRef, orderBy(orderByField, 'desc'), limit(maxItems))
    : query(colRef, limit(maxItems));

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => removeServerMeta(d.data() as T));
      onData(list);
    },
    (error) => {
      if (isQuotaError(error)) {
        markReadQuotaPaused();
        return;
      }
      try {
        handleFirestoreError(error, OperationType.LIST, collectionName);
      } catch {
        // Logged via handleFirestoreError; listeners recover gracefully
      }
    }
  );
}

export function subscribeToDoc<T extends Record<string, unknown>>(
  collectionName: string,
  docId: string,
  onData: (item: T | null) => void
): Unsubscribe {
  if (isReadQuotaPaused()) {
    return () => {};
  }

  const docRef = doc(db, collectionName, docId);
  return onSnapshot(
    docRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      onData(removeServerMeta(snapshot.data() as T));
    },
    (error) => {
      if (isQuotaError(error)) {
        markReadQuotaPaused();
        return;
      }
      try {
        handleFirestoreError(error, OperationType.GET, `${collectionName}/${docId}`);
      } catch {
        // Logged via handleFirestoreError
      }
    }
  );
}

export function isCloudAdminWriteAllowed(): boolean {
  const user = auth.currentUser;
  return Boolean(user && isAuthorizedAdminEmail(user.email, user.emailVerified));
}

function isNotFoundFirestoreError(error: unknown): boolean {
  const code = (error as { code?: string })?.code || '';
  const msg = error instanceof Error ? error.message : String(error);
  return (
    code === 'not-found' ||
    msg.includes('No document to update') ||
    msg.includes('NOT_FOUND')
  );
}

export async function upsertCloudDoc<T extends Record<string, unknown>>(
  collectionName: string,
  rawId: string | number,
  data: T
): Promise<void> {
  const docId = sanitizeDocId(rawId);
  queuePendingUpsert(collectionName, docId);

  if (!isCloudAdminWriteAllowed()) {
    return;
  }
  const path = `${collectionName}/${docId}`;
  const ref = doc(db, collectionName, docId);
  const normalizedData = sanitizeCollectionPayload(collectionName, data);
  const cleanData = fitDocumentPayload(normalizedData);

  markSyncInFlight(collectionName, docId);
  try {
    let existingSnap: Awaited<ReturnType<typeof getDoc>> | null = null;
    let readFailedDueToQuota = isReadQuotaPaused();

    if (!readFailedDueToQuota) {
      try {
        existingSnap = await getDoc(ref);
      } catch (readErr) {
        if (isQuotaError(readErr)) {
          readFailedDueToQuota = true;
          markReadQuotaPaused();
        } else {
          throw readErr;
        }
      }
    }

    if (!readFailedDueToQuota && existingSnap) {
      const existingData = existingSnap.exists()
        ? (existingSnap.data() as Record<string, unknown> | undefined)
        : undefined;
      await setDoc(ref, {
        ...cleanData,
        _serverCreatedAt: existingData?._serverCreatedAt ?? serverTimestamp(),
        _serverUpdatedAt: serverTimestamp(),
      });
    } else {
      // Read quota exhausted fallback: try create first, then updateDoc if doc already existed
      try {
        await setDoc(ref, {
          ...cleanData,
          _serverCreatedAt: serverTimestamp(),
          _serverUpdatedAt: serverTimestamp(),
        });
      } catch (createErr) {
        if (isNotFoundFirestoreError(createErr) || extractReadableError(createErr).isPermission) {
          await updateDoc(ref, {
            ...cleanData,
            _serverUpdatedAt: serverTimestamp(),
          });
        } else {
          throw createErr;
        }
      }
    }
    clearPendingUpsert(collectionName, docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  } finally {
    clearSyncInFlight(collectionName, docId);
  }
}

export async function createPublicCloudDoc<T extends Record<string, unknown>>(
  collectionName: string,
  rawId: string,
  data: T,
  includeUpdatedAt = true
): Promise<void> {
  const docId = sanitizeDocId(rawId);
  const path = `${collectionName}/${docId}`;
  const ref = doc(db, collectionName, docId);
  const normalizedData = sanitizeCollectionPayload(collectionName, { ...data, id: docId });
  const cleanData = fitDocumentPayload(normalizedData);

  try {
    await setDoc(ref, {
      ...cleanData,
      _serverCreatedAt: serverTimestamp(),
      ...(includeUpdatedAt ? { _serverUpdatedAt: serverTimestamp() } : {}),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudDocFields(
  collectionName: string,
  rawId: string,
  fields: Record<string, unknown>
): Promise<void> {
  const docId = sanitizeDocId(rawId);
  queuePendingUpsert(collectionName, docId);

  if (!isCloudAdminWriteAllowed()) {
    return;
  }
  const path = `${collectionName}/${docId}`;
  const ref = doc(db, collectionName, docId);
  markSyncInFlight(collectionName, docId);
  try {
    await updateDoc(ref, {
      ...stripUndefined(fields),
      _serverUpdatedAt: serverTimestamp(),
    });
    clearPendingUpsert(collectionName, docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  } finally {
    clearSyncInFlight(collectionName, docId);
  }
}

export async function deleteCloudDoc(collectionName: string, rawId: string | number): Promise<void> {
  const docId = sanitizeDocId(rawId);
  queuePendingDelete(collectionName, docId);

  if (!isCloudAdminWriteAllowed()) {
    return;
  }
  const path = `${collectionName}/${docId}`;
  const ref = doc(db, collectionName, docId);
  markSyncInFlight(collectionName, docId);
  try {
    await deleteDoc(ref);
    clearPendingDelete(collectionName, docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  } finally {
    clearSyncInFlight(collectionName, docId);
  }
}

// ==================== SPECIFIC DOMAIN HELPERS ====================

export async function ensureAdminUserRecord(): Promise<void> {
  const user = auth.currentUser;
  if (!user || !isAuthorizedAdminEmail(user.email, user.emailVerified)) {
    return;
  }
  const uid = sanitizeDocId(user.uid);
  const ref = doc(db, COLLECTIONS.admins, uid);
  const payload = {
    uid,
    email: user.email || '',
    role: 'admin',
    updatedAt: new Date().toISOString(),
  };
  try {
    let existingSnap: Awaited<ReturnType<typeof getDoc>> | null = null;
    let readFailedDueToQuota = isReadQuotaPaused();
    if (!readFailedDueToQuota) {
      try {
        existingSnap = await getDoc(ref);
      } catch (readErr) {
        if (isQuotaError(readErr)) {
          readFailedDueToQuota = true;
          markReadQuotaPaused();
        }
      }
    }

    if (!readFailedDueToQuota && existingSnap) {
      const existingData = existingSnap.exists()
        ? (existingSnap.data() as Record<string, unknown> | undefined)
        : undefined;
      await setDoc(ref, {
        ...payload,
        _serverCreatedAt: existingData?._serverCreatedAt ?? serverTimestamp(),
        _serverUpdatedAt: serverTimestamp(),
      });
    } else {
      try {
        await setDoc(ref, {
          ...payload,
          _serverCreatedAt: serverTimestamp(),
          _serverUpdatedAt: serverTimestamp(),
        });
      } catch {
        await updateDoc(ref, {
          ...payload,
          _serverUpdatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.admins}/${user.uid}`);
    } catch {
      // ignore non-fatal bootstrap logging
    }
  }
}

export async function saveDeletedIdsSetting(deleted: {
  deletedPlaceIds: string[];
  deletedFoodIds: string[];
  deletedEventIds: string[];
  deletedBlogIds: string[];
  deletedPhotoIds?: string[];
}): Promise<void> {
  markSettingsDirty();
  await upsertCloudDoc(COLLECTIONS.siteSettings, 'deleted_ids', {
    id: 'deleted_ids',
    deletedPlaceIds: deleted.deletedPlaceIds.slice(0, 500),
    deletedFoodIds: deleted.deletedFoodIds.slice(0, 500),
    deletedEventIds: deleted.deletedEventIds.slice(0, 500),
    deletedBlogIds: deleted.deletedBlogIds.slice(0, 500),
    deletedPhotoIds: (deleted.deletedPhotoIds || []).slice(0, 500),
    updatedAt: new Date().toISOString(),
  });
  if (isCloudAdminWriteAllowed() && !(getPendingQueue().upserts[COLLECTIONS.siteSettings]?.length)) {
    clearSettingsDirty();
  }
}

export async function saveQuizMenuSetting(enabled: boolean): Promise<void> {
  markSettingsDirty();
  await upsertCloudDoc(COLLECTIONS.siteSettings, 'quiz_menu', {
    id: 'quiz_menu',
    quizMenuEnabled: Boolean(enabled),
    updatedAt: new Date().toISOString(),
  });
  if (isCloudAdminWriteAllowed() && !(getPendingQueue().upserts[COLLECTIONS.siteSettings]?.length)) {
    clearSettingsDirty();
  }
}

export async function saveQuizConfigSetting(config: QuizConfig): Promise<void> {
  markSettingsDirty();
  await upsertCloudDoc(COLLECTIONS.siteSettings, 'quiz_config', {
    id: 'quiz_config',
    quizConfig: {
      title: config.title,
      subtitle: config.subtitle,
      durationMinutes: Number(config.durationMinutes) || 10,
    },
    updatedAt: new Date().toISOString(),
  });
  if (isCloudAdminWriteAllowed() && !(getPendingQueue().upserts[COLLECTIONS.siteSettings]?.length)) {
    clearSettingsDirty();
  }
}

function sanitizeLotteryWinnersZeroPii(winners: QuizLotteryState['latestDraw'] extends infer D
  ? D extends { winners: infer W }
    ? W
    : never
  : never) {
  return (Array.isArray(winners) ? winners : []).slice(0, 10).map((w) => ({
    submissionId: sanitizeDocId(w.submissionId),
    fullName: String(w.fullName || '').slice(0, 150),
    profession: String(w.profession || '').slice(0, 100),
    score: Math.max(0, Math.round(Number(w.score) || 0)),
    totalQuestions: Math.max(1, Math.round(Number(w.totalQuestions) || 1)),
    timeTakenSeconds: Math.max(0, Math.round(Number(w.timeTakenSeconds) || 0)),
    rank: Math.max(1, Math.round(Number(w.rank) || 1)),
  }));
}

export async function saveQuizLotterySetting(lotteryState: QuizLotteryState): Promise<void> {
  markSettingsDirty();
  const cleanLatest = lotteryState.latestDraw
    ? {
        id: sanitizeDocId(lotteryState.latestDraw.id),
        drawnAt: String(lotteryState.latestDraw.drawnAt || '').slice(0, 64),
        drawNumberToday: Math.max(1, Math.round(Number(lotteryState.latestDraw.drawNumberToday) || 1)),
        eligiblePoolCount: Math.max(0, Math.round(Number(lotteryState.latestDraw.eligiblePoolCount) || 0)),
        poolScopeLabel: String(lotteryState.latestDraw.poolScopeLabel || '').slice(0, 120),
        winners: sanitizeLotteryWinnersZeroPii(lotteryState.latestDraw.winners),
      }
    : null;
  const cleanHistory = (Array.isArray(lotteryState.history) ? lotteryState.history : [])
    .slice(0, 20)
    .map((item) => ({
      id: sanitizeDocId(item.id),
      drawnAt: String(item.drawnAt || '').slice(0, 64),
      drawNumberToday: Math.max(1, Math.round(Number(item.drawNumberToday) || 1)),
      eligiblePoolCount: Math.max(0, Math.round(Number(item.eligiblePoolCount) || 0)),
      poolScopeLabel: String(item.poolScopeLabel || '').slice(0, 120),
      winners: sanitizeLotteryWinnersZeroPii(item.winners),
    }));

  await upsertCloudDoc(COLLECTIONS.siteSettings, 'quiz_lottery', {
    id: 'quiz_lottery',
    quizLottery: {
      todayDate: String(lotteryState.todayDate || '').slice(0, 20),
      todayDrawCount: Math.max(0, Math.min(5, Math.round(Number(lotteryState.todayDrawCount) || 0))),
      latestDraw: cleanLatest,
      history: cleanHistory,
      updatedAt: String(lotteryState.updatedAt || new Date().toISOString()).slice(0, 64),
    },
    updatedAt: new Date().toISOString(),
  });
  if (isCloudAdminWriteAllowed() && !(getPendingQueue().upserts[COLLECTIONS.siteSettings]?.length)) {
    clearSettingsDirty();
  }
}

export async function saveQuizQuestionsBatch(questions: QuizQuestion[]): Promise<void> {
  const normalized = questions.map((q, idx) => ({
    ...q,
    id: Math.max(1, Math.round(Number(q.id) || idx + 1)),
    options: Array.isArray(q.options) ? q.options.slice(0, 4).map((o) => String(o || '')) : ['', '', '', ''],
    correctIndex: Math.min(3, Math.max(0, Math.round(Number(q.correctIndex) || 0))),
  }));
  for (const q of normalized) {
    queuePendingUpsert(COLLECTIONS.quizQuestions, sanitizeDocId(q.id));
  }
  if (!isCloudAdminWriteAllowed()) {
    return;
  }
  try {
    const existingSnap = await getDocs(collection(db, COLLECTIONS.quizQuestions));
    const newIds = new Set(normalized.map((q) => sanitizeDocId(q.id)));
    for (const existingDoc of existingSnap.docs) {
      if (!newIds.has(existingDoc.id)) {
        await deleteDoc(existingDoc.ref);
      }
    }
  } catch {
    // Do not block saving if list read fails due to quota
  }

  for (const q of normalized) {
    await upsertCloudDoc(COLLECTIONS.quizQuestions, sanitizeDocId(q.id), {
      id: q.id,
      question: q.question,
      options: q.options.length === 4 ? q.options : [...q.options, '', '', '', ''].slice(0, 4),
      correctIndex: q.correctIndex,
    });
  }
  prunePendingCollection(
    COLLECTIONS.quizQuestions,
    normalized.map((q) => q.id)
  );
}

export async function saveBusinessPackagesBatch(packages: BusinessPackage[]): Promise<void> {
  for (const pkg of packages) {
    queuePendingUpsert(COLLECTIONS.businessPackages, pkg.id);
  }
  if (!isCloudAdminWriteAllowed()) {
    return;
  }
  try {
    const existingSnap = await getDocs(collection(db, COLLECTIONS.businessPackages));
    const newIds = new Set(packages.map((p) => sanitizeDocId(p.id)));
    for (const existingDoc of existingSnap.docs) {
      if (!newIds.has(existingDoc.id)) {
        await deleteDoc(existingDoc.ref);
      }
    }
  } catch {
    // Do not block saving if list read fails due to quota
  }

  for (const pkg of packages) {
    await upsertCloudDoc(COLLECTIONS.businessPackages, pkg.id, {
      ...pkg,
      id: sanitizeDocId(pkg.id),
    });
  }
  prunePendingCollection(
    COLLECTIONS.businessPackages,
    packages.map((p) => p.id)
  );
}

export async function updateStoreOrderStatusCloud(orderId: string, status: StoreOrderStatus): Promise<void> {
  await updateCloudDocFields(COLLECTIONS.storeOrders, orderId, { status });
}

export async function updateBusinessApplicationCloud(app: BusinessPromotionApplication): Promise<void> {
  await updateCloudDocFields(COLLECTIONS.businessApplications, app.id, {
    status: app.status,
    adminNote: app.adminNote || '',
  });
}

export async function updateQuizSubmissionLotteryExclusionCloud(
  submissionId: string,
  lotteryExcluded: boolean
): Promise<void> {
  await updateCloudDocFields(COLLECTIONS.quizSubmissions, submissionId, {
    lotteryExcluded: Boolean(lotteryExcluded),
  });
}

/**
 * Privacy-preserving pre-start duplicate check against quiz_participant_hashes.
 */
export async function checkQuizDuplicateCloud(
  mobile: string,
  email?: string
): Promise<{ duplicateType: 'mobile' | 'email' | null; message?: string }> {
  if (isReadQuotaPaused()) {
    return { duplicateType: null };
  }

  const normalizedMobile = normalizeMobile(mobile);
  if (normalizedMobile) {
    const mobileHashId = sanitizeDocId(`mob_${await sha256Hex(normalizedMobile)}`);
    try {
      const mobileSnap = await getDoc(doc(db, COLLECTIONS.quizParticipantHashes, mobileHashId));
      if (mobileSnap.exists()) {
        return {
          duplicateType: 'mobile',
          message:
            'এই মোবাইল নম্বর দিয়ে ইতিপূর্বেই কুইজে অংশগ্রহণ করা হয়েছে। এক ব্যক্তি একবারই অংশগ্রহণ করতে পারবেন।',
        };
      }
    } catch (err) {
      if (isQuotaError(err)) {
        markReadQuotaPaused();
        return { duplicateType: null };
      }
    }
  }

  const cleanEmail = email ? normalizeEmail(email) : '';
  if (cleanEmail) {
    const emailHashId = sanitizeDocId(`eml_${await sha256Hex(cleanEmail)}`);
    try {
      const emailSnap = await getDoc(doc(db, COLLECTIONS.quizParticipantHashes, emailHashId));
      if (emailSnap.exists()) {
        return {
          duplicateType: 'email',
          message: 'এই ই-মেইল ঠিকানা দিয়ে ইতিপূর্বেই কুইজে অংশগ্রহণ করা হয়েছে।',
        };
      }
    } catch (err) {
      if (isQuotaError(err)) {
        markReadQuotaPaused();
      }
    }
  }

  return { duplicateType: null };
}

/**
 * Deletes SHA-256 participant lock hashes when Admin removes a quiz submission.
 */
export async function deleteQuizParticipantHashesCloud(mobile: string, email?: string): Promise<void> {
  if (!isCloudAdminWriteAllowed()) return;
  const normalizedMobile = normalizeMobile(mobile);
  if (normalizedMobile) {
    try {
      const mobileHashId = sanitizeDocId(`mob_${await sha256Hex(normalizedMobile)}`);
      await deleteDoc(doc(db, COLLECTIONS.quizParticipantHashes, mobileHashId));
    } catch {
      // non-blocking hash cleanup
    }
  }
  const cleanEmail = email ? normalizeEmail(email) : '';
  if (cleanEmail) {
    try {
      const emailHashId = sanitizeDocId(`eml_${await sha256Hex(cleanEmail)}`);
      await deleteDoc(doc(db, COLLECTIONS.quizParticipantHashes, emailHashId));
    } catch {
      // non-blocking hash cleanup
    }
  }
}

/**
 * Checks whether a quiz mobile number or email already participated in Firestore
 * using privacy-preserving SHA-256 hash docs (no PII exposure to public clients),
 * and atomically commits the sanitized submission without crashing on quota/offline.
 */
export async function submitQuizWithDuplicateGuard(submission: QuizSubmission): Promise<{
  success: boolean;
  duplicate?: boolean;
  savedLocally?: boolean;
  message?: string;
}> {
  const normalizedMobile = normalizeMobile(submission.mobile) || submission.mobile.replace(/[\s\-()]+/g, '').trim();
  const mobileHashId = sanitizeDocId(`mob_${await sha256Hex(normalizedMobile)}`);
  const cleanEmail = submission.email ? normalizeEmail(submission.email) : '';
  const emailHashId = cleanEmail ? sanitizeDocId(`eml_${await sha256Hex(cleanEmail)}`) : null;

  const mobileHashRef = doc(db, COLLECTIONS.quizParticipantHashes, mobileHashId);

  // Pre-check only if read quota is not paused; if read fails due to quota/offline,
  // atomic writeBatch still enforces uniqueness via Firestore rules (allow update: if false).
  if (!isReadQuotaPaused()) {
    try {
      const existingMobile = await getDoc(mobileHashRef);
      if (existingMobile.exists()) {
        return {
          success: false,
          duplicate: true,
          message: 'এই মোবাইল নম্বর দিয়ে ইতিপূর্বেই কুইজে অংশগ্রহণ করা হয়েছে। এক ব্যক্তি একবারই অংশগ্রহণ করতে পারবেন।',
        };
      }
      if (emailHashId) {
        const existingEmail = await getDoc(doc(db, COLLECTIONS.quizParticipantHashes, emailHashId));
        if (existingEmail.exists()) {
          return {
            success: false,
            duplicate: true,
            message: 'এই ই-মেইল ঠিকানা দিয়ে ইতিপূর্বেই কুইজে অংশগ্রহণ করা হয়েছে।',
          };
        }
      }
    } catch (readErr) {
      if (isQuotaError(readErr)) {
        markReadQuotaPaused();
      }
      // Continue directly to atomic batch write
    }
  }

  const subId = sanitizeDocId(submission.id);
  const subRef = doc(db, COLLECTIONS.quizSubmissions, subId);

  // Sanitize answers map so keys/values are plain JSON-safe ints
  const cleanAnswers: Record<string, number> = {};
  if (submission.answers && typeof submission.answers === 'object') {
    for (const [k, v] of Object.entries(submission.answers)) {
      const numVal = Math.round(Number(v));
      if (Number.isFinite(numVal) && numVal >= 0 && numVal <= 3) {
        cleanAnswers[String(k)] = numVal;
      }
    }
  }

  // Clamp photoUrl below Firestore 500,000 char rule cap
  const rawPhoto = typeof submission.photoUrl === 'string' ? submission.photoUrl : '';
  const safePhotoUrl = rawPhoto && rawPhoto.length <= 450_000 ? rawPhoto : undefined;

  const cleanTotalQuestions = Math.max(1, Math.round(Number(submission.totalQuestions) || 1));
  const cleanScore = Math.max(0, Math.min(cleanTotalQuestions, Math.round(Number(submission.score) || 0)));
  const cleanTimeTaken = Math.max(0, Math.round(Number(submission.timeTakenSeconds) || 0));
  const cleanSubmittedAt = String(submission.submittedAt || new Date().toISOString()).slice(0, 64);

  const sanitizedRecord: Record<string, unknown> = {
    id: subId,
    fullName: (submission.fullName || '').trim().slice(0, 150) || 'অংশগ্রহণকারী',
    profession: (submission.profession || '').trim().slice(0, 100),
    mobile: (submission.mobile || '').trim().slice(0, 40),
    answers: cleanAnswers,
    score: cleanScore,
    totalQuestions: cleanTotalQuestions,
    timeTakenSeconds: cleanTimeTaken,
    submittedAt: cleanSubmittedAt,
    autoSubmitted: Boolean(submission.autoSubmitted),
    lotteryExcluded: false,
  };

  if (cleanEmail) {
    sanitizedRecord.email = cleanEmail.slice(0, 160);
  }
  if (safePhotoUrl) {
    sanitizedRecord.photoUrl = safePhotoUrl;
  }
  if (typeof submission.deviceId === 'string' && submission.deviceId.trim()) {
    sanitizedRecord.deviceId = submission.deviceId.trim().slice(0, 120);
  }
  if (typeof submission.deviceFingerprint === 'string' && submission.deviceFingerprint.trim()) {
    sanitizedRecord.deviceFingerprint = submission.deviceFingerprint.trim().slice(0, 120);
  }
  if (typeof submission.networkIp === 'string' && submission.networkIp.trim()) {
    sanitizedRecord.networkIp = submission.networkIp.trim().slice(0, 80);
  }
  if (typeof submission.deviceSummary === 'string' && submission.deviceSummary.trim()) {
    sanitizedRecord.deviceSummary = submission.deviceSummary.trim().slice(0, 120);
  }
  if (Array.isArray(submission.questionsSnapshot) && submission.questionsSnapshot.length > 0) {
    sanitizedRecord.questionsSnapshot = submission.questionsSnapshot.slice(0, 100);
  }

  const cleanSub = fitDocumentPayload(sanitizedRecord);
  const cleanResultCard = buildZeroPiiResultCardPayload(submission, subId, cleanAnswers, safePhotoUrl, cleanScore, cleanTotalQuestions, cleanTimeTaken, cleanSubmittedAt);

  try {
    const batch = writeBatch(db);
    batch.set(subRef, {
      ...cleanSub,
      _serverCreatedAt: serverTimestamp(),
      _serverUpdatedAt: serverTimestamp(),
    });
    batch.set(doc(db, COLLECTIONS.quizResultCards, subId), {
      ...cleanResultCard,
      _serverCreatedAt: serverTimestamp(),
      _serverUpdatedAt: serverTimestamp(),
    });
    batch.set(mobileHashRef, {
      id: mobileHashId,
      type: 'mobile',
      createdAt: cleanSubmittedAt,
      _serverCreatedAt: serverTimestamp(),
    });
    if (emailHashId) {
      batch.set(doc(db, COLLECTIONS.quizParticipantHashes, emailHashId), {
        id: emailHashId,
        type: 'email',
        createdAt: cleanSubmittedAt,
        _serverCreatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    markResultCardPublishedLocally([subId]);
    return { success: true };
  } catch (error) {
    const info = extractReadableError(error);
    if (info.isPermission) {
      return {
        success: false,
        duplicate: true,
        message: 'এই মোবাইল নম্বর বা ই-মেইল দিয়ে ইতিপূর্বেই কুইজে অংশগ্রহণ করা হয়েছে। এক ব্যক্তি একবারই অংশগ্রহণ করতে পারবেন।',
      };
    }
    if (info.isQuota) {
      markReadQuotaPaused();
    }
    // Network offline / quota limit fallback: allow local completion without freezing the user
    return {
      success: true,
      savedLocally: true,
      message: 'ইন্টারনেট বা সার্ভার সংযোগ সীমিত থাকায় আপনার উত্তরপত্র ব্রাউজারে সংরক্ষণ করা হয়েছে।',
    };
  }
}

const PUBLISHED_RESULT_CARDS_CACHE_KEY = 'foc_published_result_cards_v1';

function getPublishedResultCardIds(): Set<string> {
  try {
    const raw = localStorage.getItem(PUBLISHED_RESULT_CARDS_CACHE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map((x) => String(x))) : new Set();
  } catch {
    return new Set();
  }
}

function markResultCardPublishedLocally(ids: string[]): void {
  if (!ids.length) return;
  try {
    const set = getPublishedResultCardIds();
    ids.forEach((id) => set.add(sanitizeDocId(id)));
    localStorage.setItem(PUBLISHED_RESULT_CARDS_CACHE_KEY, JSON.stringify(Array.from(set).slice(-1000)));
  } catch {
    // ignore storage quota errors
  }
}

function buildZeroPiiResultCardPayload(
  submission: QuizSubmission,
  subIdOverride?: string,
  answersOverride?: Record<string, number>,
  safePhotoOverride?: string,
  scoreOverride?: number,
  totalOverride?: number,
  timeOverride?: number,
  submittedAtOverride?: string
): Record<string, unknown> {
  const cardId = subIdOverride || sanitizeDocId(submission.id);
  const cleanAnswers: Record<string, number> = answersOverride || {};
  if (!answersOverride && submission.answers && typeof submission.answers === 'object') {
    for (const [k, v] of Object.entries(submission.answers)) {
      const numVal = Math.round(Number(v));
      if (Number.isFinite(numVal) && numVal >= 0 && numVal <= 3) {
        cleanAnswers[String(k)] = numVal;
      }
    }
  }
  const rawPhoto = typeof submission.photoUrl === 'string' ? submission.photoUrl : '';
  const safePhotoUrl =
    safePhotoOverride !== undefined
      ? safePhotoOverride
      : rawPhoto && rawPhoto.length <= 450_000
      ? rawPhoto
      : undefined;
  const cleanTotal = totalOverride ?? Math.max(1, Math.round(Number(submission.totalQuestions) || 1));
  const cleanScore = scoreOverride ?? Math.max(0, Math.min(cleanTotal, Math.round(Number(submission.score) || 0)));
  const cleanTime = timeOverride ?? Math.max(0, Math.round(Number(submission.timeTakenSeconds) || 0));
  const cleanSubmittedAt =
    submittedAtOverride ?? String(submission.submittedAt || new Date().toISOString()).slice(0, 64);

  const payload: Record<string, unknown> = {
    id: cardId,
    fullName: (submission.fullName || '').trim().slice(0, 150) || 'অংশগ্রহণকারী',
    profession: (submission.profession || '').trim().slice(0, 100),
    answers: cleanAnswers,
    score: cleanScore,
    totalQuestions: cleanTotal,
    timeTakenSeconds: cleanTime,
    submittedAt: cleanSubmittedAt,
    autoSubmitted: Boolean(submission.autoSubmitted),
  };
  if (safePhotoUrl) {
    payload.photoUrl = safePhotoUrl;
  }
  if (Array.isArray(submission.questionsSnapshot) && submission.questionsSnapshot.length > 0) {
    payload.questionsSnapshot = submission.questionsSnapshot.slice(0, 100);
  }
  return fitDocumentPayload(payload);
}

/**
 * Fetches a single public zero-PII quiz result card by ID when opened from a shared link.
 */
export async function getQuizResultCardCloud(cardId: string): Promise<QuizSubmission | null> {
  const safeId = sanitizeDocId(cardId);
  if (!safeId) return null;
  try {
    const snap = await getDoc(doc(db, COLLECTIONS.quizResultCards, safeId));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    const rawAnswers = (data.answers && typeof data.answers === 'object' ? data.answers : {}) as Record<string, unknown>;
    const numericAnswers: Record<number, number> = {};
    for (const [k, v] of Object.entries(rawAnswers)) {
      const kn = Number(k);
      const vn = Number(v);
      if (Number.isFinite(kn) && Number.isFinite(vn)) {
        numericAnswers[kn] = vn;
      }
    }
    return {
      id: safeId,
      fullName: String(data.fullName || 'অংশগ্রহণকারী'),
      profession: String(data.profession || ''),
      mobile: '',
      photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : undefined,
      answers: numericAnswers,
      questionsSnapshot: Array.isArray(data.questionsSnapshot)
        ? (data.questionsSnapshot as QuizQuestion[])
        : undefined,
      score: Math.max(0, Number(data.score) || 0),
      totalQuestions: Math.max(1, Number(data.totalQuestions) || 1),
      timeTakenSeconds: Math.max(0, Number(data.timeTakenSeconds) || 0),
      submittedAt: String(data.submittedAt || new Date().toISOString()),
      autoSubmitted: Boolean(data.autoSubmitted),
    };
  } catch {
    return null;
  }
}

/**
 * Ensures zero-PII shareable result cards exist in Firestore for existing/legacy submissions
 * before Excel export or link sharing.
 */
export async function publishQuizResultCardsBatchCloud(
  submissions: QuizSubmission[],
  forceCheckIds?: string[]
): Promise<{ published: number; skipped: number; authRequired: boolean }> {
  if (!isCloudAdminWriteAllowed()) {
    return { published: 0, skipped: submissions.length, authRequired: true };
  }
  const cache = getPublishedResultCardIds();
  const forceSet = new Set((forceCheckIds || []).map((id) => sanitizeDocId(id)));
  const candidates = submissions.filter((s) => {
    const sid = sanitizeDocId(s.id);
    return forceSet.has(sid) || !cache.has(sid);
  });

  if (candidates.length === 0) {
    return { published: 0, skipped: submissions.length, authRequired: false };
  }

  let published = 0;
  const newlyKnownIds: string[] = [];

  for (const sub of candidates) {
    const sid = sanitizeDocId(sub.id);
    const cardRef = doc(db, COLLECTIONS.quizResultCards, sid);
    try {
      let alreadyExists = false;
      if (!isReadQuotaPaused()) {
        try {
          const existingSnap = await getDoc(cardRef);
          alreadyExists = existingSnap.exists();
        } catch (readErr) {
          if (isQuotaError(readErr)) {
            markReadQuotaPaused();
          }
        }
      }
      if (alreadyExists) {
        newlyKnownIds.push(sid);
        continue;
      }
      const payload = buildZeroPiiResultCardPayload(sub, sid);
      await setDoc(cardRef, {
        ...payload,
        _serverCreatedAt: serverTimestamp(),
        _serverUpdatedAt: serverTimestamp(),
      });
      published++;
      newlyKnownIds.push(sid);
    } catch {
      // keep going for remaining submissions
    }
  }

  markResultCardPublishedLocally(newlyKnownIds);
  return {
    published,
    skipped: submissions.length - published,
    authRequired: false,
  };
}

export async function deleteQuizResultCardCloud(cardId: string): Promise<void> {
  if (!isCloudAdminWriteAllowed()) return;
  try {
    await deleteDoc(doc(db, COLLECTIONS.quizResultCards, sanitizeDocId(cardId)));
  } catch {
    // non-blocking cleanup
  }
}

// ==================== VISITOR AUTO-TRACKING ENGINE ====================

function getOrCreateVisitorSessionId(): string {
  const key = 'foc_visitor_session_id_v1';
  try {
    const existing = sessionStorage.getItem(key);
    if (existing) return existing;
    const generated = `vis-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    sessionStorage.setItem(key, generated);
    return generated;
  } catch {
    return `vis-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  }
}

function detectDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  if (w < 640) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

function getSafeReferrerHost(): string {
  try {
    if (!document.referrer) return 'direct';
    const url = new URL(document.referrer);
    return url.hostname.slice(0, 180) || 'direct';
  } catch {
    return 'direct';
  }
}

export async function recordCloudVisitorSession(): Promise<void> {
  if (typeof window === 'undefined' || isReadQuotaPaused()) return;
  const countedKey = 'foc_cloud_visit_counted_v1';
  try {
    if (sessionStorage.getItem(countedKey) === '1') {
      return;
    }
    sessionStorage.setItem(countedKey, '1');
  } catch {
    // continue even if sessionStorage unavailable
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const nowIso = new Date().toISOString();
  const statsRef = doc(db, COLLECTIONS.visitorStats, 'global');

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(statsRef);
      if (!snap.exists()) {
        tx.set(statsRef, {
          totalVisits: 1,
          todayVisits: 1,
          todayDate: todayStr,
          updatedAt: nowIso,
          _serverCreatedAt: serverTimestamp(),
          _serverUpdatedAt: serverTimestamp(),
        });
      } else {
        const prev = snap.data() as Partial<VisitorStats>;
        const prevTotal = Math.max(0, Number(prev.totalVisits) || 0);
        const prevToday = Math.max(0, Number(prev.todayVisits) || 0);
        const sameDay = prev.todayDate === todayStr;

        tx.update(statsRef, {
          totalVisits: prevTotal + 1,
          todayVisits: sameDay ? prevToday + 1 : 1,
          todayDate: todayStr,
          updatedAt: nowIso,
          _serverUpdatedAt: serverTimestamp(),
        });
      }
    });
  } catch (err) {
    if (isQuotaError(err)) {
      markReadQuotaPaused();
    }
    // Non-blocking visitor counter update
  }
}

const recordedSessionPages = new Set<string>();

export async function recordCloudPageVisit(page: PageId): Promise<void> {
  if (typeof window === 'undefined') return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  if (page === 'admin' || page === 'admin-places') return;

  const sessionId = sanitizeDocId(getOrCreateVisitorSessionId());
  const safePage = (String(page || 'home').trim().slice(0, 64) || 'home') as PageId;
  const dedupKey = `${sessionId}:${safePage}`;
  if (recordedSessionPages.has(dedupKey) || recordedSessionPages.size >= 15) {
    return;
  }
  recordedSessionPages.add(dedupKey);

  const visitId = sanitizeDocId(`visit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const todayStr = new Date().toISOString().slice(0, 10);
  const nowIso = new Date().toISOString().slice(0, 64);

  const payload: SiteVisit = {
    id: visitId,
    sessionId,
    page: safePage,
    pageLabelBn: String(PAGE_LABELS_BN[safePage] || safePage).slice(0, 150),
    dateStr: todayStr,
    deviceType: detectDeviceType(),
    referrerHost: getSafeReferrerHost().slice(0, 200) || 'direct',
    createdAt: nowIso,
  };

  try {
    await createPublicCloudDoc(COLLECTIONS.siteVisits, visitId, payload as unknown as Record<string, unknown>, false);
  } catch {
    // Non-blocking telemetry write
  }
}

export const VISITOR_BASELINE_TOTAL = 29089;
export const VISITOR_BASELINE_TODAY = 126;

export async function ensureVisitorBaselineCloud(): Promise<void> {
  if (!isCloudAdminWriteAllowed() || isReadQuotaPaused()) {
    return;
  }
  try {
    const ref = doc(db, COLLECTIONS.visitorStats, 'global');
    const snap = await getDoc(ref);
    const todayStr = new Date().toISOString().slice(0, 10);
    const nowIso = new Date().toISOString();

    if (!snap.exists()) {
      await setDoc(ref, {
        totalVisits: VISITOR_BASELINE_TOTAL,
        todayVisits: VISITOR_BASELINE_TODAY,
        todayDate: todayStr,
        updatedAt: nowIso,
        _serverCreatedAt: serverTimestamp(),
        _serverUpdatedAt: serverTimestamp(),
      });
      return;
    }

    const prev = snap.data() as Partial<VisitorStats>;
    const prevTotal = Math.max(0, Number(prev.totalVisits) || 0);
    const prevToday = Math.max(0, Number(prev.todayVisits) || 0);
    const sameDay = prev.todayDate === todayStr;

    const nextTotal = Math.max(VISITOR_BASELINE_TOTAL, prevTotal);
    const nextToday = sameDay
      ? Math.max(VISITOR_BASELINE_TODAY, prevToday)
      : VISITOR_BASELINE_TODAY;

    if (nextTotal !== prevTotal || nextToday !== prevToday || !sameDay) {
      await setDoc(ref, {
        totalVisits: nextTotal,
        todayVisits: nextToday,
        todayDate: todayStr,
        updatedAt: nowIso,
        _serverCreatedAt: snap.data()._serverCreatedAt ?? serverTimestamp(),
        _serverUpdatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    if (isQuotaError(err)) {
      markReadQuotaPaused();
    }
  }
}

export async function resetVisitorStatsCloud(): Promise<void> {
  if (!isCloudAdminWriteAllowed()) {
    return;
  }
  const ref = doc(db, COLLECTIONS.visitorStats, 'global');
  const todayStr = new Date().toISOString().slice(0, 10);
  const nowIso = new Date().toISOString();
  const snap = await getDoc(ref);
  await setDoc(ref, {
    totalVisits: 0,
    todayVisits: 0,
    todayDate: todayStr,
    updatedAt: nowIso,
    _serverCreatedAt: snap.exists() ? (snap.data()._serverCreatedAt ?? serverTimestamp()) : serverTimestamp(),
    _serverUpdatedAt: serverTimestamp(),
  });
}

export async function clearSiteVisitsCloud(visitIds: string[]): Promise<void> {
  if (!isCloudAdminWriteAllowed()) {
    return;
  }
  const batchSize = 400;
  for (let i = 0; i < visitIds.length; i += batchSize) {
    const chunk = visitIds.slice(i, i + batchSize);
    const batch = writeBatch(db);
    chunk.forEach((id) => {
      batch.delete(doc(db, COLLECTIONS.siteVisits, sanitizeDocId(id)));
    });
    await batch.commit();
  }
}

export interface WorkspaceSyncInput {
  places: Place[];
  foods: FoodItem[];
  events: LocalEvent[];
  blogs: BlogPost[];
  photos: PhotoItem[];
  storeProducts: StoreProduct[];
  storeOrders: StoreOrder[];
  businessApplications: BusinessPromotionApplication[];
  businessPackages: BusinessPackage[];
  quizMenuEnabled: boolean;
  quizQuestions: QuizQuestion[];
  quizConfig: QuizConfig;
  quizLottery?: QuizLotteryState | null;
  quizSubmissions?: QuizSubmission[];
  deletedPlaceIds: string[];
  deletedFoodIds: string[];
  deletedEventIds: string[];
  deletedBlogIds: string[];
  deletedPhotoIds?: string[];
}

export interface SyncWorkspaceResult {
  syncedCount: number;
  failedCount: number;
  remainingCount: number;
  authRequired: boolean;
  quotaExceeded: boolean;
  permissionDenied: boolean;
  failedPaths?: string[];
  errorMessage?: string;
}

function extractReadableError(err: unknown): {
  text: string;
  path?: string;
  isQuota: boolean;
  isPermission: boolean;
} {
  const raw = err instanceof Error ? err.message : String(err);
  let extracted = raw;
  let path: string | undefined;
  try {
    const parsed = JSON.parse(raw) as { error?: string; path?: string };
    if (parsed && typeof parsed.error === 'string') {
      extracted = parsed.error;
    }
    if (parsed && typeof parsed.path === 'string') {
      path = parsed.path;
    }
  } catch {
    // not JSON
  }
  const lower = extracted.toLowerCase();
  const isQuota =
    lower.includes('quota') ||
    lower.includes('resource-exhausted') ||
    lower.includes('resource exhausted');
  const isPermission =
    lower.includes('permission') ||
    lower.includes('missing or insufficient permissions');
  return { text: extracted, path, isQuota, isPermission };
}

/**
 * Fault-tolerant workspace sync that flushes pending deletes, upserts, and settings
 * directly without failing the entire batch on read quota or single-document issues.
 */
export async function syncLocalWorkspaceDetailed(
  data: WorkspaceSyncInput
): Promise<SyncWorkspaceResult> {
  if (!isCloudAdminWriteAllowed()) {
    return {
      syncedCount: 0,
      failedCount: 0,
      remainingCount: getPendingSyncCount(),
      authRequired: true,
      quotaExceeded: false,
      permissionDenied: false,
    };
  }
  clearReadQuotaPaused();

  let syncedCount = 0;
  let failedCount = 0;
  let quotaExceeded = false;
  let permissionDenied = false;
  const failedPaths: string[] = [];
  let lastErrorMessage: string | undefined;

  const recordError = (err: unknown, fallbackPath?: string) => {
    failedCount++;
    const info = extractReadableError(err);
    if (info.isQuota) quotaExceeded = true;
    if (info.isPermission) permissionDenied = true;
    const p = info.path || fallbackPath;
    if (p && !failedPaths.includes(p)) {
      failedPaths.push(p);
    }
    lastErrorMessage = p ? `${p}: ${info.text}` : info.text;
  };

  const pending = getPendingQueue();

  // 1. Flush queued deletions directly (zero-read deleteDoc; idempotent if missing)
  const flushCollectionDeletes = async (colName: string) => {
    const deleteIds = Array.from(
      new Set((pending.deletes[colName] || []).map((id) => sanitizeDocId(id)))
    );
    for (const delId of deleteIds) {
      const ref = doc(db, colName, delId);
      markSyncInFlight(colName, delId);
      try {
        await deleteDoc(ref);
        clearPendingDelete(colName, delId);
        syncedCount++;
      } catch (err) {
        recordError(err, `${colName}/${delId}`);
      } finally {
        clearSyncInFlight(colName, delId);
      }
    }
  };

  await flushCollectionDeletes(COLLECTIONS.places);
  await flushCollectionDeletes(COLLECTIONS.foods);
  await flushCollectionDeletes(COLLECTIONS.events);
  await flushCollectionDeletes(COLLECTIONS.blogs);
  await flushCollectionDeletes(COLLECTIONS.photos);
  await flushCollectionDeletes(COLLECTIONS.storeProducts);
  await flushCollectionDeletes(COLLECTIONS.storeOrders);
  await flushCollectionDeletes(COLLECTIONS.businessApplications);
  await flushCollectionDeletes(COLLECTIONS.quizSubmissions);

  // 2. Push queued upserts per collection (and seed only if cloud is empty & readable)
  const syncCollectionItems = async <T extends { id: string | number }>(
    colName: string,
    items: T[]
  ) => {
    if (!items) return;
    const pendingUpsertSet = new Set(
      (pending.upserts[colName] || []).map((id) => sanitizeDocId(id))
    );

    if (pendingUpsertSet.size > 0) {
      for (const item of items) {
        const docId = sanitizeDocId(item.id);
        if (pendingUpsertSet.has(docId)) {
          try {
            await upsertCloudDoc(colName, docId, {
              ...item,
              id: typeof item.id === 'number' ? item.id : docId,
            } as unknown as Record<string, unknown>);
            syncedCount++;
          } catch (err) {
            recordError(err, `${colName}/${docId}`);
          }
        }
      }
      // Prune orphaned pending IDs whose items no longer exist locally
      prunePendingCollection(
        colName,
        items.map((item) => item.id)
      );
      return;
    }

    // No pending upserts for this collection — skip read probe if quota paused
    if (items.length > 0 && !isReadQuotaPaused()) {
      try {
        const snap = await getDocs(query(collection(db, colName), limit(1)));
        if (snap.empty) {
          for (const item of items) {
            const docId = sanitizeDocId(item.id);
            try {
              await upsertCloudDoc(colName, docId, {
                ...item,
                id: typeof item.id === 'number' ? item.id : docId,
              } as unknown as Record<string, unknown>);
              syncedCount++;
            } catch (err) {
              recordError(err, `${colName}/${docId}`);
            }
          }
        }
      } catch (readErr) {
        if (isQuotaError(readErr)) {
          markReadQuotaPaused();
          quotaExceeded = true;
        }
      }
    }
  };

  await syncCollectionItems(COLLECTIONS.places, data.places);
  await syncCollectionItems(COLLECTIONS.foods, data.foods);
  await syncCollectionItems(COLLECTIONS.events, data.events);
  await syncCollectionItems(COLLECTIONS.blogs, data.blogs);
  await syncCollectionItems(COLLECTIONS.photos, data.photos);
  await syncCollectionItems(COLLECTIONS.storeProducts, data.storeProducts);

  if ((pending.upserts[COLLECTIONS.businessPackages]?.length || 0) > 0) {
    try {
      await saveBusinessPackagesBatch(data.businessPackages);
      syncedCount += data.businessPackages.length;
    } catch (err) {
      recordError(err);
    }
  } else {
    await syncCollectionItems(COLLECTIONS.businessPackages, data.businessPackages);
  }

  if ((pending.upserts[COLLECTIONS.quizQuestions]?.length || 0) > 0) {
    try {
      await saveQuizQuestionsBatch(data.quizQuestions);
      syncedCount += data.quizQuestions.length;
    } catch (err) {
      recordError(err);
    }
  } else {
    await syncCollectionItems(COLLECTIONS.quizQuestions, data.quizQuestions);
  }

  // 3. Flush queued status updates for Store Orders & Business Applications
  const pendingOrderUpserts = new Set(
    (pending.upserts[COLLECTIONS.storeOrders] || []).map((id) => sanitizeDocId(id))
  );
  if (pendingOrderUpserts.size > 0) {
    for (const order of data.storeOrders) {
      const oid = sanitizeDocId(order.id);
      if (!pendingOrderUpserts.has(oid)) continue;
      try {
        const orderRef = doc(db, COLLECTIONS.storeOrders, oid);
        let orderExists = false;
        let orderReadQuota = false;
        try {
          orderExists = (await getDoc(orderRef)).exists();
        } catch (readErr) {
          if (extractReadableError(readErr).isQuota) {
            orderReadQuota = true;
          } else {
            throw readErr;
          }
        }

        if (!orderReadQuota) {
          if (orderExists) {
            await updateStoreOrderStatusCloud(oid, order.status);
          } else {
            await createPublicCloudDoc(COLLECTIONS.storeOrders, oid, {
              ...order,
              id: oid,
              status: 'pending',
            } as unknown as Record<string, unknown>);
            if (order.status !== 'pending') {
              await updateStoreOrderStatusCloud(oid, order.status);
            }
            clearPendingUpsert(COLLECTIONS.storeOrders, oid);
          }
        } else {
          try {
            await createPublicCloudDoc(COLLECTIONS.storeOrders, oid, {
              ...order,
              id: oid,
              status: 'pending',
            } as unknown as Record<string, unknown>);
            if (order.status !== 'pending') {
              await updateStoreOrderStatusCloud(oid, order.status);
            }
            clearPendingUpsert(COLLECTIONS.storeOrders, oid);
          } catch {
            await updateStoreOrderStatusCloud(oid, order.status);
          }
        }
        syncedCount++;
      } catch (err) {
        recordError(err, `${COLLECTIONS.storeOrders}/${oid}`);
      }
    }
    prunePendingCollection(
      COLLECTIONS.storeOrders,
      data.storeOrders.map((o) => o.id)
    );
  }

  const pendingAppUpserts = new Set(
    (pending.upserts[COLLECTIONS.businessApplications] || []).map((id) => sanitizeDocId(id))
  );
  if (pendingAppUpserts.size > 0) {
    for (const app of data.businessApplications) {
      const aid = sanitizeDocId(app.id);
      if (!pendingAppUpserts.has(aid)) continue;
      try {
        const appRef = doc(db, COLLECTIONS.businessApplications, aid);
        let appExists = false;
        let appReadQuota = false;
        try {
          appExists = (await getDoc(appRef)).exists();
        } catch (readErr) {
          if (extractReadableError(readErr).isQuota) {
            appReadQuota = true;
          } else {
            throw readErr;
          }
        }

        if (!appReadQuota) {
          if (appExists) {
            await updateBusinessApplicationCloud(app);
          } else {
            await createPublicCloudDoc(COLLECTIONS.businessApplications, aid, {
              ...app,
              id: aid,
              status: 'pending',
              adminNote: '',
            } as unknown as Record<string, unknown>);
            if (app.status !== 'pending' || Boolean(app.adminNote)) {
              await updateBusinessApplicationCloud(app);
            }
            clearPendingUpsert(COLLECTIONS.businessApplications, aid);
          }
        } else {
          try {
            await createPublicCloudDoc(COLLECTIONS.businessApplications, aid, {
              ...app,
              id: aid,
              status: 'pending',
              adminNote: '',
            } as unknown as Record<string, unknown>);
            if (app.status !== 'pending' || Boolean(app.adminNote)) {
              await updateBusinessApplicationCloud(app);
            }
            clearPendingUpsert(COLLECTIONS.businessApplications, aid);
          } catch {
            await updateBusinessApplicationCloud(app);
          }
        }
        syncedCount++;
      } catch (err) {
        recordError(err, `${COLLECTIONS.businessApplications}/${aid}`);
      }
    }
    prunePendingCollection(
      COLLECTIONS.businessApplications,
      data.businessApplications.map((a) => a.id)
    );
  }

  const pendingQuizSubUpserts = new Set(
    (pending.upserts[COLLECTIONS.quizSubmissions] || []).map((id) => sanitizeDocId(id))
  );
  if (pendingQuizSubUpserts.size > 0 && Array.isArray(data.quizSubmissions)) {
    for (const sub of data.quizSubmissions) {
      const sid = sanitizeDocId(sub.id);
      if (!pendingQuizSubUpserts.has(sid)) continue;
      try {
        await updateQuizSubmissionLotteryExclusionCloud(sid, Boolean(sub.lotteryExcluded));
        syncedCount++;
      } catch (err) {
        recordError(err, `${COLLECTIONS.quizSubmissions}/${sid}`);
      }
    }
    prunePendingCollection(
      COLLECTIONS.quizSubmissions,
      data.quizSubmissions.map((s) => s.id)
    );
  }

  // 4. Push site settings if dirty or queued
  const pendingSettings = new Set(pending.upserts[COLLECTIONS.siteSettings] || []);
  const shouldSyncMenu = pending.settingsDirty || pendingSettings.has('quiz_menu');
  const shouldSyncConfig = pending.settingsDirty || pendingSettings.has('quiz_config');
  const shouldSyncLottery = Boolean(data.quizLottery) && (pending.settingsDirty || pendingSettings.has('quiz_lottery'));
  const shouldSyncDeleted = pending.settingsDirty || pendingSettings.has('deleted_ids');
  let settingsAllSucceeded = true;

  if (shouldSyncMenu) {
    try {
      await saveQuizMenuSetting(data.quizMenuEnabled);
      syncedCount++;
    } catch (err) {
      settingsAllSucceeded = false;
      recordError(err);
    }
  }

  if (shouldSyncConfig) {
    try {
      await saveQuizConfigSetting(data.quizConfig);
      syncedCount++;
    } catch (err) {
      settingsAllSucceeded = false;
      recordError(err);
    }
  }

  if (shouldSyncLottery && data.quizLottery) {
    try {
      await saveQuizLotterySetting(data.quizLottery);
      syncedCount++;
    } catch (err) {
      settingsAllSucceeded = false;
      recordError(err);
    }
  }

  if (shouldSyncDeleted) {
    try {
      await saveDeletedIdsSetting({
        deletedPlaceIds: data.deletedPlaceIds,
        deletedFoodIds: data.deletedFoodIds,
        deletedEventIds: data.deletedEventIds,
        deletedBlogIds: data.deletedBlogIds,
        deletedPhotoIds: data.deletedPhotoIds || [],
      });
      syncedCount++;
    } catch (err) {
      settingsAllSucceeded = false;
      recordError(err);
    }
  }

  if (settingsAllSucceeded) {
    clearCollectionPendingUpserts(COLLECTIONS.siteSettings);
    clearSettingsDirty();
  }

  return {
    syncedCount,
    failedCount,
    remainingCount: getPendingSyncCount(),
    authRequired: false,
    quotaExceeded,
    permissionDenied,
    failedPaths: failedPaths.length > 0 ? failedPaths : undefined,
    errorMessage: lastErrorMessage,
  };
}

export async function syncLocalWorkspaceToCloud(data: WorkspaceSyncInput): Promise<number> {
  const result = await syncLocalWorkspaceDetailed(data);
  return result.syncedCount;
}
