/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  PageId,
  Place,
  CustomMap,
  MapPin,
  FoodItem,
  PhotoItem,
  StoreProduct,
  StoreOrder,
  StoreOrderStatus,
  BusinessPackage,
  BusinessPromotionApplication,
  QuizConfig,
  QuizLotteryState,
  QuizQuestion,
  QuizSubmission,
  LocalEvent,
  BlogPost,
  VisitorStats,
  SiteVisit,
} from './types';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { MobileNav } from './components/layout/MobileNav';
import { HomePage } from './pages/HomePage';
import { PlacesPage } from './pages/PlacesPage';
import { AmarChandpurPage } from './pages/AmarChandpurPage';
import { MyMapPage } from './pages/MyMapPage';
import { FoodPage } from './pages/FoodPage';
import { EventsPage } from './pages/EventsPage';
import { BlogPage } from './pages/BlogPage';
import { EmergencyServicesPage } from './pages/EmergencyServicesPage';
import { PhotographyPage } from './pages/PhotographyPage';
import { BusinessPromotionPage } from './pages/BusinessPromotionPage';
import { AboutPage } from './pages/AboutPage';
import { FrameStorePage } from './pages/FrameStorePage';
import { QuizPage } from './pages/QuizPage';
import { PlacesAndImagesAdmin } from './components/admin/PlacesAndImagesAdmin';
import { AdminLoginView } from './components/admin/AdminLoginView';
import { PlaceDetailModal } from './components/common/PlaceDetailModal';
import {
  INITIAL_CUSTOM_MAPS,
  PLACES_DATA,
  FOOD_DATA,
  EVENTS_DATA,
  PHOTOS_DATA,
  BUSINESS_PACKAGES,
  INITIAL_STORE_PRODUCTS,
} from './data/mockData';
import { BLOG_DATA } from './data/blogData';
import { BUNDLED_DELETED_IDS, BUNDLED_QUIZ_MENU_ENABLED } from './data/bundledSnapshot';
import {
  CHANDPUR_QUIZ_QUESTIONS,
  DEFAULT_QUIZ_CONFIG,
  findDuplicateSubmission,
  normalizeQuizConfigDefaults,
} from './data/quizData';
import { ADMIN_EMAIL, auth, isAuthorizedAdminEmail } from './firebase';
import {
  isCloudAdminConnected,
  isUserAdminAuthenticated,
  setAdminAuthenticatedSession,
  signInAdminWithGoogle,
  signOutAdmin,
} from './utils/adminAuth';
import { loadPersistedData, persistData, readSyncCache } from './utils/persistentDb';
import {
  getPendingQueue,
  getPendingSyncCount,
  mergeCollectionWithPending,
  subscribeSyncState,
} from './utils/pendingSyncQueue';
import {
  COLLECTIONS,
  clearReadQuotaPaused,
  clearSiteVisitsCloud,
  createPublicCloudDoc,
  deleteCloudDoc,
  deleteQuizParticipantHashesCloud,
  deleteQuizResultCardCloud,
  ensureAdminUserRecord,
  ensureVisitorBaselineCloud,
  recordCloudPageVisit,
  recordCloudVisitorSession,
  resetVisitorStatsCloud,
  sanitizeDocId,
  saveBusinessPackagesBatch,
  saveDeletedIdsSetting,
  saveQuizConfigSetting,
  saveQuizLotterySetting,
  saveQuizMenuSetting,
  saveQuizQuestionsBatch,
  submitQuizWithDuplicateGuard,
  subscribeToCollection,
  subscribeToDoc,
  syncLocalWorkspaceDetailed,
  syncLocalWorkspaceToCloud,
  updateBusinessApplicationCloud,
  updateQuizSubmissionLotteryExclusionCloud,
  updateStoreOrderStatusCloud,
  upsertCloudDoc,
  type SyncWorkspaceResult,
} from './utils/cloudStore';
import {
  buildFullShareUrl,
  parseRouteFromLocation,
  pushAppRoute,
  syncPageMeta,
} from './utils/router';
import {
  cleanMetaText,
  resolveItemOgImagePath,
  resolveSeoMetaFromUrl,
} from './utils/seoCatalog';
import { CheckCircle2, ArrowRight, X } from 'lucide-react';

const MAPS_STORAGE_KEY = 'frame_of_chandpur_custom_maps';
const PLACES_STORAGE_KEY = 'frame_of_chandpur_places_cms';
const FOODS_STORAGE_KEY = 'foc_admin_food';
const PHOTOS_STORAGE_KEY = 'foc_admin_photos';
const STORE_STORAGE_KEY = 'foc_admin_store_v2';
const DELETED_STORE_PRODUCTS_KEY = 'foc_deleted_store_products_ids';
const ORDERS_STORAGE_KEY = 'foc_store_orders';
const BUSINESS_APPS_STORAGE_KEY = 'foc_business_applications';
const BUSINESS_PACKAGES_STORAGE_KEY = 'foc_business_packages';
const QUIZ_MENU_KEY = 'foc_quiz_menu_enabled';
const QUIZ_SUBMISSIONS_KEY = 'foc_quiz_submissions';
const QUIZ_QUESTIONS_KEY = 'foc_quiz_questions';
const QUIZ_CONFIG_KEY = 'foc_quiz_config';
const QUIZ_LOTTERY_KEY = 'foc_quiz_lottery_v1';
const DELETED_PLACES_KEY = 'foc_deleted_places_ids';
const DELETED_FOODS_KEY = 'foc_deleted_foods_ids';
const EVENTS_STORAGE_KEY = 'foc_admin_events';
const DELETED_EVENTS_KEY = 'foc_deleted_events_ids';
const BLOGS_STORAGE_KEY = 'foc_admin_blogs';
const DELETED_BLOGS_KEY = 'foc_deleted_blogs_ids';
const DELETED_PHOTOS_KEY = 'foc_deleted_photos_ids';

function mergePlaces(saved: Place[] | null, deletedIds: string[] = []): Place[] {
  if (!saved || !Array.isArray(saved) || saved.length === 0) {
    return PLACES_DATA.filter((dp) => !deletedIds.includes(dp.id));
  }

  const customPlaces = saved.filter(
    (p) => !PLACES_DATA.some((dp) => dp.id === p.id) && !deletedIds.includes(p.id)
  );
  const updatedDefaults: Place[] = [];

  for (const defaultPlace of PLACES_DATA) {
    if (deletedIds.includes(defaultPlace.id)) continue;
    const existing = saved.find((p) => p.id === defaultPlace.id);
    if (existing) {
      const resolvedCover =
        existing.coverImage && existing.coverImage.id !== defaultPlace.coverImage?.id
          ? existing.coverImage
          : defaultPlace.coverImage ?? existing.coverImage ?? null;
      const existingGallery = Array.isArray(existing.galleryImages) ? existing.galleryImages : [];
      const defaultGallery = Array.isArray(defaultPlace.galleryImages) ? defaultPlace.galleryImages : [];
      const resolvedGallery =
        existingGallery.length > 0
          ? existingGallery.map((img) => {
              const bundledMatch = defaultGallery.find((dg) => dg.id === img.id);
              return bundledMatch || img;
            })
          : defaultGallery;
      updatedDefaults.push({
        ...defaultPlace,
        ...existing,
        coverImage: resolvedCover,
        galleryImages: resolvedGallery,
        published: existing.published !== undefined ? existing.published : (defaultPlace.published ?? true),
        featured: existing.featured !== undefined ? existing.featured : (defaultPlace.featured ?? true),
      });
    } else {
      updatedDefaults.push(defaultPlace);
    }
  }

  return [...customPlaces, ...updatedDefaults];
}

function mergeFoods(saved: FoodItem[] | null, deletedIds: string[] = []): FoodItem[] {
  if (!saved || !Array.isArray(saved) || saved.length === 0) {
    return FOOD_DATA.filter((df) => !deletedIds.includes(df.id));
  }

  const customFoods = saved.filter(
    (f) => !FOOD_DATA.some((df) => df.id === f.id) && !deletedIds.includes(f.id)
  );
  const updatedDefaults: FoodItem[] = [];

  for (const defaultFood of FOOD_DATA) {
    if (deletedIds.includes(defaultFood.id)) continue;
    const existing = saved.find((f) => f.id === defaultFood.id);
    if (existing) {
      const resolvedImage = existing.image || defaultFood.image;
      updatedDefaults.push({
        ...defaultFood,
        ...existing,
        image: resolvedImage,
        isRealPhotoUploaded: Boolean(resolvedImage) || (existing.isRealPhotoUploaded ?? defaultFood.isRealPhotoUploaded),
      });
    } else {
      updatedDefaults.push(defaultFood);
    }
  }

  return [...customFoods, ...updatedDefaults];
}

const LEGACY_SEEDED_EVENT_IDS = [
  'event-ilish-festival',
  'event-photo-exhibition',
  'event-nouka-baich',
];

function mergeEvents(saved: LocalEvent[] | null, deletedIds: string[] = []): LocalEvent[] {
  const validDefaults = EVENTS_DATA.filter(
    (ev) => !deletedIds.includes(ev.id) && !LEGACY_SEEDED_EVENT_IDS.includes(ev.id)
  );
  if (!saved || !Array.isArray(saved) || saved.length === 0) {
    return validDefaults;
  }

  const customEvents = saved.filter(
    (ev) =>
      !EVENTS_DATA.some((de) => de.id === ev.id) &&
      !deletedIds.includes(ev.id) &&
      !LEGACY_SEEDED_EVENT_IDS.includes(ev.id)
  );
  const updatedDefaults: LocalEvent[] = [];

  for (const defaultEv of validDefaults) {
    const existing = saved.find((ev) => ev.id === defaultEv.id);
    if (existing) {
      updatedDefaults.push({
        ...defaultEv,
        ...existing,
        coverImage: existing.coverImage || defaultEv.coverImage,
        galleryImages:
          Array.isArray(existing.galleryImages) && existing.galleryImages.length > 0
            ? existing.galleryImages
            : defaultEv.galleryImages,
      });
    } else {
      updatedDefaults.push(defaultEv);
    }
  }

  return [...customEvents, ...updatedDefaults];
}

function mergeBlogs(saved: BlogPost[] | null, deletedIds: string[] = []): BlogPost[] {
  if (!saved || !Array.isArray(saved) || saved.length === 0) {
    return BLOG_DATA.filter((db) => !deletedIds.includes(db.id));
  }

  const customBlogs = saved.filter(
    (b) => !BLOG_DATA.some((db) => db.id === b.id) && !deletedIds.includes(b.id)
  );
  const updatedDefaults: BlogPost[] = [];

  for (const defaultBlog of BLOG_DATA) {
    if (deletedIds.includes(defaultBlog.id)) continue;
    const existing = saved.find((b) => b.id === defaultBlog.id);
    if (existing) {
      updatedDefaults.push({
        ...defaultBlog,
        ...existing,
        coverImage: existing.coverImage || defaultBlog.coverImage,
        galleryImages:
          Array.isArray(existing.galleryImages) && existing.galleryImages.length > 0
            ? existing.galleryImages
            : defaultBlog.galleryImages,
      });
    } else {
      updatedDefaults.push(defaultBlog);
    }
  }

  return [...customBlogs, ...updatedDefaults];
}

function mergePhotos(saved: PhotoItem[] | null, deletedIds: string[] = []): PhotoItem[] {
  if (!saved || !Array.isArray(saved) || saved.length === 0) {
    return PHOTOS_DATA.filter((dp) => !deletedIds.includes(dp.id));
  }

  const customPhotos = saved.filter(
    (p) => !PHOTOS_DATA.some((dp) => dp.id === p.id) && !deletedIds.includes(p.id)
  );
  const updatedDefaults: PhotoItem[] = [];

  for (const defaultPhoto of PHOTOS_DATA) {
    if (deletedIds.includes(defaultPhoto.id)) continue;
    const existing = saved.find((p) => p.id === defaultPhoto.id);
    if (existing) {
      updatedDefaults.push({
        ...defaultPhoto,
        ...existing,
        imageUrl: existing.imageUrl || defaultPhoto.imageUrl,
        isRealPhotoUploaded:
          Boolean(existing.imageUrl || defaultPhoto.imageUrl) || existing.isRealPhotoUploaded,
      });
    } else {
      updatedDefaults.push(defaultPhoto);
    }
  }

  return [...customPhotos, ...updatedDefaults];
}

function mergeStoreProducts(saved: StoreProduct[] | null, deletedIds: string[] = []): StoreProduct[] {
  const validDefaults = INITIAL_STORE_PRODUCTS.filter((sp) => !deletedIds.includes(sp.id));
  if (!saved || !Array.isArray(saved) || saved.length === 0) {
    return validDefaults;
  }

  const customProducts = saved.filter(
    (sp) => !INITIAL_STORE_PRODUCTS.some((dp) => dp.id === sp.id) && !deletedIds.includes(sp.id)
  );
  const updatedDefaults: StoreProduct[] = [];

  for (const defaultProduct of validDefaults) {
    const existing = saved.find((sp) => sp.id === defaultProduct.id);
    if (existing) {
      updatedDefaults.push({
        ...defaultProduct,
        ...existing,
        mainImage: existing.mainImage || defaultProduct.mainImage,
        galleryImages:
          Array.isArray(existing.galleryImages) && existing.galleryImages.length > 0
            ? existing.galleryImages
            : defaultProduct.galleryImages,
      });
    } else {
      updatedDefaults.push(defaultProduct);
    }
  }

  return [...customProducts, ...updatedDefaults];
}

interface DeletedIdsDoc {
  id: string;
  deletedPlaceIds?: string[];
  deletedFoodIds?: string[];
  deletedEventIds?: string[];
  deletedBlogIds?: string[];
  deletedPhotoIds?: string[];
}

export default function App() {
  const initialRoute = React.useMemo(() => parseRouteFromLocation(), []);
  const [currentPage, setCurrentPage] = useState<PageId>(initialRoute.page);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(() =>
    isUserAdminAuthenticated()
  );
  const [isCloudAuthConnected, setIsCloudAuthConnected] = useState<boolean>(() =>
    isCloudAdminConnected()
  );
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [cloudSynced, setCloudSynced] = useState<boolean>(false);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(() => getPendingSyncCount());
  const refreshPendingSyncCount = useCallback(() => {
    setPendingSyncCount(getPendingSyncCount());
  }, []);

  useEffect(() => {
    return subscribeSyncState(() => {
      setPendingSyncCount(getPendingSyncCount());
    });
  }, []);
  const [activePlaceId, setActivePlaceId] = useState<string | undefined>(
    initialRoute.page === 'places' ? initialRoute.itemId : undefined
  );
  const [activePhotoId, setActivePhotoId] = useState<string | undefined>(
    initialRoute.page === 'photography' ? initialRoute.itemId : undefined
  );
  const [activeFoodId, setActiveFoodId] = useState<string | undefined>(
    initialRoute.page === 'food' ? initialRoute.itemId : undefined
  );
  const [activeEventId, setActiveEventId] = useState<string | undefined>(
    initialRoute.page === 'events' ? initialRoute.itemId : undefined
  );
  const [activeBlogId, setActiveBlogId] = useState<string | undefined>(
    initialRoute.page === 'blog' ? initialRoute.itemId : undefined
  );
  const [activeProductId, setActiveProductId] = useState<string | undefined>(
    initialRoute.page === 'frame-store' ? initialRoute.itemId : undefined
  );
  const [activeQuizResultId, setActiveQuizResultId] = useState<string | undefined>(
    initialRoute.page === 'quiz' ? initialRoute.itemId : undefined
  );
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [deletedPlaceIds, setDeletedPlaceIds] = useState<string[]>(() => {
    const cached = readSyncCache<string[]>(DELETED_PLACES_KEY);
    return Array.isArray(cached) ? cached : BUNDLED_DELETED_IDS.places;
  });
  const [deletedFoodIds, setDeletedFoodIds] = useState<string[]>(() => {
    const cached = readSyncCache<string[]>(DELETED_FOODS_KEY);
    return Array.isArray(cached) ? cached : BUNDLED_DELETED_IDS.foods;
  });
  const [deletedEventIds, setDeletedEventIds] = useState<string[]>(() => {
    const cached = readSyncCache<string[]>(DELETED_EVENTS_KEY);
    return Array.isArray(cached) ? cached : BUNDLED_DELETED_IDS.events;
  });
  const [deletedBlogIds, setDeletedBlogIds] = useState<string[]>(() => {
    const cached = readSyncCache<string[]>(DELETED_BLOGS_KEY);
    return Array.isArray(cached) ? cached : BUNDLED_DELETED_IDS.blogs;
  });
  const [deletedPhotoIds, setDeletedPhotoIds] = useState<string[]>(() => {
    const cached = readSyncCache<string[]>(DELETED_PHOTOS_KEY);
    return Array.isArray(cached) ? cached : BUNDLED_DELETED_IDS.photos;
  });
  const [deletedStoreProductIds, setDeletedStoreProductIds] = useState<string[]>(() => {
    const cached = readSyncCache<string[]>(DELETED_STORE_PRODUCTS_KEY);
    return Array.isArray(cached) ? cached : [];
  });

  // Cloud snapshots held in refs for deterministic merge with deletedIds
  const cloudPlacesRef = useRef<Place[] | null>(null);
  const cloudFoodsRef = useRef<FoodItem[] | null>(null);
  const cloudEventsRef = useRef<LocalEvent[] | null>(null);
  const cloudBlogsRef = useRef<BlogPost[] | null>(null);
  const cloudPhotosRef = useRef<PhotoItem[] | null>(null);
  const deletedIdsRef = useRef({
    places: deletedPlaceIds,
    foods: deletedFoodIds,
    events: deletedEventIds,
    blogs: deletedBlogIds,
    photos: deletedPhotoIds,
    storeProducts: deletedStoreProductIds,
  });
  deletedIdsRef.current = {
    places: deletedPlaceIds,
    foods: deletedFoodIds,
    events: deletedEventIds,
    blogs: deletedBlogIds,
    photos: deletedPhotoIds,
    storeProducts: deletedStoreProductIds,
  };

  // Real Places State for CMS & Image Management
  const [places, setPlaces] = useState<Place[]>(() => {
    const cached = readSyncCache<Place[]>(PLACES_STORAGE_KEY, ['frame_of_chandpur_places']);
    const delCached = readSyncCache<string[]>(DELETED_PLACES_KEY);
    const delIds = Array.isArray(delCached) ? delCached : BUNDLED_DELETED_IDS.places;
    return mergePlaces(cached, delIds);
  });

  // Real Foods State for Food Manager & Public Website
  const [foods, setFoods] = useState<FoodItem[]>(() => {
    const cached = readSyncCache<FoodItem[]>(FOODS_STORAGE_KEY);
    const delCached = readSyncCache<string[]>(DELETED_FOODS_KEY);
    const delIds = Array.isArray(delCached) ? delCached : BUNDLED_DELETED_IDS.foods;
    return mergeFoods(cached, delIds);
  });

  // Real Events State for Events Page & Admin
  const [events, setEvents] = useState<LocalEvent[]>(() => {
    const cached = readSyncCache<LocalEvent[]>(EVENTS_STORAGE_KEY);
    const delCached = readSyncCache<string[]>(DELETED_EVENTS_KEY);
    const delIds = Array.isArray(delCached) ? delCached : BUNDLED_DELETED_IDS.events;
    return mergeEvents(cached, delIds);
  });

  // Real Blogs State for Blog Page & Admin
  const [blogs, setBlogs] = useState<BlogPost[]>(() => {
    const cached = readSyncCache<BlogPost[]>(BLOGS_STORAGE_KEY);
    const delCached = readSyncCache<string[]>(DELETED_BLOGS_KEY);
    const delIds = Array.isArray(delCached) ? delCached : BUNDLED_DELETED_IDS.blogs;
    return mergeBlogs(cached, delIds);
  });

  // Real Photos State for Photography & Visual Archive
  const [photos, setPhotos] = useState<PhotoItem[]>(() => {
    const cached = readSyncCache<PhotoItem[]>(PHOTOS_STORAGE_KEY);
    const delCached = readSyncCache<string[]>(DELETED_PHOTOS_KEY);
    const delIds = Array.isArray(delCached) ? delCached : BUNDLED_DELETED_IDS.photos;
    return mergePhotos(cached, delIds);
  });

  // Real Store Products State for Frame Store & Public E-commerce
  const [storeProducts, setStoreProducts] = useState<StoreProduct[]>(() => {
    const cached = readSyncCache<StoreProduct[]>(STORE_STORAGE_KEY);
    const delCached = readSyncCache<string[]>(DELETED_STORE_PRODUCTS_KEY);
    const delIds = Array.isArray(delCached) ? delCached : [];
    return mergeStoreProducts(cached, delIds);
  });

  // Real Customer Orders State for Frame Store & Admin Orders/Reports Panel
  const [storeOrders, setStoreOrders] = useState<StoreOrder[]>(() => {
    const cached = readSyncCache<StoreOrder[]>(ORDERS_STORAGE_KEY);
    return Array.isArray(cached) ? cached : [];
  });

  // Real Business Promotion Applications & Packages State
  const [businessApplications, setBusinessApplications] = useState<BusinessPromotionApplication[]>(() => {
    const cached = readSyncCache<BusinessPromotionApplication[]>(BUSINESS_APPS_STORAGE_KEY);
    return Array.isArray(cached) ? cached : [];
  });

  const [businessPackages, setBusinessPackages] = useState<BusinessPackage[]>(() => {
    const cached = readSyncCache<BusinessPackage[]>(BUSINESS_PACKAGES_STORAGE_KEY);
    return Array.isArray(cached) && cached.length > 0 ? cached : BUSINESS_PACKAGES;
  });

  // Quiz Menu Visibility Switch (Controlled from Admin Panel)
  const [quizMenuEnabled, setQuizMenuEnabled] = useState<boolean>(() => {
    const cached = readSyncCache<boolean | string>(QUIZ_MENU_KEY);
    if (cached === null) return BUNDLED_QUIZ_MENU_ENABLED;
    return cached === true || cached === 'true';
  });

  // Quiz Submissions State
  const [quizSubmissions, setQuizSubmissions] = useState<QuizSubmission[]>(() => {
    const cached = readSyncCache<QuizSubmission[]>(QUIZ_SUBMISSIONS_KEY);
    return Array.isArray(cached) ? cached : [];
  });

  // Editable Quiz Questions State
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>(() => {
    const cached = readSyncCache<QuizQuestion[]>(QUIZ_QUESTIONS_KEY);
    return Array.isArray(cached) && cached.length > 0 ? cached : CHANDPUR_QUIZ_QUESTIONS;
  });

  // Editable Quiz Config State
  const [quizConfig, setQuizConfig] = useState<QuizConfig>(() => {
    const cached = readSyncCache<QuizConfig>(QUIZ_CONFIG_KEY);
    return normalizeQuizConfigDefaults(cached || DEFAULT_QUIZ_CONFIG);
  });

  // Live Quiz Auto-Lottery State (Zero-PII winner records + 5/day counter)
  const [quizLotteryState, setQuizLotteryState] = useState<QuizLotteryState | null>(() => {
    const cached = readSyncCache<QuizLotteryState>(QUIZ_LOTTERY_KEY);
    return cached || null;
  });

  // Cloud Visitor Stats & Activity Log
  const [visitorStats, setVisitorStats] = useState<VisitorStats | null>(null);
  const [siteVisits, setSiteVisits] = useState<SiteVisit[]>([]);

  // Toast Notification state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastAction, setToastAction] = useState<(() => void) | null>(null);

  // Track if user mutated state before async IndexedDB hydration finishes
  const userMutatedRef = useRef<Record<string, boolean>>({});
  const stateRef = useRef({
    places,
    foods,
    events,
    blogs,
    photos,
    storeProducts,
    storeOrders,
    businessApplications,
    businessPackages,
    quizMenuEnabled,
    quizQuestions,
    quizConfig,
    quizLottery: quizLotteryState,
    quizSubmissions,
    deletedPlaceIds,
    deletedFoodIds,
    deletedEventIds,
    deletedBlogIds,
    deletedPhotoIds,
  });
  stateRef.current = {
    places,
    foods,
    events,
    blogs,
    photos,
    storeProducts,
    storeOrders,
    businessApplications,
    businessPackages,
    quizMenuEnabled,
    quizQuestions,
    quizConfig,
    quizLottery: quizLotteryState,
    quizSubmissions,
    deletedPlaceIds,
    deletedFoodIds,
    deletedEventIds,
    deletedBlogIds,
    deletedPhotoIds,
  };

  // Re-apply deletedIds and local pending edits over cloud collections cleanly
  const recomputeMergedCatalogs = useCallback(
    (delOverride?: {
      places: string[];
      foods: string[];
      events: string[];
      blogs: string[];
      photos: string[];
    }) => {
      const del = delOverride || deletedIdsRef.current;
      if (cloudPlacesRef.current) {
        const pendingMerged = mergeCollectionWithPending(
          COLLECTIONS.places,
          cloudPlacesRef.current,
          stateRef.current.places,
          del.places
        );
        const merged = mergePlaces(pendingMerged, del.places);
        setPlaces(merged);
        void persistData(PLACES_STORAGE_KEY, merged);
      }
      if (cloudFoodsRef.current) {
        const pendingMerged = mergeCollectionWithPending(
          COLLECTIONS.foods,
          cloudFoodsRef.current,
          stateRef.current.foods,
          del.foods
        );
        const merged = mergeFoods(pendingMerged, del.foods);
        setFoods(merged);
        void persistData(FOODS_STORAGE_KEY, merged);
      }
      if (cloudEventsRef.current) {
        const pendingMerged = mergeCollectionWithPending(
          COLLECTIONS.events,
          cloudEventsRef.current,
          stateRef.current.events,
          del.events
        );
        const merged = mergeEvents(pendingMerged, del.events);
        setEvents(merged);
        void persistData(EVENTS_STORAGE_KEY, merged);
      }
      if (cloudBlogsRef.current) {
        const pendingMerged = mergeCollectionWithPending(
          COLLECTIONS.blogs,
          cloudBlogsRef.current,
          stateRef.current.blogs,
          del.blogs
        );
        const merged = mergeBlogs(pendingMerged, del.blogs);
        setBlogs(merged);
        void persistData(BLOGS_STORAGE_KEY, merged);
      }
      if (cloudPhotosRef.current) {
        const pendingMerged = mergeCollectionWithPending(
          COLLECTIONS.photos,
          cloudPhotosRef.current,
          stateRef.current.photos,
          del.photos
        );
        const merged = mergePhotos(pendingMerged, del.photos);
        setPhotos(merged);
        void persistData(PHOTOS_STORAGE_KEY, merged);
      }
    },
    []
  );

  // Hydrate offline cache from IndexedDB on mount first (fast first paint)
  useEffect(() => {
    let active = true;

    async function hydrateFromDb() {
      const [
        dbDeletedPlaces,
        dbDeletedFoods,
        dbDeletedEvents,
        dbDeletedBlogs,
        dbDeletedPhotos,
        dbPlaces,
        dbFoods,
        dbEvents,
        dbBlogs,
        dbPhotos,
        dbStore,
        dbOrders,
        dbBusinessApps,
        dbBusinessPkgs,
        dbQuizMenu,
        dbQuizSubs,
        dbQuizQuestions,
        dbQuizConfig,
        dbQuizLottery,
      ] = await Promise.all([
        loadPersistedData<string[]>(DELETED_PLACES_KEY),
        loadPersistedData<string[]>(DELETED_FOODS_KEY),
        loadPersistedData<string[]>(DELETED_EVENTS_KEY),
        loadPersistedData<string[]>(DELETED_BLOGS_KEY),
        loadPersistedData<string[]>(DELETED_PHOTOS_KEY),
        loadPersistedData<Place[]>(PLACES_STORAGE_KEY, ['frame_of_chandpur_places']),
        loadPersistedData<FoodItem[]>(FOODS_STORAGE_KEY),
        loadPersistedData<LocalEvent[]>(EVENTS_STORAGE_KEY),
        loadPersistedData<BlogPost[]>(BLOGS_STORAGE_KEY),
        loadPersistedData<PhotoItem[]>(PHOTOS_STORAGE_KEY),
        loadPersistedData<StoreProduct[]>(STORE_STORAGE_KEY),
        loadPersistedData<StoreOrder[]>(ORDERS_STORAGE_KEY),
        loadPersistedData<BusinessPromotionApplication[]>(BUSINESS_APPS_STORAGE_KEY),
        loadPersistedData<BusinessPackage[]>(BUSINESS_PACKAGES_STORAGE_KEY),
        loadPersistedData<boolean | string>(QUIZ_MENU_KEY),
        loadPersistedData<QuizSubmission[]>(QUIZ_SUBMISSIONS_KEY),
        loadPersistedData<QuizQuestion[]>(QUIZ_QUESTIONS_KEY),
        loadPersistedData<QuizConfig>(QUIZ_CONFIG_KEY),
        loadPersistedData<QuizLotteryState>(QUIZ_LOTTERY_KEY),
      ]);

      if (!active) return;

      const resolvedDelPlaces = Array.isArray(dbDeletedPlaces) ? dbDeletedPlaces : BUNDLED_DELETED_IDS.places;
      const resolvedDelFoods = Array.isArray(dbDeletedFoods) ? dbDeletedFoods : BUNDLED_DELETED_IDS.foods;
      const resolvedDelEvents = Array.isArray(dbDeletedEvents) ? dbDeletedEvents : BUNDLED_DELETED_IDS.events;
      const resolvedDelBlogs = Array.isArray(dbDeletedBlogs) ? dbDeletedBlogs : BUNDLED_DELETED_IDS.blogs;
      const resolvedDelPhotos = Array.isArray(dbDeletedPhotos) ? dbDeletedPhotos : BUNDLED_DELETED_IDS.photos;
      const dbDeletedStore = await loadPersistedData<string[]>(DELETED_STORE_PRODUCTS_KEY);
      if (!active) return;
      const resolvedDelStore = Array.isArray(dbDeletedStore) ? dbDeletedStore : [];

      if (dbDeletedPlaces && !userMutatedRef.current.places && !cloudPlacesRef.current) {
        setDeletedPlaceIds(resolvedDelPlaces);
      }
      if (dbDeletedFoods && !userMutatedRef.current.foods && !cloudFoodsRef.current) {
        setDeletedFoodIds(resolvedDelFoods);
      }
      if (dbDeletedEvents && !userMutatedRef.current.events && !cloudEventsRef.current) {
        setDeletedEventIds(resolvedDelEvents);
      }
      if (dbDeletedBlogs && !userMutatedRef.current.blogs && !cloudBlogsRef.current) {
        setDeletedBlogIds(resolvedDelBlogs);
      }
      if (dbDeletedPhotos && !userMutatedRef.current.photos && !cloudPhotosRef.current) {
        setDeletedPhotoIds(resolvedDelPhotos);
      }
      if (dbDeletedStore && !userMutatedRef.current.store) {
        setDeletedStoreProductIds(resolvedDelStore);
      }
      if (dbPlaces && !userMutatedRef.current.places && !cloudPlacesRef.current) {
        setPlaces(mergePlaces(dbPlaces, resolvedDelPlaces));
      }
      if (dbFoods && !userMutatedRef.current.foods && !cloudFoodsRef.current) {
        setFoods(mergeFoods(dbFoods, resolvedDelFoods));
      }
      if (dbEvents && !userMutatedRef.current.events && !cloudEventsRef.current) {
        setEvents(mergeEvents(dbEvents, resolvedDelEvents));
      }
      if (dbBlogs && !userMutatedRef.current.blogs && !cloudBlogsRef.current) {
        setBlogs(mergeBlogs(dbBlogs, resolvedDelBlogs));
      }
      if (dbPhotos && Array.isArray(dbPhotos) && !userMutatedRef.current.photos && !cloudPhotosRef.current) {
        setPhotos(mergePhotos(dbPhotos, resolvedDelPhotos));
      }
      if (dbStore && Array.isArray(dbStore) && !userMutatedRef.current.store) {
        setStoreProducts(mergeStoreProducts(dbStore, resolvedDelStore));
      }
      if (dbOrders && Array.isArray(dbOrders) && !userMutatedRef.current.orders) {
        setStoreOrders((prev) => (prev.length > 0 ? prev : dbOrders));
      }
      if (dbBusinessApps && Array.isArray(dbBusinessApps) && !userMutatedRef.current.businessApps) {
        setBusinessApplications((prev) => (prev.length > 0 ? prev : dbBusinessApps));
      }
      if (dbBusinessPkgs && Array.isArray(dbBusinessPkgs) && dbBusinessPkgs.length > 0 && !userMutatedRef.current.businessPkgs) {
        setBusinessPackages(dbBusinessPkgs);
      }
      if (dbQuizMenu !== null && !userMutatedRef.current.quizMenu) {
        setQuizMenuEnabled(dbQuizMenu === true || dbQuizMenu === 'true');
      }
      if (dbQuizSubs && Array.isArray(dbQuizSubs) && !userMutatedRef.current.quizSubs) {
        setQuizSubmissions((prev) => (prev.length > 0 ? prev : dbQuizSubs));
      }
      if (dbQuizQuestions && Array.isArray(dbQuizQuestions) && dbQuizQuestions.length > 0 && !userMutatedRef.current.quizQuestions) {
        setQuizQuestions(dbQuizQuestions);
      }
      if (dbQuizConfig && !userMutatedRef.current.quizConfig) {
        const normalizedCfg = normalizeQuizConfigDefaults(dbQuizConfig);
        setQuizConfig(normalizedCfg);
        void persistData(QUIZ_CONFIG_KEY, normalizedCfg);
      }
      if (dbQuizLottery && !userMutatedRef.current.quizLottery) {
        setQuizLotteryState(dbQuizLottery);
      }
    }

    void hydrateFromDb();
    return () => {
      active = false;
    };
  }, []);

  const recomputeMergedCatalogsRef = useRef(recomputeMergedCatalogs);
  useEffect(() => {
    recomputeMergedCatalogsRef.current = recomputeMergedCatalogs;
  }, [recomputeMergedCatalogs]);

  // Cloud Firestore real-time subscriptions (Public collections + Visitor Stats) & Visitor Session Recording
  useEffect(() => {
    void recordCloudVisitorSession();

    const unsubs: Array<() => void> = [];

    unsubs.push(
      subscribeToDoc<VisitorStats & Record<string, unknown>>(
        COLLECTIONS.visitorStats,
        'global',
        (stats) => {
          if (stats) {
            setVisitorStats({
              totalVisits: Number(stats.totalVisits) || 0,
              todayVisits: Number(stats.todayVisits) || 0,
              todayDate: String(stats.todayDate || new Date().toISOString().slice(0, 10)),
              updatedAt: String(stats.updatedAt || ''),
            });
          }
          setCloudSynced(true);
        }
      )
    );

    unsubs.push(
      subscribeToDoc<DeletedIdsDoc & Record<string, unknown>>(
        COLLECTIONS.siteSettings,
        'deleted_ids',
        (docData) => {
          if (!docData) return;
          const pendingQ = getPendingQueue();
          const hasPendingDeleted =
            pendingQ.settingsDirty ||
            (pendingQ.upserts[COLLECTIONS.siteSettings] || []).includes('deleted_ids');

          const cloudPlacesDel = Array.isArray(docData.deletedPlaceIds) ? docData.deletedPlaceIds : [];
          const cloudFoodsDel = Array.isArray(docData.deletedFoodIds) ? docData.deletedFoodIds : [];
          const cloudEventsDel = Array.isArray(docData.deletedEventIds) ? docData.deletedEventIds : [];
          const cloudBlogsDel = Array.isArray(docData.deletedBlogIds) ? docData.deletedBlogIds : [];
          const cloudPhotosDel = Array.isArray(docData.deletedPhotoIds) ? docData.deletedPhotoIds : [];

          const nextPlaces = hasPendingDeleted
            ? Array.from(new Set([...cloudPlacesDel, ...deletedIdsRef.current.places]))
            : cloudPlacesDel;
          const nextFoods = hasPendingDeleted
            ? Array.from(new Set([...cloudFoodsDel, ...deletedIdsRef.current.foods]))
            : cloudFoodsDel;
          const nextEvents = hasPendingDeleted
            ? Array.from(new Set([...cloudEventsDel, ...deletedIdsRef.current.events]))
            : cloudEventsDel;
          const nextBlogs = hasPendingDeleted
            ? Array.from(new Set([...cloudBlogsDel, ...deletedIdsRef.current.blogs]))
            : cloudBlogsDel;
          const nextPhotos = hasPendingDeleted
            ? Array.from(new Set([...cloudPhotosDel, ...deletedIdsRef.current.photos]))
            : cloudPhotosDel;

          setDeletedPlaceIds(nextPlaces);
          setDeletedFoodIds(nextFoods);
          setDeletedEventIds(nextEvents);
          setDeletedBlogIds(nextBlogs);
          setDeletedPhotoIds(nextPhotos);

          void persistData(DELETED_PLACES_KEY, nextPlaces);
          void persistData(DELETED_FOODS_KEY, nextFoods);
          void persistData(DELETED_EVENTS_KEY, nextEvents);
          void persistData(DELETED_BLOGS_KEY, nextBlogs);
          void persistData(DELETED_PHOTOS_KEY, nextPhotos);

          recomputeMergedCatalogsRef.current({
            places: nextPlaces,
            foods: nextFoods,
            events: nextEvents,
            blogs: nextBlogs,
            photos: nextPhotos,
          });
        }
      )
    );

    unsubs.push(
      subscribeToDoc<{ quizMenuEnabled?: boolean } & Record<string, unknown>>(
        COLLECTIONS.siteSettings,
        'quiz_menu',
        (docData) => {
          const pendingSettings = getPendingQueue().upserts[COLLECTIONS.siteSettings] || [];
          if (pendingSettings.includes('quiz_menu')) return;
          if (docData && typeof docData.quizMenuEnabled === 'boolean') {
            setQuizMenuEnabled(docData.quizMenuEnabled);
            void persistData(QUIZ_MENU_KEY, docData.quizMenuEnabled);
          }
        }
      )
    );

    unsubs.push(
      subscribeToDoc<{ quizConfig?: QuizConfig } & Record<string, unknown>>(
        COLLECTIONS.siteSettings,
        'quiz_config',
        (docData) => {
          const pendingSettings = getPendingQueue().upserts[COLLECTIONS.siteSettings] || [];
          if (pendingSettings.includes('quiz_config')) return;
          if (docData?.quizConfig) {
            const migrated = normalizeQuizConfigDefaults(docData.quizConfig);
            setQuizConfig(migrated);
            void persistData(QUIZ_CONFIG_KEY, migrated);
            // If cloud still held legacy copy and Admin is signed in, sync migrated copy once
            if (
              migrated.title !== docData.quizConfig.title ||
              migrated.subtitle !== docData.quizConfig.subtitle
            ) {
              void saveQuizConfigSetting(migrated).catch(() => {});
            }
          }
        }
      )
    );

    unsubs.push(
      subscribeToDoc<{ quizLottery?: QuizLotteryState } & Record<string, unknown>>(
        COLLECTIONS.siteSettings,
        'quiz_lottery',
        (docData) => {
          const pendingSettings = getPendingQueue().upserts[COLLECTIONS.siteSettings] || [];
          if (pendingSettings.includes('quiz_lottery')) return;
          if (docData?.quizLottery) {
            setQuizLotteryState(docData.quizLottery);
            void persistData(QUIZ_LOTTERY_KEY, docData.quizLottery);
          }
        }
      )
    );

    unsubs.push(
      subscribeToCollection<Place & Record<string, unknown>>(COLLECTIONS.places, (items) => {
        cloudPlacesRef.current = items;
        const pq = getPendingQueue();
        const hasPending =
          (pq.upserts[COLLECTIONS.places]?.length || 0) > 0 ||
          (pq.deletes[COLLECTIONS.places]?.length || 0) > 0;
        if (items.length > 0 || deletedIdsRef.current.places.length > 0 || hasPending) {
          const pendingMerged = mergeCollectionWithPending(
            COLLECTIONS.places,
            items,
            stateRef.current.places,
            deletedIdsRef.current.places
          );
          const merged = mergePlaces(pendingMerged, deletedIdsRef.current.places);
          setPlaces(merged);
          void persistData(PLACES_STORAGE_KEY, merged);
        }
      })
    );

    unsubs.push(
      subscribeToCollection<FoodItem & Record<string, unknown>>(COLLECTIONS.foods, (items) => {
        cloudFoodsRef.current = items;
        const pq = getPendingQueue();
        const hasPending =
          (pq.upserts[COLLECTIONS.foods]?.length || 0) > 0 ||
          (pq.deletes[COLLECTIONS.foods]?.length || 0) > 0;
        if (items.length > 0 || deletedIdsRef.current.foods.length > 0 || hasPending) {
          const pendingMerged = mergeCollectionWithPending(
            COLLECTIONS.foods,
            items,
            stateRef.current.foods,
            deletedIdsRef.current.foods
          );
          const merged = mergeFoods(pendingMerged, deletedIdsRef.current.foods);
          setFoods(merged);
          void persistData(FOODS_STORAGE_KEY, merged);
        }
      })
    );

    unsubs.push(
      subscribeToCollection<LocalEvent & Record<string, unknown>>(COLLECTIONS.events, (items) => {
        cloudEventsRef.current = items;
        const pq = getPendingQueue();
        const hasPending =
          (pq.upserts[COLLECTIONS.events]?.length || 0) > 0 ||
          (pq.deletes[COLLECTIONS.events]?.length || 0) > 0;
        if (items.length > 0 || deletedIdsRef.current.events.length > 0 || hasPending) {
          const pendingMerged = mergeCollectionWithPending(
            COLLECTIONS.events,
            items,
            stateRef.current.events,
            deletedIdsRef.current.events
          );
          const merged = mergeEvents(pendingMerged, deletedIdsRef.current.events);
          setEvents(merged);
          void persistData(EVENTS_STORAGE_KEY, merged);
        } else {
          const filteredLocal = mergeEvents(stateRef.current.events, deletedIdsRef.current.events);
          if (filteredLocal.length !== stateRef.current.events.length) {
            setEvents(filteredLocal);
            void persistData(EVENTS_STORAGE_KEY, filteredLocal);
          }
        }
      })
    );

    unsubs.push(
      subscribeToCollection<BlogPost & Record<string, unknown>>(COLLECTIONS.blogs, (items) => {
        cloudBlogsRef.current = items;
        const pq = getPendingQueue();
        const hasPending =
          (pq.upserts[COLLECTIONS.blogs]?.length || 0) > 0 ||
          (pq.deletes[COLLECTIONS.blogs]?.length || 0) > 0;
        if (items.length > 0 || deletedIdsRef.current.blogs.length > 0 || hasPending) {
          const pendingMerged = mergeCollectionWithPending(
            COLLECTIONS.blogs,
            items,
            stateRef.current.blogs,
            deletedIdsRef.current.blogs
          );
          const merged = mergeBlogs(pendingMerged, deletedIdsRef.current.blogs);
          setBlogs(merged);
          void persistData(BLOGS_STORAGE_KEY, merged);
        }
      })
    );

    unsubs.push(
      subscribeToCollection<PhotoItem & Record<string, unknown>>(COLLECTIONS.photos, (items) => {
        cloudPhotosRef.current = items;
        const pq = getPendingQueue();
        const hasPending =
          (pq.upserts[COLLECTIONS.photos]?.length || 0) > 0 ||
          (pq.deletes[COLLECTIONS.photos]?.length || 0) > 0;
        if (items.length > 0 || deletedIdsRef.current.photos.length > 0 || hasPending) {
          const pendingMerged = mergeCollectionWithPending(
            COLLECTIONS.photos,
            items,
            stateRef.current.photos,
            deletedIdsRef.current.photos
          );
          const merged = mergePhotos(pendingMerged, deletedIdsRef.current.photos);
          setPhotos(merged);
          void persistData(PHOTOS_STORAGE_KEY, merged);
        }
      })
    );

    unsubs.push(
      subscribeToCollection<StoreProduct & Record<string, unknown>>(COLLECTIONS.storeProducts, (items) => {
        const pq = getPendingQueue();
        const hasPending =
          (pq.upserts[COLLECTIONS.storeProducts]?.length || 0) > 0 ||
          (pq.deletes[COLLECTIONS.storeProducts]?.length || 0) > 0;
        if (items.length > 0 || deletedIdsRef.current.storeProducts.length > 0 || hasPending) {
          const pendingMerged = mergeCollectionWithPending(
            COLLECTIONS.storeProducts,
            items,
            stateRef.current.storeProducts,
            deletedIdsRef.current.storeProducts
          );
          const merged = mergeStoreProducts(pendingMerged, deletedIdsRef.current.storeProducts);
          setStoreProducts(merged);
          void persistData(STORE_STORAGE_KEY, merged);
        }
      })
    );

    unsubs.push(
      subscribeToCollection<BusinessPackage & Record<string, unknown>>(COLLECTIONS.businessPackages, (items) => {
        const pq = getPendingQueue();
        const hasPending = (pq.upserts[COLLECTIONS.businessPackages]?.length || 0) > 0;
        if (items.length > 0 || hasPending) {
          const merged = mergeCollectionWithPending(
            COLLECTIONS.businessPackages,
            items,
            stateRef.current.businessPackages
          );
          setBusinessPackages(merged);
          void persistData(BUSINESS_PACKAGES_STORAGE_KEY, merged);
        }
      })
    );

    unsubs.push(
      subscribeToCollection<QuizQuestion & Record<string, unknown>>(COLLECTIONS.quizQuestions, (items) => {
        const pq = getPendingQueue();
        const hasPending = (pq.upserts[COLLECTIONS.quizQuestions]?.length || 0) > 0;
        if (items.length > 0 || hasPending) {
          const merged = mergeCollectionWithPending(
            COLLECTIONS.quizQuestions,
            items,
            stateRef.current.quizQuestions
          );
          const sorted = [...merged].sort((a, b) => Number(a.id) - Number(b.id));
          setQuizQuestions(sorted);
          void persistData(QUIZ_QUESTIONS_KEY, sorted);
        }
      })
    );

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, []);

  // Firebase Auth listener & Admin-only PII listeners (Orders, Business Applications, Quiz Submissions, Visitor Logs)
  useEffect(() => {
    let adminUnsubs: Array<() => void> = [];
    let syncedOnceForSession = false;

    const cleanupAdminListeners = () => {
      adminUnsubs.forEach((u) => u());
      adminUnsubs = [];
    };

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      cleanupAdminListeners();

      if (user && isAuthorizedAdminEmail(user.email, user.emailVerified)) {
        setIsCloudAuthConnected(true);
        setIsAdminAuthenticated(true);
        setAdminEmail(user.email || ADMIN_EMAIL);
        setAdminAuthenticatedSession(true);
        await ensureAdminUserRecord();
        void ensureVisitorBaselineCloud();

        // Sync pending local changes cleanly when Admin authenticates
        if (!syncedOnceForSession && getPendingSyncCount() > 0) {
          syncedOnceForSession = true;
          try {
            await syncLocalWorkspaceToCloud(stateRef.current);
          } catch {
            // Non-blocking sync
          } finally {
            refreshPendingSyncCount();
          }
        }

        adminUnsubs.push(
          subscribeToCollection<StoreOrder & Record<string, unknown>>(
            COLLECTIONS.storeOrders,
            (orders) => {
              setStoreOrders(orders);
              void persistData(ORDERS_STORAGE_KEY, orders);
            },
            'createdAt'
          )
        );

        adminUnsubs.push(
          subscribeToCollection<BusinessPromotionApplication & Record<string, unknown>>(
            COLLECTIONS.businessApplications,
            (apps) => {
              setBusinessApplications(apps);
              void persistData(BUSINESS_APPS_STORAGE_KEY, apps);
            },
            'submittedAt'
          )
        );

        adminUnsubs.push(
          subscribeToCollection<QuizSubmission & Record<string, unknown>>(
            COLLECTIONS.quizSubmissions,
            (subs) => {
              setQuizSubmissions(subs);
              void persistData(QUIZ_SUBMISSIONS_KEY, subs);
            },
            'submittedAt'
          )
        );

        adminUnsubs.push(
          subscribeToCollection<SiteVisit & Record<string, unknown>>(
            COLLECTIONS.siteVisits,
            (visits) => {
              setSiteVisits(visits);
            },
            'createdAt',
            50
          )
        );
      } else {
        setIsCloudAuthConnected(false);
        setAdminEmail(null);
        setIsAdminAuthenticated(isUserAdminAuthenticated());
      }
    });

    return () => {
      cleanupAdminListeners();
      unsubAuth();
    };
  }, []);

  // Auto-record every page visit to Firestore site_visits
  useEffect(() => {
    void recordCloudPageVisit(currentPage);
  }, [currentPage]);

  const selectedPlace = React.useMemo(
    () => (activePlaceId ? places.find((p) => p.id === activePlaceId) || null : null),
    [activePlaceId, places]
  );

  // Sync browser Back / Forward navigation (popstate)
  useEffect(() => {
    const handlePopState = () => {
      const parsed = parseRouteFromLocation();
      setCurrentPage(parsed.page);
      setActivePlaceId(parsed.page === 'places' ? parsed.itemId : undefined);
      setActiveFoodId(parsed.page === 'food' ? parsed.itemId : undefined);
      setActiveEventId(parsed.page === 'events' ? parsed.itemId : undefined);
      setActiveBlogId(parsed.page === 'blog' ? parsed.itemId : undefined);
      setActivePhotoId(parsed.page === 'photography' ? parsed.itemId : undefined);
      setActiveProductId(parsed.page === 'frame-store' ? parsed.itemId : undefined);
      setActiveQuizResultId(parsed.page === 'quiz' ? parsed.itemId : undefined);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Dynamically update document title, canonical URL, and OpenGraph/Twitter meta tags for every page & post
  useEffect(() => {
    const baseSectionMeta = resolveSeoMetaFromUrl(buildFullShareUrl(currentPage));
    let title = baseSectionMeta.title;
    let description = baseSectionMeta.description;
    let url = buildFullShareUrl(currentPage);
    let image = baseSectionMeta.imagePath;
    let imageAlt = baseSectionMeta.imageAlt;
    let type: 'website' | 'article' = baseSectionMeta.ogType;

    if (selectedPlace) {
      title = `${selectedPlace.titleBn} • ফ্রেম অব চাঁদপুর`;
      description =
        cleanMetaText(selectedPlace.tagline || selectedPlace.description) ||
        baseSectionMeta.description;
      url = buildFullShareUrl('places', selectedPlace.id);
      image = resolveItemOgImagePath(
        selectedPlace.id,
        selectedPlace.coverImage?.url
      );
      imageAlt = `${selectedPlace.titleBn} • ${selectedPlace.upazilaNameBn || 'চাঁদপুর'}`;
      type = 'article';
    } else if (currentPage === 'food' && activeFoodId) {
      const food = foods.find((f) => f.id === activeFoodId);
      if (food) {
        title = `${food.titleBn} • চাঁদপুরের বিখ্যাত খাবার`;
        description = cleanMetaText(food.description) || baseSectionMeta.description;
        url = buildFullShareUrl('food', food.id);
        image = resolveItemOgImagePath(food.id, food.image);
        imageAlt = `${food.titleBn} • ফ্রেম অব চাঁদপুর`;
        type = 'article';
      }
    } else if (currentPage === 'events' && activeEventId) {
      const ev = events.find((item) => item.id === activeEventId);
      if (ev) {
        title = `${ev.titleBn} • ইভেন্ট'স • ফ্রেম অব চাঁদপুর`;
        description = cleanMetaText(ev.description) || baseSectionMeta.description;
        url = buildFullShareUrl('events', ev.id);
        image = resolveItemOgImagePath(ev.id, ev.coverImage);
        imageAlt = `${ev.titleBn} • ফ্রেম অব চাঁদপুর`;
        type = 'article';
      }
    } else if (currentPage === 'blog' && activeBlogId) {
      const post = blogs.find((item) => item.id === activeBlogId);
      if (post) {
        title = `${post.titleBn} • ব্লগ • ফ্রেম অব চাঁদপুর`;
        description =
          cleanMetaText(post.excerpt || post.content?.[0]) ||
          baseSectionMeta.description;
        url = buildFullShareUrl('blog', post.id);
        image = resolveItemOgImagePath(post.id, post.coverImage);
        imageAlt = `${post.titleBn} • ফ্রেম অব চাঁদপুর`;
        type = 'article';
      }
    } else if (currentPage === 'photography' && activePhotoId) {
      const photo = photos.find((p) => p.id === activePhotoId);
      if (photo) {
        title = `${photo.titleBn} • ফটোগ্রাফি আর্কাইভ`;
        description = cleanMetaText(
          `ছবি: ${photo.photographer} | স্থান: ${photo.location || 'চাঁদপুর'}`
        );
        url = buildFullShareUrl('photography', photo.id);
        image = resolveItemOgImagePath(photo.id, photo.imageUrl);
        imageAlt = `${photo.titleBn} • ফ্রেম অব চাঁদপুর`;
        type = 'article';
      }
    } else if (currentPage === 'frame-store' && activeProductId) {
      const product = storeProducts.find((p) => p.id === activeProductId);
      if (product) {
        title = `${product.titleBn} • Frame Store`;
        description =
          cleanMetaText(product.tagline || product.description) ||
          baseSectionMeta.description;
        url = buildFullShareUrl('frame-store', product.id);
        image = resolveItemOgImagePath(product.id, product.mainImage);
        imageAlt = `${product.titleBn} • Frame Store`;
        type = 'article';
      }
    } else if (currentPage === 'quiz' && activeQuizResultId) {
      const resultSub = quizSubmissions.find((s) => s.id === activeQuizResultId);
      title = resultSub
        ? `${resultSub.fullName} — কুইজ রেজাল্ট কার্ড • ফ্রেম অব চাঁদপুর`
        : 'কুইজ ফলাফল ও উত্তরপত্র কার্ড • ফ্রেম অব চাঁদপুর';
      description = resultSub
        ? `${resultSub.fullName} (${resultSub.profession}) — প্রাপ্ত নম্বর: ${resultSub.score}/${resultSub.totalQuestions}`
        : 'মহান বিজয় দিবস উপলক্ষ্যে ফ্রেম অব চাঁদপুর আয়োজিত চাঁদপুর বিষয়ক কুইজের ব্যক্তিগত ফলাফল ও ৪:৫ উত্তরপত্র কার্ড।';
      url = buildFullShareUrl('quiz', activeQuizResultId);
      type = 'article';
    }

    syncPageMeta({ title, description, url, image, imageAlt, type });
  }, [currentPage, selectedPlace, activeFoodId, activeEventId, activeBlogId, activePhotoId, activeProductId, activeQuizResultId, foods, events, blogs, photos, storeProducts, quizSubmissions]);

  // Navigate to page (and optional itemId) while pushing unique shareable URL
  const navigateTo = (page: PageId, itemId?: string) => {
    const targetPage =
      (page as string) === 'stories'
        ? 'home'
        : page;

    setCurrentPage(targetPage);
    setActivePlaceId(targetPage === 'places' && itemId ? itemId : undefined);
    setActivePhotoId(targetPage === 'photography' && itemId ? itemId : undefined);
    setActiveFoodId(targetPage === 'food' && itemId ? itemId : undefined);
    setActiveEventId(targetPage === 'events' && itemId ? itemId : undefined);
    setActiveBlogId(targetPage === 'blog' && itemId ? itemId : undefined);
    setActiveProductId(targetPage === 'frame-store' && itemId ? itemId : undefined);
    setActiveQuizResultId(targetPage === 'quiz' && itemId ? itemId : undefined);

    pushAppRoute(targetPage, itemId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPlace = (place: Place) => {
    setActivePlaceId(place.id);
    pushAppRoute('places', place.id);
  };

  const handleClosePlace = () => {
    setActivePlaceId(undefined);
    pushAppRoute(currentPage === 'places' ? 'places' : currentPage);
  };

  const handleSelectFoodRoute = (foodId?: string) => {
    setActiveFoodId(foodId);
    pushAppRoute('food', foodId);
  };

  const handleSelectEventRoute = (eventId?: string) => {
    setActiveEventId(eventId);
    pushAppRoute('events', eventId);
  };

  const handleSelectBlogRoute = (blogId?: string) => {
    setActiveBlogId(blogId);
    pushAppRoute('blog', blogId);
  };

  const handleSelectPhotoRoute = (photoId?: string) => {
    setActivePhotoId(photoId);
    pushAppRoute('photography', photoId);
  };

  const handleSelectProductRoute = (productId?: string) => {
    setActiveProductId(productId);
    pushAppRoute('frame-store', productId);
  };

  const handleSelectQuizResultRoute = (resultId?: string) => {
    setActiveQuizResultId(resultId);
    pushAppRoute('quiz', resultId);
  };

  const persistDeletedIdsToCloud = (overrides: Partial<{
    deletedPlaceIds: string[];
    deletedFoodIds: string[];
    deletedEventIds: string[];
    deletedBlogIds: string[];
    deletedPhotoIds: string[];
  }>) => {
    const payload = {
      deletedPlaceIds: overrides.deletedPlaceIds ?? deletedPlaceIds,
      deletedFoodIds: overrides.deletedFoodIds ?? deletedFoodIds,
      deletedEventIds: overrides.deletedEventIds ?? deletedEventIds,
      deletedBlogIds: overrides.deletedBlogIds ?? deletedBlogIds,
      deletedPhotoIds: overrides.deletedPhotoIds ?? deletedPhotoIds,
    };
    void saveDeletedIdsSetting(payload)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();
  };

  // CMS Handlers (auto-save immediately to Cloud Firestore + IndexedDB)
  const handleSavePlace = (savedPlace: Place) => {
    userMutatedRef.current.places = true;
    const docId = sanitizeDocId(savedPlace.id);
    const normalizedPlace = { ...savedPlace, id: docId };

    setPlaces((prev) => {
      const exists = prev.some((p) => p.id === normalizedPlace.id);
      const updated = exists
        ? prev.map((p) => (p.id === normalizedPlace.id ? normalizedPlace : p))
        : [normalizedPlace, ...prev];
      void persistData(PLACES_STORAGE_KEY, updated);
      return updated;
    });

    if (deletedPlaceIds.includes(docId)) {
      const nextDel = deletedPlaceIds.filter((id) => id !== docId);
      setDeletedPlaceIds(nextDel);
      void persistData(DELETED_PLACES_KEY, nextDel);
      persistDeletedIdsToCloud({ deletedPlaceIds: nextDel });
    }

    void upsertCloudDoc(COLLECTIONS.places, docId, normalizedPlace as unknown as Record<string, unknown>)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();
    setToastMessage(`"${savedPlace.titleBn}" তথ্য ও ছবি অটো-সেভ হয়েছে!`);
  };

  const handleDeletePlace = (id: string) => {
    userMutatedRef.current.places = true;
    const docId = sanitizeDocId(id);
    setPlaces((prev) => {
      const updated = prev.filter((p) => p.id !== id && p.id !== docId);
      void persistData(PLACES_STORAGE_KEY, updated);
      return updated;
    });

    const nextDel = deletedPlaceIds.includes(docId) ? deletedPlaceIds : [...deletedPlaceIds, docId];
    setDeletedPlaceIds(nextDel);
    void persistData(DELETED_PLACES_KEY, nextDel);
    persistDeletedIdsToCloud({ deletedPlaceIds: nextDel });
    void deleteCloudDoc(COLLECTIONS.places, docId)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();

    if (activePlaceId === id) {
      handleClosePlace();
    }

    setToastMessage('স্থানটি ওয়েবসাইট থেকে মুছে ফেলা হয়েছে।');
  };

  const handleTogglePublish = (id: string) => {
    userMutatedRef.current.places = true;
    const target = stateRef.current.places.find((p) => p.id === id);
    if (!target) return;
    const toggled: Place = { ...target, published: !target.published };
    setPlaces((prev) => {
      const updated = prev.map((p) => (p.id === id ? toggled : p));
      void persistData(PLACES_STORAGE_KEY, updated);
      return updated;
    });
    void upsertCloudDoc(COLLECTIONS.places, toggled.id, toggled as unknown as Record<string, unknown>)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();
  };

  const handleToggleFeatured = (id: string) => {
    userMutatedRef.current.places = true;
    const target = stateRef.current.places.find((p) => p.id === id);
    if (!target) return;
    const toggled: Place = { ...target, featured: !target.featured };
    setPlaces((prev) => {
      const updated = prev.map((p) => (p.id === id ? toggled : p));
      void persistData(PLACES_STORAGE_KEY, updated);
      return updated;
    });
    void upsertCloudDoc(COLLECTIONS.places, toggled.id, toggled as unknown as Record<string, unknown>)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();
  };

  // Food CMS Handlers
  const handleSaveFood = (savedFood: FoodItem) => {
    userMutatedRef.current.foods = true;
    const docId = sanitizeDocId(savedFood.id);
    const normalizedFood = { ...savedFood, id: docId };

    setFoods((prev) => {
      const exists = prev.some((f) => f.id === normalizedFood.id);
      const updated = exists
        ? prev.map((f) => (f.id === normalizedFood.id ? normalizedFood : f))
        : [normalizedFood, ...prev];
      void persistData(FOODS_STORAGE_KEY, updated);
      return updated;
    });

    if (deletedFoodIds.includes(docId)) {
      const nextDel = deletedFoodIds.filter((id) => id !== docId);
      setDeletedFoodIds(nextDel);
      void persistData(DELETED_FOODS_KEY, nextDel);
      persistDeletedIdsToCloud({ deletedFoodIds: nextDel });
    }

    void upsertCloudDoc(COLLECTIONS.foods, docId, normalizedFood as unknown as Record<string, unknown>)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();
    setToastMessage(`"${savedFood.titleBn}" খাবার তথ্য অটো-সেভ হয়েছে!`);
  };

  const handleDeleteFood = (id: string) => {
    userMutatedRef.current.foods = true;
    const docId = sanitizeDocId(id);
    setFoods((prev) => {
      const target = prev.find((f) => f.id === id);
      const updated = prev.filter((f) => f.id !== id && f.id !== docId);
      void persistData(FOODS_STORAGE_KEY, updated);
      if (target) {
        setToastMessage(`"${target.titleBn}" খাবারটি মুছে ফেলা হয়েছে।`);
      }
      return updated;
    });

    const nextDel = deletedFoodIds.includes(docId) ? deletedFoodIds : [...deletedFoodIds, docId];
    setDeletedFoodIds(nextDel);
    void persistData(DELETED_FOODS_KEY, nextDel);
    persistDeletedIdsToCloud({ deletedFoodIds: nextDel });
    void deleteCloudDoc(COLLECTIONS.foods, docId)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();
  };

  // Events CMS Handlers (Admin Panel only)
  const handleSaveEvent = (savedEvent: LocalEvent) => {
    userMutatedRef.current.events = true;
    const docId = sanitizeDocId(savedEvent.id);
    const normalizedEvent = { ...savedEvent, id: docId };

    setEvents((prev) => {
      const exists = prev.some((ev) => ev.id === normalizedEvent.id);
      const updated = exists
        ? prev.map((ev) => (ev.id === normalizedEvent.id ? normalizedEvent : ev))
        : [normalizedEvent, ...prev];
      void persistData(EVENTS_STORAGE_KEY, updated);
      return updated;
    });

    if (deletedEventIds.includes(docId)) {
      const nextDel = deletedEventIds.filter((id) => id !== docId);
      setDeletedEventIds(nextDel);
      void persistData(DELETED_EVENTS_KEY, nextDel);
      persistDeletedIdsToCloud({ deletedEventIds: nextDel });
    }

    void upsertCloudDoc(COLLECTIONS.events, docId, normalizedEvent as unknown as Record<string, unknown>)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();
    setToastMessage(`"${savedEvent.titleBn}" ইভেন্টটি সফলভাবে যুক্ত ও অটো-সেভ হয়েছে!`);
  };

  const handleDeleteEvent = (id: string) => {
    userMutatedRef.current.events = true;
    const docId = sanitizeDocId(id);
    setEvents((prev) => {
      const target = prev.find((ev) => ev.id === id);
      const updated = prev.filter((ev) => ev.id !== id && ev.id !== docId);
      void persistData(EVENTS_STORAGE_KEY, updated);
      if (target) {
        setToastMessage(`"${target.titleBn}" ইভেন্টটি মুছে ফেলা হয়েছে।`);
      }
      return updated;
    });

    const nextDel = deletedEventIds.includes(docId) ? deletedEventIds : [...deletedEventIds, docId];
    setDeletedEventIds(nextDel);
    void persistData(DELETED_EVENTS_KEY, nextDel);
    persistDeletedIdsToCloud({ deletedEventIds: nextDel });
    void deleteCloudDoc(COLLECTIONS.events, docId)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();

    if (activeEventId === id) {
      handleSelectEventRoute(undefined);
    }
  };

  const handleDeleteAllEvents = () => {
    userMutatedRef.current.events = true;
    const existingIds = events.map((ev) => sanitizeDocId(ev.id));
    setEvents([]);
    void persistData(EVENTS_STORAGE_KEY, []);

    const nextDel = Array.from(new Set([...deletedEventIds, ...existingIds]));
    setDeletedEventIds(nextDel);
    void persistData(DELETED_EVENTS_KEY, nextDel);
    persistDeletedIdsToCloud({ deletedEventIds: nextDel });
    existingIds.forEach((docId) => {
      void deleteCloudDoc(COLLECTIONS.events, docId)
        .catch(() => {})
        .finally(refreshPendingSyncCount);
    });
    refreshPendingSyncCount();

    if (activeEventId) {
      handleSelectEventRoute(undefined);
    }
    setToastMessage('সকল ইভেন্ট সফলভাবে মুছে ফেলা হয়েছে।');
  };

  // Blog CMS Handlers (Admin can update/create; visitors create new blog post)
  const handleSaveBlog = (savedBlog: BlogPost) => {
    userMutatedRef.current.blogs = true;
    const docId = sanitizeDocId(savedBlog.id);
    const normalizedBlog = { ...savedBlog, id: docId };

    setBlogs((prev) => {
      const exists = prev.some((b) => b.id === normalizedBlog.id);
      const updated = exists
        ? prev.map((b) => (b.id === normalizedBlog.id ? normalizedBlog : b))
        : [normalizedBlog, ...prev];
      void persistData(BLOGS_STORAGE_KEY, updated);
      return updated;
    });

    if (deletedBlogIds.includes(docId)) {
      const nextDel = deletedBlogIds.filter((id) => id !== docId);
      setDeletedBlogIds(nextDel);
      void persistData(DELETED_BLOGS_KEY, nextDel);
      if (isAdminAuthenticated) {
        persistDeletedIdsToCloud({ deletedBlogIds: nextDel });
      }
    }

    if (isAdminAuthenticated) {
      void upsertCloudDoc(COLLECTIONS.blogs, docId, normalizedBlog as unknown as Record<string, unknown>)
        .catch(() => {})
        .finally(refreshPendingSyncCount);
      refreshPendingSyncCount();
    } else {
      void createPublicCloudDoc(COLLECTIONS.blogs, docId, normalizedBlog as unknown as Record<string, unknown>);
    }
    setToastMessage(`"${savedBlog.titleBn}" ব্লগটি সফলভাবে প্রকাশিত ও অটো-সেভ হয়েছে!`);
  };

  const handleDeleteBlog = (id: string) => {
    userMutatedRef.current.blogs = true;
    const docId = sanitizeDocId(id);
    setBlogs((prev) => {
      const target = prev.find((b) => b.id === id);
      const updated = prev.filter((b) => b.id !== id && b.id !== docId);
      void persistData(BLOGS_STORAGE_KEY, updated);
      if (target) {
        setToastMessage(`"${target.titleBn}" ব্লগটি মুছে ফেলা হয়েছে।`);
      }
      return updated;
    });

    const nextDel = deletedBlogIds.includes(docId) ? deletedBlogIds : [...deletedBlogIds, docId];
    setDeletedBlogIds(nextDel);
    void persistData(DELETED_BLOGS_KEY, nextDel);
    persistDeletedIdsToCloud({ deletedBlogIds: nextDel });
    void deleteCloudDoc(COLLECTIONS.blogs, docId)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();

    if (activeBlogId === id) {
      handleSelectBlogRoute(undefined);
    }
  };

  // Photography CMS Handlers
  const handleSavePhoto = (savedPhoto: PhotoItem) => {
    userMutatedRef.current.photos = true;
    const docId = sanitizeDocId(savedPhoto.id);
    const normalizedPhoto = { ...savedPhoto, id: docId };

    setPhotos((prev) => {
      const exists = prev.some((p) => p.id === normalizedPhoto.id);
      const updated = exists
        ? prev.map((p) => (p.id === normalizedPhoto.id ? normalizedPhoto : p))
        : [normalizedPhoto, ...prev];
      void persistData(PHOTOS_STORAGE_KEY, updated);
      return updated;
    });

    if (deletedPhotoIds.includes(docId)) {
      const nextDel = deletedPhotoIds.filter((id) => id !== docId);
      setDeletedPhotoIds(nextDel);
      void persistData(DELETED_PHOTOS_KEY, nextDel);
      persistDeletedIdsToCloud({ deletedPhotoIds: nextDel });
    }

    void upsertCloudDoc(COLLECTIONS.photos, docId, normalizedPhoto as unknown as Record<string, unknown>)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();
    setToastMessage(`"${savedPhoto.titleBn}" আলোকচিত্র যুক্ত ও অটো-সেভ হয়েছে!`);
  };

  const handleDeletePhoto = (id: string) => {
    userMutatedRef.current.photos = true;
    const docId = sanitizeDocId(id);
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      const updated = prev.filter((p) => p.id !== id && p.id !== docId);
      void persistData(PHOTOS_STORAGE_KEY, updated);
      if (target) {
        setToastMessage(`"${target.titleBn}" ছবিটি মুছে ফেলা হয়েছে।`);
      }
      return updated;
    });

    const nextDel = deletedPhotoIds.includes(docId) ? deletedPhotoIds : [...deletedPhotoIds, docId];
    setDeletedPhotoIds(nextDel);
    void persistData(DELETED_PHOTOS_KEY, nextDel);
    persistDeletedIdsToCloud({ deletedPhotoIds: nextDel });
    void deleteCloudDoc(COLLECTIONS.photos, docId)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();
  };

  // Frame Store CMS Handlers
  const handleSaveStoreProduct = (savedProduct: StoreProduct) => {
    userMutatedRef.current.store = true;
    const docId = sanitizeDocId(savedProduct.id);
    const normalized = { ...savedProduct, id: docId };

    setStoreProducts((prev) => {
      const exists = prev.some((p) => p.id === normalized.id);
      const updated = exists
        ? prev.map((p) => (p.id === normalized.id ? normalized : p))
        : [normalized, ...prev];
      void persistData(STORE_STORAGE_KEY, updated);
      return updated;
    });
    if (deletedStoreProductIds.includes(docId)) {
      const nextDel = deletedStoreProductIds.filter((id) => id !== docId);
      setDeletedStoreProductIds(nextDel);
      void persistData(DELETED_STORE_PRODUCTS_KEY, nextDel);
    }
    void upsertCloudDoc(COLLECTIONS.storeProducts, docId, normalized as unknown as Record<string, unknown>)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();
    setToastMessage(`"${savedProduct.titleBn}" পণ্যটি অটো-সেভ হয়েছে!`);
  };

  const handleDeleteStoreProduct = (id: string) => {
    userMutatedRef.current.store = true;
    const docId = sanitizeDocId(id);
    setStoreProducts((prev) => {
      const target = prev.find((p) => p.id === id);
      const updated = prev.filter((p) => p.id !== id && p.id !== docId);
      void persistData(STORE_STORAGE_KEY, updated);
      if (target) {
        setToastMessage(`"${target.titleBn}" পণ্যটি মুছে ফেলা হয়েছে।`);
      }
      return updated;
    });
    const nextDel = deletedStoreProductIds.includes(docId)
      ? deletedStoreProductIds
      : [...deletedStoreProductIds, docId];
    setDeletedStoreProductIds(nextDel);
    void persistData(DELETED_STORE_PRODUCTS_KEY, nextDel);
    void deleteCloudDoc(COLLECTIONS.storeProducts, docId)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();
  };

  // Store Orders Handlers (Customers auto-save to Firestore; Admin manages)
  const handleCreateStoreOrder = (order: StoreOrder) => {
    userMutatedRef.current.orders = true;
    const docId = sanitizeDocId(order.id);
    const normalized: StoreOrder = { ...order, id: docId, status: 'pending' };

    setStoreOrders((prev) => {
      const updated = [normalized, ...prev];
      void persistData(ORDERS_STORAGE_KEY, updated);
      return updated;
    });
    void createPublicCloudDoc(
      COLLECTIONS.storeOrders,
      docId,
      normalized as unknown as Record<string, unknown>
    );
    setToastMessage(`অর্ডার (${order.orderReference}) সফলভাবে ক্লাউডে সংরক্ষিত হয়েছে!`);
  };

  const handleUpdateStoreOrderStatus = (orderId: string, status: StoreOrderStatus) => {
    userMutatedRef.current.orders = true;
    setStoreOrders((prev) => {
      const updated = prev.map((o) => (o.id === orderId ? { ...o, status } : o));
      void persistData(ORDERS_STORAGE_KEY, updated);
      return updated;
    });
    void updateStoreOrderStatusCloud(orderId, status)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();
  };

  const handleDeleteStoreOrder = (orderId: string) => {
    userMutatedRef.current.orders = true;
    setStoreOrders((prev) => {
      const updated = prev.filter((o) => o.id !== orderId);
      void persistData(ORDERS_STORAGE_KEY, updated);
      return updated;
    });
    void deleteCloudDoc(COLLECTIONS.storeOrders, orderId)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();
    setToastMessage('অর্ডারটি সফলভাবে মুছে ফেলা হয়েছে।');
  };

  // Business Promotion Handlers (Visitors auto-save to Firestore; Admin manages)
  const handleSubmitBusinessApplication = (application: BusinessPromotionApplication) => {
    userMutatedRef.current.businessApps = true;
    const docId = sanitizeDocId(application.id);
    const normalized: BusinessPromotionApplication = {
      ...application,
      id: docId,
      status: 'pending',
      adminNote: '',
    };

    setBusinessApplications((prev) => {
      const updated = [normalized, ...prev];
      void persistData(BUSINESS_APPS_STORAGE_KEY, updated);
      return updated;
    });
    void createPublicCloudDoc(
      COLLECTIONS.businessApplications,
      docId,
      normalized as unknown as Record<string, unknown>
    );
    setToastMessage(`আপনার আবেদন (${application.referenceNo}) সফলভাবে অ্যাডমিনের কাছে পাঠানো হয়েছে!`);
  };

  const handleUpdateBusinessApplication = (updatedApp: BusinessPromotionApplication) => {
    userMutatedRef.current.businessApps = true;
    setBusinessApplications((prev) => {
      const updated = prev.map((a) => (a.id === updatedApp.id ? updatedApp : a));
      void persistData(BUSINESS_APPS_STORAGE_KEY, updated);
      return updated;
    });
    void updateBusinessApplicationCloud(updatedApp)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();
  };

  const handleDeleteBusinessApplication = (id: string) => {
    userMutatedRef.current.businessApps = true;
    setBusinessApplications((prev) => {
      const updated = prev.filter((a) => a.id !== id);
      void persistData(BUSINESS_APPS_STORAGE_KEY, updated);
      return updated;
    });
    void deleteCloudDoc(COLLECTIONS.businessApplications, id)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();
    setToastMessage('বিজনেস প্রোমোশন আবেদনটি মুছে ফেলা হয়েছে।');
  };

  const handleSaveBusinessPackages = (updatedPackages: BusinessPackage[]) => {
    userMutatedRef.current.businessPkgs = true;
    setBusinessPackages(updatedPackages);
    void persistData(BUSINESS_PACKAGES_STORAGE_KEY, updatedPackages);
    void saveBusinessPackagesBatch(updatedPackages)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();
    setToastMessage('বিজনেস প্রোমোশন প্যাকেজ সফলভাবে আপডেট করা হয়েছে!');
  };

  // Quiz Menu & Submissions Handlers
  const handleToggleQuizMenu = (enabled: boolean) => {
    userMutatedRef.current.quizMenu = true;
    setQuizMenuEnabled(enabled);
    void persistData(QUIZ_MENU_KEY, enabled);
    void saveQuizMenuSetting(enabled)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();
    setToastMessage(
      enabled
        ? 'মূল মেনুতে "কুইজ" মেনু সফলভাবে চালু ও সেভ করা হয়েছে!'
        : 'মূল মেনু থেকে "কুইজ" মেনু বন্ধ করা হয়েছে।'
    );
  };

  const handleSubmitQuiz = async (
    submission: QuizSubmission
  ): Promise<{ success: boolean; message?: string }> => {
    const duplicate = findDuplicateSubmission(quizSubmissions, submission.mobile, submission.email);
    if (duplicate.duplicateType) {
      const msg = duplicate.message || 'একই মোবাইল নম্বর বা ই-মেইল দিয়ে দুইবার অংশগ্রহণ করা যাবে না।';
      setToastMessage(msg);
      return { success: false, message: msg };
    }

    const result = await submitQuizWithDuplicateGuard(submission);
    if (!result.success) {
      const msg = result.message || 'একই মোবাইল নম্বর বা ই-মেইল দিয়ে দুইবার অংশগ্রহণ করা যাবে না।';
      setToastMessage(msg);
      return { success: false, message: msg };
    }

    userMutatedRef.current.quizSubs = true;
    setQuizSubmissions((prev) => {
      const updated = [submission, ...prev];
      void persistData(QUIZ_SUBMISSIONS_KEY, updated);
      return updated;
    });
    setToastMessage(
      result.savedLocally
        ? `ধন্যবাদ ${submission.fullName}! আপনার কুইজ উত্তরপত্র সফলভাবে সংরক্ষিত হয়েছে।`
        : `ধন্যবাদ ${submission.fullName}! আপনার কুইজ উত্তরপত্র সফলভাবে জমা হয়েছে।`
    );
    return { success: true };
  };

  const handleDeleteQuizSubmission = (id: string) => {
    const targetSub = quizSubmissions.find((s) => s.id === id);
    userMutatedRef.current.quizSubs = true;
    setQuizSubmissions((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      void persistData(QUIZ_SUBMISSIONS_KEY, updated);
      return updated;
    });
    void deleteCloudDoc(COLLECTIONS.quizSubmissions, id)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    if (targetSub) {
      void deleteQuizParticipantHashesCloud(targetSub.mobile, targetSub.email);
    }
    void deleteQuizResultCardCloud(id);
    refreshPendingSyncCount();
    setToastMessage('কুইজ উত্তরপত্রটি মুছে ফেলা হয়েছে।');
  };

  const handleSaveQuizQuestions = (updatedQuestions: QuizQuestion[]) => {
    userMutatedRef.current.quizQuestions = true;
    setQuizQuestions(updatedQuestions);
    void persistData(QUIZ_QUESTIONS_KEY, updatedQuestions);
    void saveQuizQuestionsBatch(updatedQuestions)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();
    setToastMessage('কুইজের প্রশ্নাবলী সফলভাবে আপডেট ও সেভ করা হয়েছে!');
  };

  const handleSaveQuizConfig = (updatedConfig: QuizConfig) => {
    userMutatedRef.current.quizConfig = true;
    setQuizConfig(updatedConfig);
    void persistData(QUIZ_CONFIG_KEY, updatedConfig);
    void saveQuizConfigSetting(updatedConfig)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();
    setToastMessage('কুইজ সেটিংস সফলভাবে সংরক্ষণ করা হয়েছে!');
  };

  const handleSaveQuizLottery = (nextState: QuizLotteryState) => {
    userMutatedRef.current.quizLottery = true;
    setQuizLotteryState(nextState);
    void persistData(QUIZ_LOTTERY_KEY, nextState);
    void saveQuizLotterySetting(nextState)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();
    if (nextState.latestDraw) {
      setToastMessage(
        `লাইভ লটারি #${nextState.latestDraw.drawNumberToday} সম্পন্ন হয়েছে — ৩ জন বিজয়ী নির্বাচিত হয়েছেন!`
      );
    }
  };

  const handleToggleQuizLotteryExclusion = (id: string, excluded: boolean) => {
    userMutatedRef.current.quizSubs = true;
    setQuizSubmissions((prev) => {
      const updated = prev.map((s) => (s.id === id ? { ...s, lotteryExcluded: excluded } : s));
      void persistData(QUIZ_SUBMISSIONS_KEY, updated);
      return updated;
    });
    void updateQuizSubmissionLotteryExclusionCloud(id, excluded)
      .catch(() => {})
      .finally(refreshPendingSyncCount);
    refreshPendingSyncCount();
    setToastMessage(
      excluded
        ? 'অংশগ্রহণকারীকে লটারি তালিকা থেকে বাদ দেওয়া হয়েছে।'
        : 'অংশগ্রহণকারীকে পুনরায় লটারি তালিকায় যুক্ত করা হয়েছে।'
    );
  };

  // Visitor Analytics Admin Actions
  const handleResetVisitorStats = () => {
    void resetVisitorStatsCloud();
    setToastMessage('ভিজিটর কাউন্টার সফলভাবে ০ থেকে রিসেট করা হয়েছে।');
  };

  const handleClearSiteVisits = () => {
    const ids = siteVisits.map((v) => v.id);
    if (ids.length > 0) {
      void clearSiteVisitsCloud(ids);
      setSiteVisits([]);
      setToastMessage('ভিজিটর অ্যাক্টিভিটি লগ সফলভাবে মুছে ফেলা হয়েছে।');
    }
  };

  const handleForceCloudSync = async (): Promise<SyncWorkspaceResult> => {
    try {
      clearReadQuotaPaused();
      const result = await syncLocalWorkspaceDetailed(stateRef.current);
      refreshPendingSyncCount();
      if (result.authRequired) {
        setToastMessage('ক্লাউড ডেটাবেজে সেভ করতে প্রথমে Google অ্যাকাউন্ট দিয়ে ক্লাউড সিঙ্ক সংযুক্ত করুন।');
      } else if (result.quotaExceeded) {
        setToastMessage(
          'Firebase ফ্রি টিয়ারের আজকের কোটা পূর্ণ হয়েছে। আপনার পরিবর্তনগুলো স্থানীয়ভাবে সুরক্ষিত রয়েছে এবং কোটা রিসেট হলে সিঙ্ক হবে।'
        );
      } else if (result.failedCount > 0) {
        setToastMessage(
          `${result.syncedCount}টি সিঙ্ক হয়েছে, তবে ${result.failedCount}টি পরিবর্তন ক্লাউডে পাঠানো যায়নি।`
        );
      } else if (result.remainingCount === 0) {
        setToastMessage(
          result.syncedCount > 0
            ? `${result.syncedCount}টি পরিবর্তন সফলভাবে ক্লাউড ডেটাবেজে স্থায়ীভাবে সিঙ্ক হয়েছে!`
            : 'সব তথ্য ইতিমধ্যেই ক্লাউডের সাথে সম্পূর্ণ সিঙ্ক ও আপ-টু-ডেট রয়েছে!'
        );
      } else {
        setToastMessage('কিছু পরিবর্তন এখনো ক্লাউড সিঙ্কের অপেক্ষায় রয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
      }
      return result;
    } catch (err) {
      refreshPendingSyncCount();
      const msg = err instanceof Error ? err.message : String(err);
      const isQuota = /quota|resource-exhausted/i.test(msg);
      setToastMessage(
        isQuota
          ? 'Firebase ফ্রি টিয়ারের আজকের কোটা পূর্ণ হওয়ায় এখন ক্লাউড সিঙ্ক করা যায়নি। আপনার ডেটা ব্রাউজারে সেভ রয়েছে।'
          : 'ক্লাউড ডেটাবেজ সিঙ্ক করার সময় সমস্যা হয়েছে। ইন্টারনেট সংযোগ যাচাই করে আবার চেষ্টা করুন।'
      );
      return {
        syncedCount: 0,
        failedCount: 1,
        remainingCount: getPendingSyncCount(),
        authRequired: false,
        quotaExceeded: isQuota,
        permissionDenied: false,
        errorMessage: msg,
      };
    }
  };

  // Full Backup Export / Restore (syncs restored data to Firestore too!)
  const handleExportBackup = () => {
    const payload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      places,
      foods,
      events,
      blogs,
      photos,
      storeProducts,
      storeOrders,
      businessApplications,
      businessPackages,
      quizMenuEnabled,
      quizSubmissions,
      quizQuestions,
      quizConfig,
      deletedPlaceIds,
      deletedFoodIds,
      deletedEventIds,
      deletedBlogIds,
      deletedPhotoIds,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `frame-of-chandpur-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setToastMessage('সম্পূর্ণ অ্যাডমিন ডেটার ব্যাকআপ ফাইল ডাউনলোড হয়েছে!');
  };

  const handleImportBackup = (rawData: any) => {
    if (!rawData || typeof rawData !== 'object') return;
    if (Array.isArray(rawData.places)) {
      userMutatedRef.current.places = true;
      setPlaces(rawData.places);
      void persistData(PLACES_STORAGE_KEY, rawData.places);
      rawData.places.forEach((p: Place) => {
        void upsertCloudDoc(COLLECTIONS.places, sanitizeDocId(p.id), p as unknown as Record<string, unknown>);
      });
    }
    if (Array.isArray(rawData.foods)) {
      userMutatedRef.current.foods = true;
      setFoods(rawData.foods);
      void persistData(FOODS_STORAGE_KEY, rawData.foods);
      rawData.foods.forEach((f: FoodItem) => {
        void upsertCloudDoc(COLLECTIONS.foods, sanitizeDocId(f.id), f as unknown as Record<string, unknown>);
      });
    }
    if (Array.isArray(rawData.events)) {
      userMutatedRef.current.events = true;
      setEvents(rawData.events);
      void persistData(EVENTS_STORAGE_KEY, rawData.events);
      rawData.events.forEach((ev: LocalEvent) => {
        void upsertCloudDoc(COLLECTIONS.events, sanitizeDocId(ev.id), ev as unknown as Record<string, unknown>);
      });
    }
    if (Array.isArray(rawData.blogs)) {
      userMutatedRef.current.blogs = true;
      setBlogs(rawData.blogs);
      void persistData(BLOGS_STORAGE_KEY, rawData.blogs);
      rawData.blogs.forEach((b: BlogPost) => {
        void upsertCloudDoc(COLLECTIONS.blogs, sanitizeDocId(b.id), b as unknown as Record<string, unknown>);
      });
    }
    if (Array.isArray(rawData.photos)) {
      userMutatedRef.current.photos = true;
      setPhotos(rawData.photos);
      void persistData(PHOTOS_STORAGE_KEY, rawData.photos);
      rawData.photos.forEach((p: PhotoItem) => {
        void upsertCloudDoc(COLLECTIONS.photos, sanitizeDocId(p.id), p as unknown as Record<string, unknown>);
      });
    }
    if (Array.isArray(rawData.storeProducts)) {
      userMutatedRef.current.store = true;
      setStoreProducts(rawData.storeProducts);
      void persistData(STORE_STORAGE_KEY, rawData.storeProducts);
      rawData.storeProducts.forEach((p: StoreProduct) => {
        void upsertCloudDoc(COLLECTIONS.storeProducts, sanitizeDocId(p.id), p as unknown as Record<string, unknown>);
      });
    }
    if (Array.isArray(rawData.storeOrders)) {
      userMutatedRef.current.orders = true;
      setStoreOrders(rawData.storeOrders);
      void persistData(ORDERS_STORAGE_KEY, rawData.storeOrders);
      rawData.storeOrders.forEach((o: StoreOrder) => {
        void createPublicCloudDoc(COLLECTIONS.storeOrders, sanitizeDocId(o.id), {
          ...o,
          id: sanitizeDocId(o.id),
          status: 'pending',
        } as unknown as Record<string, unknown>);
      });
    }
    if (Array.isArray(rawData.businessApplications)) {
      userMutatedRef.current.businessApps = true;
      setBusinessApplications(rawData.businessApplications);
      void persistData(BUSINESS_APPS_STORAGE_KEY, rawData.businessApplications);
      rawData.businessApplications.forEach((a: BusinessPromotionApplication) => {
        void createPublicCloudDoc(COLLECTIONS.businessApplications, sanitizeDocId(a.id), {
          ...a,
          id: sanitizeDocId(a.id),
          status: 'pending',
          adminNote: '',
        } as unknown as Record<string, unknown>);
      });
    }
    if (Array.isArray(rawData.businessPackages) && rawData.businessPackages.length > 0) {
      userMutatedRef.current.businessPkgs = true;
      setBusinessPackages(rawData.businessPackages);
      void persistData(BUSINESS_PACKAGES_STORAGE_KEY, rawData.businessPackages);
      void saveBusinessPackagesBatch(rawData.businessPackages);
    }
    if (typeof rawData.quizMenuEnabled === 'boolean') {
      userMutatedRef.current.quizMenu = true;
      setQuizMenuEnabled(rawData.quizMenuEnabled);
      void persistData(QUIZ_MENU_KEY, rawData.quizMenuEnabled);
      void saveQuizMenuSetting(rawData.quizMenuEnabled);
    }
    if (Array.isArray(rawData.quizSubmissions)) {
      userMutatedRef.current.quizSubs = true;
      setQuizSubmissions(rawData.quizSubmissions);
      void persistData(QUIZ_SUBMISSIONS_KEY, rawData.quizSubmissions);
    }
    if (Array.isArray(rawData.quizQuestions) && rawData.quizQuestions.length > 0) {
      userMutatedRef.current.quizQuestions = true;
      setQuizQuestions(rawData.quizQuestions);
      void persistData(QUIZ_QUESTIONS_KEY, rawData.quizQuestions);
      void saveQuizQuestionsBatch(rawData.quizQuestions);
    }
    if (rawData.quizConfig) {
      userMutatedRef.current.quizConfig = true;
      const mergedConfig = { ...DEFAULT_QUIZ_CONFIG, ...rawData.quizConfig };
      setQuizConfig(mergedConfig);
      void persistData(QUIZ_CONFIG_KEY, mergedConfig);
      void saveQuizConfigSetting(mergedConfig);
    }
    const nextDelPlaces = Array.isArray(rawData.deletedPlaceIds) ? rawData.deletedPlaceIds : deletedPlaceIds;
    const nextDelFoods = Array.isArray(rawData.deletedFoodIds) ? rawData.deletedFoodIds : deletedFoodIds;
    const nextDelEvents = Array.isArray(rawData.deletedEventIds) ? rawData.deletedEventIds : deletedEventIds;
    const nextDelBlogs = Array.isArray(rawData.deletedBlogIds) ? rawData.deletedBlogIds : deletedBlogIds;
    const nextDelPhotos = Array.isArray(rawData.deletedPhotoIds) ? rawData.deletedPhotoIds : deletedPhotoIds;
    setDeletedPlaceIds(nextDelPlaces);
    setDeletedFoodIds(nextDelFoods);
    setDeletedEventIds(nextDelEvents);
    setDeletedBlogIds(nextDelBlogs);
    setDeletedPhotoIds(nextDelPhotos);
    persistDeletedIdsToCloud({
      deletedPlaceIds: nextDelPlaces,
      deletedFoodIds: nextDelFoods,
      deletedEventIds: nextDelEvents,
      deletedBlogIds: nextDelBlogs,
      deletedPhotoIds: nextDelPhotos,
    });
    refreshPendingSyncCount();
    setToastMessage('ব্যাকআপ থেকে সকল তথ্য সফলভাবে রিস্টোর ও অটো-সেভ করা হয়েছে!');
  };

  // Add a Place to the Active Custom Map in My Map
  const handleAddPlaceToMap = async (place: Place) => {
    try {
      const loadedMaps = await loadPersistedData<CustomMap[]>(MAPS_STORAGE_KEY);
      const storedMaps: CustomMap[] = loadedMaps && Array.isArray(loadedMaps) ? loadedMaps : INITIAL_CUSTOM_MAPS;

      const activeMap = storedMaps[0];
      if (activeMap) {
        const coverUrl =
          place.coverImage && typeof place.coverImage === 'object'
            ? place.coverImage.url
            : typeof place.coverImage === 'string'
            ? place.coverImage
            : undefined;

        const newPin: MapPin = {
          id: `pin-${Date.now()}`,
          title: place.titleBn,
          note: `${place.upazilaNameBn} · ${place.tagline}`,
          x: place.coordinates.x,
          y: place.coordinates.y,
          lat: place.coordinates.lat,
          lng: place.coordinates.lng,
          type: 'spot',
          color: '#0f766e',
          visited: false,
          order: activeMap.pins.length + 1,
          imageUrl: coverUrl,
        };

        activeMap.pins.push(newPin);
        await persistData(MAPS_STORAGE_KEY, storedMaps);

        setToastMessage(`"${place.titleBn}" সফলভাবে সংরক্ষিত হয়েছে!`);
        setToastAction(null);
      }
    } catch {
      setToastMessage(`"${place.titleBn}" সংরক্ষিত হয়েছে!`);
    }
  };

  // Auto-dismiss toast
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage(null);
        setToastAction(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-stone-900 selection:bg-emerald-900 selection:text-emerald-50">
      {/* Top Header */}
      <Header
        currentPage={currentPage}
        onNavigate={navigateTo}
        mobileMenuOpen={mobileDrawerOpen}
        onToggleMobileMenu={() => setMobileDrawerOpen((prev) => !prev)}
        quizMenuEnabled={quizMenuEnabled}
      />

      {/* Main Content View */}
      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            places={places}
            foods={foods}
            cloudVisitorStats={visitorStats}
            onNavigate={navigateTo}
            onSelectPlace={handleOpenPlace}
            onAddToMap={handleAddPlaceToMap}
            onOpenAdmin={() => navigateTo('admin')}
          />
        )}

        {currentPage === 'places' && (
          <PlacesPage
            places={places}
            onSelectPlace={handleOpenPlace}
            onAddToMap={handleAddPlaceToMap}
            onOpenAdmin={() => navigateTo('admin')}
          />
        )}

        {currentPage === 'amar-chandpur' && (
          <AmarChandpurPage
            places={places}
            onSelectPlace={handleOpenPlace}
          />
        )}

        {/* IMPORTANT: Secure Firebase Admin Login & Complete Cloud Content Manager */}
        {(currentPage === 'admin-places' || currentPage === 'admin') && (
          !isAdminAuthenticated ? (
            <AdminLoginView
              onLoginSuccess={() => {
                setIsAdminAuthenticated(true);
                setToastMessage('অ্যাডমিন সফলভাবে লগইন হয়েছেন! ক্লাউড কন্ট্রোল প্যানেল উন্মুক্ত হয়েছে।');
              }}
              onBackToSite={() => navigateTo('home')}
            />
          ) : (
            <PlacesAndImagesAdmin
              places={places}
              onSavePlace={handleSavePlace}
              onDeletePlace={handleDeletePlace}
              onTogglePublish={handleTogglePublish}
              onToggleFeatured={handleToggleFeatured}
              foods={foods}
              onSaveFood={handleSaveFood}
              onDeleteFood={handleDeleteFood}
              events={events}
              onSaveEvent={handleSaveEvent}
              onDeleteEvent={handleDeleteEvent}
              onDeleteAllEvents={handleDeleteAllEvents}
              blogs={blogs}
              onSaveBlog={handleSaveBlog}
              onDeleteBlog={handleDeleteBlog}
              photos={photos}
              onSavePhoto={handleSavePhoto}
              onDeletePhoto={handleDeletePhoto}
              storeProducts={storeProducts}
              onSaveStoreProduct={handleSaveStoreProduct}
              onDeleteStoreProduct={handleDeleteStoreProduct}
              orders={storeOrders}
              onUpdateOrderStatus={handleUpdateStoreOrderStatus}
              onDeleteOrder={handleDeleteStoreOrder}
              businessApplications={businessApplications}
              onUpdateBusinessApplication={handleUpdateBusinessApplication}
              onDeleteBusinessApplication={handleDeleteBusinessApplication}
              businessPackages={businessPackages}
              onSaveBusinessPackages={handleSaveBusinessPackages}
              quizMenuEnabled={quizMenuEnabled}
              onToggleQuizMenu={handleToggleQuizMenu}
              quizSubmissions={quizSubmissions}
              onDeleteQuizSubmission={handleDeleteQuizSubmission}
              quizQuestions={quizQuestions}
              onSaveQuizQuestions={handleSaveQuizQuestions}
              quizConfig={quizConfig}
              onSaveQuizConfig={handleSaveQuizConfig}
              quizLotteryState={quizLotteryState}
              onSaveQuizLottery={handleSaveQuizLottery}
              onToggleQuizLotteryExclusion={handleToggleQuizLotteryExclusion}
              onOpenQuizPage={() => navigateTo('quiz')}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              visitorStats={visitorStats}
              siteVisits={siteVisits}
              onResetVisitorStats={handleResetVisitorStats}
              onClearSiteVisits={handleClearSiteVisits}
              adminEmail={adminEmail}
              cloudSynced={cloudSynced}
              isCloudAuthConnected={isCloudAuthConnected}
              pendingSyncCount={pendingSyncCount}
              onConnectCloudAuth={async () => {
                const res = await signInAdminWithGoogle();
                if (res.success) {
                  setIsCloudAuthConnected(true);
                  setAdminEmail(res.email || ADMIN_EMAIL);
                  try {
                    const result = await syncLocalWorkspaceDetailed(stateRef.current);
                    refreshPendingSyncCount();
                    if (result.quotaExceeded) {
                      setToastMessage(
                        'Google ক্লাউড সিঙ্ক যুক্ত হয়েছে, তবে Firebase ফ্রি টিয়ারের আজকের কোটা পূর্ণ থাকায় কিছু ডেটা পরে সিঙ্ক হবে।'
                      );
                    } else if (result.failedCount > 0) {
                      setToastMessage(
                        `Google ক্লাউড সিঙ্ক সক্রিয় হয়েছে (${result.syncedCount}টি সিঙ্ক হয়েছে, ${result.failedCount}টি অপেক্ষমান)।`
                      );
                    } else {
                      setToastMessage(
                        result.syncedCount > 0
                          ? `স্থায়ী ক্লাউড অটো-সেভ সক্রিয় হয়েছে এবং ${result.syncedCount}টি পরিবর্তন স্থায়ীভাবে সিঙ্ক হয়েছে!`
                          : 'স্থায়ী ক্লাউড অটো-সেভ সফলভাবে সক্রিয় হয়েছে!'
                      );
                    }
                  } catch {
                    setToastMessage('Google ক্লাউড সিঙ্ক সফলভাবে সক্রিয় হয়েছে!');
                  }
                } else if (res.error) {
                  setToastMessage(res.error);
                }
                return res;
              }}
              onForceCloudSync={handleForceCloudSync}
              onBackToSite={() => navigateTo('places')}
              onViewPlace={handleOpenPlace}
              onLogout={() => {
                void signOutAdmin();
                setIsAdminAuthenticated(false);
                setIsCloudAuthConnected(false);
                setAdminEmail(null);
                setToastMessage('অ্যাডমিন লগআউট সম্পন্ন হয়েছে।');
                navigateTo('home');
              }}
            />
          )
        )}

        {/* IMPORTANT: Dedicated My Map Creator & Manager ONLY */}
        {currentPage === 'my-map' && <MyMapPage />}

        {currentPage === 'food' && (
          <FoodPage
            foods={foods}
            initialFoodId={activeFoodId}
            onSelectFoodId={handleSelectFoodRoute}
          />
        )}

        {currentPage === 'events' && (
          <EventsPage
            events={events}
            initialEventId={activeEventId}
            onSelectEventId={handleSelectEventRoute}
          />
        )}

        {currentPage === 'blog' && (
          <BlogPage
            blogs={blogs}
            initialBlogId={activeBlogId}
            onSelectBlogId={handleSelectBlogRoute}
            onSaveBlog={handleSaveBlog}
          />
        )}

        {currentPage === 'emergency' && <EmergencyServicesPage />}

        {currentPage === 'photography' && (
          <PhotographyPage
            initialPhotoId={activePhotoId}
            photos={photos}
            onSelectPhotoId={handleSelectPhotoRoute}
          />
        )}

        {currentPage === 'business' && (
          <BusinessPromotionPage
            packages={businessPackages}
            onSubmitApplication={handleSubmitBusinessApplication}
          />
        )}

        {currentPage === 'frame-store' && (
          <FrameStorePage
            products={storeProducts}
            initialProductId={activeProductId}
            onSelectProductId={handleSelectProductRoute}
            onSaveProduct={handleSaveStoreProduct}
            onCreateOrder={handleCreateStoreOrder}
            onNavigate={navigateTo}
          />
        )}

        {currentPage === 'quiz' && (
          <QuizPage
            questions={quizQuestions}
            quizConfig={quizConfig}
            existingSubmissions={quizSubmissions}
            resultSubmissionId={activeQuizResultId}
            onClearResultRoute={() => handleSelectQuizResultRoute(undefined)}
            onSubmitQuiz={handleSubmitQuiz}
            onNavigate={navigateTo}
          />
        )}

        {currentPage === 'about' && <AboutPage />}
      </main>

      {/* Footer */}
      <Footer onNavigate={navigateTo} quizMenuEnabled={quizMenuEnabled} />

      {/* Mobile Quick Bottom Navigation Dock */}
      <MobileNav
        currentPage={currentPage}
        onNavigate={navigateTo}
        onOpenMoreMenu={() => setMobileDrawerOpen((prev) => !prev)}
      />

      {/* Place Detail Modal */}
      <PlaceDetailModal
        place={selectedPlace}
        onClose={handleClosePlace}
        onAddToMap={handleAddPlaceToMap}
      />

      {/* Floating Action Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-stone-900 text-white px-4 py-3 rounded-2xl shadow-2xl border border-stone-700 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs sm:text-sm font-medium">{toastMessage}</span>
          {toastAction && (
            <button
              onClick={() => {
                toastAction();
                setToastMessage(null);
              }}
              className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>ম্যাপে দেখুন</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={() => setToastMessage(null)}
            className="p-1 text-stone-400 hover:text-stone-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
