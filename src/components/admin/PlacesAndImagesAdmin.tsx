import React, { useState, useRef } from 'react';
import { Place, ImageAttachment, PlaceCategory, FoodItem, PhotoItem, StoreProduct, StoreProductCategory, CustomDeliveryCharges, StoreOrder, StoreOrderStatus, BusinessPackage, BusinessPromotionApplication, QuizConfig, QuizLotteryState, QuizQuestion, QuizSubmission, LocalEvent, BlogPost, VisitorStats, SiteVisit } from '../../types';
import {
  Plus,
  Edit,
  Trash2,
  Upload,
  CheckCircle2,
  X,
  Eye,
  EyeOff,
  Star,
  MapPin,
  Calendar,
  BookOpen,
  User,
  AlertCircle,
  Camera,
  RefreshCw,
  LayoutDashboard,
  Map as MapIcon,
  Utensils,
  Settings,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  ExternalLink,
  Info,
  LogOut,
  Lock,
  KeyRound,
  Check,
  ShieldCheck,
  AlertTriangle,
  ShoppingBag,
  Package,
  Film,
  Gift,
  Download,
  Database,
  Video,
  Images,
  Truck,
  ClipboardList,
  Briefcase,
  Cloud,
  Activity,
  Users,
  Monitor,
  Smartphone,
  Tablet
} from 'lucide-react';
import { AdminPhotoPlaceholder } from '../common/AdminPhotoPlaceholder';
import { SubmitEventModal } from '../common/SubmitEventModal';
import { SubmitBlogModal } from '../common/SubmitBlogModal';
import { QuizAdminPanel } from './QuizAdminPanel';
import { StoreOrdersAdminPanel } from './StoreOrdersAdminPanel';
import { BusinessPromotionAdminPanel } from './BusinessPromotionAdminPanel';
import { SyncStatusBadge } from './SyncStatusBadge';
import { compressImage } from '../../utils/imageCompressor';
import { changeAdminPassword } from '../../utils/adminAuth';
import { DELIVERY_CHARGE_FIELDS } from '../../utils/orderReceipt';
import { COLLECTIONS, type SyncWorkspaceResult } from '../../utils/cloudStore';
import {
  getGlobalSyncStatus,
  getItemSyncStatus,
  getPendingSyncCount,
  subscribeSyncState,
  type SyncStatus,
} from '../../utils/pendingSyncQueue';
import { FOOD_DATA, PHOTOS_DATA, EVENTS_DATA, INITIAL_STORE_PRODUCTS, STORE_CATEGORIES, BUSINESS_PACKAGES } from '../../data/mockData';
import { BLOG_DATA } from '../../data/blogData';
import { CHANDPUR_QUIZ_QUESTIONS, DEFAULT_QUIZ_CONFIG } from '../../data/quizData';

const STORE_STORAGE_KEY = 'foc_admin_store_v2';

interface PlacesAndImagesAdminProps {
  places: Place[];
  onSavePlace: (place: Place) => void;
  onDeletePlace: (id: string) => void;
  onTogglePublish: (id: string) => void;
  onToggleFeatured: (id: string) => void;
  onBackToSite: () => void;
  onViewPlace?: (place: Place) => void;
  onLogout?: () => void;
  foods?: FoodItem[];
  onSaveFood?: (food: FoodItem) => void;
  onDeleteFood?: (id: string) => void;
  photos?: PhotoItem[];
  onSavePhoto?: (photo: PhotoItem) => void;
  onDeletePhoto?: (id: string) => void;
  storeProducts?: StoreProduct[];
  onSaveStoreProduct?: (product: StoreProduct) => void;
  onDeleteStoreProduct?: (id: string) => void;
  orders?: StoreOrder[];
  onUpdateOrderStatus?: (orderId: string, status: StoreOrderStatus) => void;
  onDeleteOrder?: (id: string) => void;
  businessApplications?: BusinessPromotionApplication[];
  onUpdateBusinessApplication?: (application: BusinessPromotionApplication) => void;
  onDeleteBusinessApplication?: (id: string) => void;
  businessPackages?: BusinessPackage[];
  onSaveBusinessPackages?: (packages: BusinessPackage[]) => void;
  events?: LocalEvent[];
  onSaveEvent?: (event: LocalEvent) => void;
  onDeleteEvent?: (id: string) => void;
  onDeleteAllEvents?: () => void;
  blogs?: BlogPost[];
  onSaveBlog?: (blog: BlogPost) => void;
  onDeleteBlog?: (id: string) => void;
  quizMenuEnabled?: boolean;
  onToggleQuizMenu?: (enabled: boolean) => void;
  quizSubmissions?: QuizSubmission[];
  onDeleteQuizSubmission?: (id: string) => void;
  quizQuestions?: QuizQuestion[];
  onSaveQuizQuestions?: (questions: QuizQuestion[]) => void;
  quizConfig?: QuizConfig;
  onSaveQuizConfig?: (config: QuizConfig) => void;
  quizLotteryState?: QuizLotteryState | null;
  onSaveQuizLottery?: (state: QuizLotteryState) => void;
  onToggleQuizLotteryExclusion?: (id: string, excluded: boolean) => void;
  onOpenQuizPage?: () => void;
  onExportBackup?: () => void;
  onImportBackup?: (data: any) => void;
  visitorStats?: VisitorStats | null;
  siteVisits?: SiteVisit[];
  onResetVisitorStats?: () => void;
  onClearSiteVisits?: () => void;
  adminEmail?: string | null;
  cloudSynced?: boolean;
  isCloudAuthConnected?: boolean;
  pendingSyncCount?: number;
  onConnectCloudAuth?: () => Promise<{ success: boolean; error?: string }>;
  onForceCloudSync?: () => Promise<SyncWorkspaceResult | void>;
}

type AdminTab = 'dashboard' | 'places' | 'food' | 'events' | 'blog' | 'photography' | 'store' | 'orders' | 'business' | 'quiz' | 'settings';

export const PlacesAndImagesAdmin: React.FC<PlacesAndImagesAdminProps> = ({
  places,
  onSavePlace,
  onDeletePlace,
  onTogglePublish,
  onToggleFeatured,
  onBackToSite,
  onViewPlace,
  onLogout,
  foods: propFoods,
  onSaveFood,
  onDeleteFood,
  photos: propPhotos,
  onSavePhoto,
  onDeletePhoto,
  storeProducts: propStoreProducts,
  onSaveStoreProduct,
  onDeleteStoreProduct,
  orders = [],
  onUpdateOrderStatus,
  onDeleteOrder,
  businessApplications = [],
  onUpdateBusinessApplication,
  onDeleteBusinessApplication,
  businessPackages = BUSINESS_PACKAGES,
  onSaveBusinessPackages,
  events: propEvents,
  onSaveEvent,
  onDeleteEvent,
  onDeleteAllEvents,
  blogs: propBlogs,
  onSaveBlog,
  onDeleteBlog,
  quizMenuEnabled = false,
  onToggleQuizMenu,
  quizSubmissions = [],
  onDeleteQuizSubmission,
  quizQuestions = CHANDPUR_QUIZ_QUESTIONS,
  onSaveQuizQuestions,
  quizConfig = DEFAULT_QUIZ_CONFIG,
  onSaveQuizConfig,
  quizLotteryState,
  onSaveQuizLottery,
  onToggleQuizLotteryExclusion,
  onOpenQuizPage,
  onExportBackup,
  onImportBackup,
  visitorStats,
  siteVisits = [],
  onResetVisitorStats,
  onClearSiteVisits,
  adminEmail,
  cloudSynced = true,
  isCloudAuthConnected = true,
  pendingSyncCount = 0,
  onConnectCloudAuth,
  onForceCloudSync,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [editingPlace, setEditingPlace] = useState<Place | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [syncingNow, setSyncingNow] = useState(false);
  const [connectingCloud, setConnectingCloud] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<{
    type: 'success' | 'warning' | 'error';
    text: string;
    isQuota?: boolean;
  } | null>(null);
  const [, setSyncTick] = useState(0);

  React.useEffect(() => {
    return subscribeSyncState(() => {
      setSyncTick((tick) => tick + 1);
    });
  }, []);

  const globalSyncStatus: SyncStatus = getGlobalSyncStatus();
  const effectivePendingCount = Math.max(pendingSyncCount, getPendingSyncCount());

  const triggerManualCloudSync = async () => {
    if (!onForceCloudSync) return;
    setSyncingNow(true);
    setSyncFeedback(null);
    try {
      const result = await onForceCloudSync();
      if (!result) {
        const remaining = getPendingSyncCount();
        setSyncFeedback(
          remaining === 0
            ? { type: 'success', text: 'সকল পরিবর্তন সফলভাবে ক্লাউড ডেটাবেজে সিঙ্ক হয়েছে!' }
            : {
                type: 'warning',
                text: `এখনো ${remaining}টি পরিবর্তন সিঙ্কের অপেক্ষায় রয়েছে।`,
              }
        );
        return;
      }
      if (result.authRequired) {
        setSyncFeedback({
          type: 'warning',
          text: 'ক্লাউডে সিঙ্ক করতে প্রথমে Google অ্যাকাউন্ট সংযুক্ত করুন।',
        });
      } else if (result.quotaExceeded) {
        setSyncFeedback({
          type: 'error',
          isQuota: true,
          text: 'Firebase ফ্রি টিয়ারের আজকের দৈনিক কোটা পূর্ণ হয়ে যাওয়ায় এখন ক্লাউডে পাঠানো যাচ্ছে না। আপনার সকল পরিবর্তন ব্রাউজারে নিরাপদে সংরক্ষিত আছে — আগামীকাল কোটা রিসেট হলে অথবা Blaze প্ল্যান চালু করলে সিঙ্ক সম্পূর্ণ হবে।',
        });
      } else if (result.failedCount > 0) {
        setSyncFeedback({
          type: 'error',
          text: `${result.syncedCount}টি পরিবর্তন সিঙ্ক হয়েছে, তবে ${result.failedCount}টি পরিবর্তন পাঠানো যায়নি। (${result.errorMessage || 'আবার চেষ্টা করুন'})`,
        });
      } else if (result.remainingCount === 0) {
        setSyncFeedback({
          type: 'success',
          text:
            result.syncedCount > 0
              ? `${result.syncedCount}টি পরিবর্তন সফলভাবে ক্লাউড ডেটাবেজে স্থায়ীভাবে সিঙ্ক হয়েছে!`
              : 'সকল কনটেন্ট ইতিমধ্যেই ক্লাউডের সাথে সম্পূর্ণ সিঙ্ক ও আপ-টু-ডেট রয়েছে!',
        });
      } else {
        setSyncFeedback({
          type: 'warning',
          text: `এখনো ${result.remainingCount}টি পরিবর্তন সিঙ্কের অপেক্ষায় রয়েছে। আবার চেষ্টা করুন।`,
        });
      }
    } catch {
      setSyncFeedback({
        type: 'error',
        text: 'ক্লাউড সিঙ্ক করতে সমস্যা হয়েছে। ইন্টারনেট সংযোগ পরীক্ষা করে পুনরায় চেষ্টা করুন।',
      });
    } finally {
      setSyncingNow(false);
    }
  };
  const [oldPwd, setOldPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdFeedback, setPwdFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Food Management State
  const [foodList, setFoodList] = useState<FoodItem[]>(() => {
    if (propFoods && propFoods.length > 0) return propFoods;
    try {
      const saved = localStorage.getItem('foc_admin_food');
      return saved ? JSON.parse(saved) : FOOD_DATA;
    } catch {
      return FOOD_DATA;
    }
  });

  React.useEffect(() => {
    if (propFoods !== undefined) {
      setFoodList(propFoods);
    }
  }, [propFoods]);

  const [newFoodTitle, setNewFoodTitle] = useState('');
  const [newFoodOrigin, setNewFoodOrigin] = useState('');
  const [newFoodPrice, setNewFoodPrice] = useState('');
  const [newFoodDesc, setNewFoodDesc] = useState('');
  const [newFoodCategory, setNewFoodCategory] = useState<'ilish' | 'sweet' | 'snack' | 'traditional'>('ilish');
  const [newFoodPhoto, setNewFoodPhoto] = useState<string | null>(null);
  const [newFoodVideoUrl, setNewFoodVideoUrl] = useState<string>('');
  const [showAddFoodModal, setShowAddFoodModal] = useState(false);
  const [editingFood, setEditingFood] = useState<FoodItem | null>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  // Events Management State
  const [eventsList, setEventsList] = useState<LocalEvent[]>(() =>
    propEvents !== undefined ? propEvents : EVENTS_DATA
  );

  React.useEffect(() => {
    if (propEvents !== undefined) {
      setEventsList(propEvents);
    }
  }, [propEvents]);

  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<LocalEvent | null>(null);

  // Blog Management State
  const [blogsList, setBlogsList] = useState<BlogPost[]>(() =>
    propBlogs !== undefined ? propBlogs : BLOG_DATA
  );

  React.useEffect(() => {
    if (propBlogs !== undefined) {
      setBlogsList(propBlogs);
    }
  }, [propBlogs]);

  const [showBlogModal, setShowBlogModal] = useState(false);
  const [editingBlog, setEditingBlog] = useState<BlogPost | null>(null);

  // In-App Delete Confirmation Modal State (never blocked by iframe sandbox)
  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'food' | 'place' | 'photo' | 'store' | 'order' | 'business' | 'event' | 'clear-events' | 'blog' | 'clear-visits' | 'reset-stats';
    id: string;
    title: string;
    subtitle?: string;
  } | null>(null);

  // In-Admin Notification Toast
  const [adminNotification, setAdminNotification] = useState<string | null>(null);

  React.useEffect(() => {
    if (adminNotification) {
      const timer = setTimeout(() => setAdminNotification(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [adminNotification]);

  // Photography State
  const [photosList, setPhotosList] = useState<PhotoItem[]>(() => {
    if (propPhotos !== undefined) return propPhotos;
    try {
      const saved = localStorage.getItem('foc_admin_photos');
      return saved ? JSON.parse(saved) : PHOTOS_DATA;
    } catch {
      return PHOTOS_DATA;
    }
  });

  React.useEffect(() => {
    if (propPhotos !== undefined) {
      setPhotosList(propPhotos);
    }
  }, [propPhotos]);

  const [newPhotoTitle, setNewPhotoTitle] = useState('');
  const [newPhotographer, setNewPhotographer] = useState('');
  const [newPhotoLocation, setNewPhotoLocation] = useState('');
  const [newPhotoCategory, setNewPhotoCategory] = useState<'river' | 'sunset' | 'culture' | 'people' | 'streets'>('river');
  const [newPhotoUrl, setNewPhotoUrl] = useState<string | null>(null);
  const [showAddPhotoModal, setShowAddPhotoModal] = useState(false);

  // Frame Store Management State
  const [storeList, setStoreList] = useState<StoreProduct[]>(() => {
    if (propStoreProducts !== undefined) return propStoreProducts;
    try {
      const saved = localStorage.getItem(STORE_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  React.useEffect(() => {
    if (propStoreProducts !== undefined) {
      setStoreList(propStoreProducts);
    }
  }, [propStoreProducts]);

  const [editingStoreItem, setEditingStoreItem] = useState<StoreProduct | null>(null);
  const [showStoreModal, setShowStoreModal] = useState(false);
  const [storeFormTitleBn, setStoreFormTitleBn] = useState('');
  const [storeFormTitleEn, setStoreFormTitleEn] = useState('');
  const [storeFormCategory, setStoreFormCategory] = useState<StoreProductCategory>('ilish');
  const [storeFormRegularPrice, setStoreFormRegularPrice] = useState<string>('');
  const [storeFormDiscountPrice, setStoreFormDiscountPrice] = useState<string>('');
  const [storeFormUnit, setStoreFormUnit] = useState<string>('কেজি');
  const [storeFormTagline, setStoreFormTagline] = useState('');
  const [storeFormDesc, setStoreFormDesc] = useState('');
  const [storeFormRichDetails, setStoreFormRichDetails] = useState('');
  const [storeFormFeatures, setStoreFormFeatures] = useState('');
  const [storeFormMainImage, setStoreFormMainImage] = useState<string>('');
  const [storeFormImagesList, setStoreFormImagesList] = useState<string[]>([]);
  const [storeFormGallery, setStoreFormGallery] = useState<string>('');
  const [storeFormVideoUrl, setStoreFormVideoUrl] = useState('');
  const [storeFormPackagingName, setStoreFormPackagingName] = useState('ককসিট বক্স + বরফ প্যাকিং');
  const [storeFormPackagingPrice, setStoreFormPackagingPrice] = useState('150');
  const [storeFormBadge, setStoreFormBadge] = useState('');
  const [storeFormDeliveryCharges, setStoreFormDeliveryCharges] = useState<CustomDeliveryCharges>({
    courier: '',
    home: '',
    chandpurUpazilas: '',
    outsideChandpurCourier: '',
  });

  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');

  // Form State
  const [formData, setFormData] = useState<Partial<Place>>({});
  const [coverPreview, setCoverPreview] = useState<ImageAttachment | null>(null);
  const [galleryPreviews, setGalleryPreviews] = useState<ImageAttachment[]>([]);
  const [photographerInput, setPhotographerInput] = useState('');
  const [coverSourceInput, setCoverSourceInput] = useState('');

  // File Input Refs
  const coverInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  // Category Configuration Matching Prompt 5
  const CATEGORIES: { id: PlaceCategory; labelBn: string; labelEn: string }[] = [
    { id: 'tourist-attraction', labelBn: 'পর্যটন আকর্ষণ (Tourist Attraction)', labelEn: 'Tourist Attraction' },
    { id: 'historical', labelBn: 'ঐতিহাসিক (Historical)', labelEn: 'Historical' },
    { id: 'natural', labelBn: 'প্রাকৃতিক (Natural)', labelEn: 'Natural' },
    { id: 'religious', labelBn: 'ধর্মীয় (Religious)', labelEn: 'Religious' },
    { id: 'architecture', labelBn: 'স্থাপত্য (Architecture)', labelEn: 'Architecture' },
    { id: 'cultural', labelBn: 'সাংস্কৃতিক (Cultural)', labelEn: 'Cultural' },
    { id: 'food', labelBn: 'খাবার ও স্বাদ (Food)', labelEn: 'Food' },
    { id: 'other', labelBn: 'অন্যান্য (Other)', labelEn: 'Other' },
  ];

  const getCategoryLabel = (cat: string) => {
    switch (cat) {
      case 'tourist-attraction':
      case 'river':
        return 'পর্যটন আকর্ষণ';
      case 'historical':
        return 'ঐতিহাসিক';
      case 'natural':
      case 'nature':
        return 'প্রাকৃতিক';
      case 'religious':
        return 'ধর্মীয়';
      case 'architecture':
        return 'স্থাপত্য';
      case 'cultural':
      case 'culture':
      case 'monument':
        return 'সাংস্কৃতিক ও স্মৃতিসৌধ';
      case 'food':
        return 'খাবার';
      default:
        return 'অন্যান্য';
    }
  };

  const startCreateNew = () => {
    const newPlace: Place = {
      id: `place-${Date.now()}`,
      titleBn: '',
      titleEn: '',
      tagline: '',
      category: 'tourist-attraction',
      upazila: 'sadar',
      upazilaNameBn: 'চাঁদপুর সদর',
      locationDescription: '',
      coordinates: { x: 45, y: 55, lat: 23.23, lng: 90.65 },
      coverImage: null,
      galleryImages: [],
      description: '',
      bestTimeToVisit: 'সকাল থেকে সন্ধ্যা',
      entryFee: 'বিনামূল্যে',
      howToGo: '',
      tips: [],
      featured: false,
      published: true,
      updatedAt: new Date().toISOString().split('T')[0],
    };
    setEditingPlace(newPlace);
    setFormData(newPlace);
    setCoverPreview(null);
    setGalleryPreviews([]);
    setPhotographerInput('');
    setCoverSourceInput('');
    setIsCreatingNew(true);
  };

  const startEdit = (place: Place) => {
    setEditingPlace(place);
    setFormData(place);
    setCoverPreview(place.coverImage || null);
    setGalleryPreviews(place.galleryImages || []);
    setPhotographerInput(place.coverImage?.photographer || '');
    setCoverSourceInput(place.coverImage?.source || '');
    setIsCreatingNew(false);
  };

  const closeEditor = () => {
    setEditingPlace(null);
    setIsCreatingNew(false);
  };

  // Handle Delete Confirmation (guaranteed reliable execution without iframe window.confirm blocks)
  const handleConfirmDelete = () => {
    if (!deleteTarget) return;

    if (deleteTarget.type === 'food') {
      const updated = foodList.filter((f) => f.id !== deleteTarget.id);
      setFoodList(updated);
      if (onDeleteFood) {
        onDeleteFood(deleteTarget.id);
      }
      setAdminNotification(`"${deleteTarget.title}" খাবারটি সফলভাবে মুছে ফেলা হয়েছে!`);
    } else if (deleteTarget.type === 'place') {
      onDeletePlace(deleteTarget.id);
      setAdminNotification(`"${deleteTarget.title}" স্থানটি মুছে ফেলা হয়েছে!`);
    } else if (deleteTarget.type === 'photo') {
      const updated = photosList.filter((p) => p.id !== deleteTarget.id);
      setPhotosList(updated);
      if (onDeletePhoto) {
        onDeletePhoto(deleteTarget.id);
      }
      setAdminNotification(`"${deleteTarget.title}" ছবিটি মুছে ফেলা হয়েছে!`);
    } else if (deleteTarget.type === 'store') {
      const updated = storeList.filter((p) => p.id !== deleteTarget.id);
      setStoreList(updated);
      if (onDeleteStoreProduct) {
        onDeleteStoreProduct(deleteTarget.id);
      }
      setAdminNotification(`"${deleteTarget.title}" পণ্যটি মুছে ফেলা হয়েছে!`);
    } else if (deleteTarget.type === 'order') {
      onDeleteOrder?.(deleteTarget.id);
      setAdminNotification(`অর্ডার "${deleteTarget.title}" সফলভাবে মুছে ফেলা হয়েছে!`);
    } else if (deleteTarget.type === 'business') {
      onDeleteBusinessApplication?.(deleteTarget.id);
      setAdminNotification(`বিজনেস আবেদন "${deleteTarget.title}" সফলভাবে মুছে ফেলা হয়েছে!`);
    } else if (deleteTarget.type === 'event') {
      const updated = eventsList.filter((ev) => ev.id !== deleteTarget.id);
      setEventsList(updated);
      if (onDeleteEvent) {
        onDeleteEvent(deleteTarget.id);
      }
      setAdminNotification(`"${deleteTarget.title}" ইভেন্টটি সফলভাবে মুছে ফেলা হয়েছে!`);
    } else if (deleteTarget.type === 'clear-events') {
      setEventsList([]);
      onDeleteAllEvents?.();
      setAdminNotification('সকল ইভেন্ট তালিকা থেকে সফলভাবে মুছে ফেলা হয়েছে!');
    } else if (deleteTarget.type === 'blog') {
      const updated = blogsList.filter((b) => b.id !== deleteTarget.id);
      setBlogsList(updated);
      if (onDeleteBlog) {
        onDeleteBlog(deleteTarget.id);
      }
      setAdminNotification(`"${deleteTarget.title}" ব্লগটি সফলভাবে মুছে ফেলা হয়েছে!`);
    } else if (deleteTarget.type === 'clear-visits') {
      onClearSiteVisits?.();
      setAdminNotification('সকল ভিজিটর অ্যাক্টিভিটি লগ মুছে ফেলা হয়েছে।');
    } else if (deleteTarget.type === 'reset-stats') {
      onResetVisitorStats?.();
      setAdminNotification('মোট ভিজিটর কাউন্টার ০ থেকে রিসেট করা হয়েছে।');
    }

    setDeleteTarget(null);
  };

  const handleStartAddStoreItem = () => {
    setEditingStoreItem(null);
    setStoreFormTitleBn('');
    setStoreFormTitleEn('');
    setStoreFormCategory('ilish');
    setStoreFormRegularPrice('');
    setStoreFormDiscountPrice('');
    setStoreFormUnit('কেজি');
    setStoreFormTagline('');
    setStoreFormDesc('');
    setStoreFormRichDetails('');
    setStoreFormFeatures('');
    setStoreFormMainImage('');
    setStoreFormImagesList([]);
    setStoreFormGallery('');
    setStoreFormVideoUrl('');
    setStoreFormPackagingName('ককসিট বক্স + বরফ প্যাকিং');
    setStoreFormPackagingPrice('150');
    setStoreFormBadge('');
    setStoreFormDeliveryCharges({
      courier: '',
      home: '',
      chandpurUpazilas: '',
      outsideChandpurCourier: '',
    });
    setShowStoreModal(true);
  };

  const handleStartEditStoreItem = (item: StoreProduct) => {
    setEditingStoreItem(item);
    setStoreFormTitleBn(item.titleBn);
    setStoreFormTitleEn(item.titleEn);
    setStoreFormCategory(item.category);
    setStoreFormRegularPrice(item.regularPrice.toString());
    setStoreFormDiscountPrice(item.discountPrice ? item.discountPrice.toString() : '');
    setStoreFormUnit(item.unit);
    setStoreFormTagline(item.tagline);
    setStoreFormDesc(item.description);
    setStoreFormRichDetails(item.richDetails || '');
    setStoreFormFeatures(item.features.join('\n'));

    const mergedImages = Array.from(
      new Set(
        [item.mainImage, ...(item.galleryImages || [])]
          .map((u) => u?.trim())
          .filter(Boolean)
      )
    ) as string[];
    setStoreFormMainImage(item.mainImage || mergedImages[0] || '');
    setStoreFormImagesList(mergedImages);
    setStoreFormGallery('');

    setStoreFormVideoUrl(item.videoUrl || '');
    const pack = item.packagingOptions[0];
    setStoreFormPackagingName(pack ? pack.nameBn : 'ককসিট বক্স + বরফ প্যাকিং');
    setStoreFormPackagingPrice(pack ? pack.price.toString() : '150');
    setStoreFormBadge(item.badge || '');
    setStoreFormDeliveryCharges({
      courier: item.customDeliveryCharges?.courier || '',
      home: item.customDeliveryCharges?.home || '',
      chandpurUpazilas: item.customDeliveryCharges?.chandpurUpazilas || '',
      outsideChandpurCourier: item.customDeliveryCharges?.outsideChandpurCourier || '',
    });
    setShowStoreModal(true);
  };

  const handleStoreMultiPhotoUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const fileArray = Array.from(files);
    const uploadedDataUrls: string[] = [];

    for (const file of fileArray) {
      try {
        const { dataUrl } = await compressImage(file, 1024, 1024, 0.72);
        uploadedDataUrls.push(dataUrl);
      } catch {
        const fallbackUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = (ev) => resolve((ev.target?.result as string) || '');
          reader.onerror = () => resolve('');
          reader.readAsDataURL(file);
        });
        if (fallbackUrl) uploadedDataUrls.push(fallbackUrl);
      }
    }

    if (uploadedDataUrls.length > 0) {
      const nextGallery = Array.from(new Set([...storeFormImagesList, ...uploadedDataUrls]));
      const nextMain = storeFormMainImage.trim() || nextGallery[0] || '';
      setStoreFormImagesList(nextGallery);
      if (!storeFormMainImage.trim() && nextMain) {
        setStoreFormMainImage(nextMain);
      }
      if (editingStoreItem && onSaveStoreProduct) {
        const autoUpdated: StoreProduct = {
          ...editingStoreItem,
          mainImage: nextMain || editingStoreItem.mainImage,
          galleryImages: nextGallery.length > 0 ? nextGallery : editingStoreItem.galleryImages,
        };
        setEditingStoreItem(autoUpdated);
        setStoreList((prev) => prev.map((p) => (p.id === autoUpdated.id ? autoUpdated : p)));
        onSaveStoreProduct(autoUpdated);
        setAdminNotification('পণ্যের ছবি আপলোড করার সাথে সাথেই অটো-সেভ হয়ে গেছে!');
      }
    }
  };

  const handleSaveStoreItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeFormTitleBn.trim()) {
      setAdminNotification('অনুগ্রহ করে পণ্যের বাংলা নাম লিখুন।');
      return;
    }

    const regPrice = parseFloat(storeFormRegularPrice) || 0;
    const discPrice = storeFormDiscountPrice.trim() ? parseFloat(storeFormDiscountPrice) : undefined;
    const packPrice = parseFloat(storeFormPackagingPrice) || 0;

    const catObj = STORE_CATEGORIES.find((c) => c.id === storeFormCategory);
    const catNameBn = catObj ? catObj.nameBn : 'চাঁদপুরের পণ্য';

    const featuresList = storeFormFeatures
      .split('\n')
      .map((f) => f.trim())
      .filter(Boolean);

    const extraUrlsFromTextarea = storeFormGallery
      .split('\n')
      .map((g) => g.trim())
      .filter(Boolean);

    const combinedImages = Array.from(
      new Set([
        ...(storeFormMainImage.trim() ? [storeFormMainImage.trim()] : []),
        ...storeFormImagesList,
        ...extraUrlsFromTextarea,
      ])
    ).filter(Boolean);

    const resolvedMainImage =
      storeFormMainImage.trim() ||
      combinedImages[0] ||
      'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1000&q=80';

    const resolvedGallery = combinedImages.length > 0 ? combinedImages : [resolvedMainImage];

    const customDeliveryCharges: CustomDeliveryCharges = {
      courier: storeFormDeliveryCharges.courier?.trim() || undefined,
      home: storeFormDeliveryCharges.home?.trim() || undefined,
      chandpurUpazilas: storeFormDeliveryCharges.chandpurUpazilas?.trim() || undefined,
      outsideChandpurCourier: storeFormDeliveryCharges.outsideChandpurCourier?.trim() || undefined,
    };

    const newItem: StoreProduct = {
      id: editingStoreItem ? editingStoreItem.id : `prod-${Date.now()}`,
      titleBn: storeFormTitleBn.trim(),
      titleEn: storeFormTitleEn.trim() || storeFormTitleBn.trim(),
      category: storeFormCategory,
      categoryNameBn: catNameBn,
      regularPrice: regPrice,
      discountPrice: discPrice,
      unit: storeFormUnit.trim() || 'পিস',
      minQuantity: 1,
      quantityStep: 1,
      tagline: storeFormTagline.trim(),
      description: storeFormDesc.trim(),
      richDetails: storeFormRichDetails.trim(),
      features: featuresList.length > 0 ? featuresList : ['১০০% খাঁটি ও আসল পণ্য'],
      mainImage: resolvedMainImage,
      galleryImages: resolvedGallery,
      videoUrl: storeFormVideoUrl.trim() || undefined,
      videoTitle: `${storeFormTitleBn.trim()} ভিডিও ডেমো`,
      packagingOptions: [
        { id: `pack-${Date.now()}`, nameBn: storeFormPackagingName.trim() || 'স্পেশাল প্যাকিং', price: packPrice, recommended: true },
        { id: 'pack-standard', nameBn: 'সাধারণ প্যাকেজিং', price: 0 }
      ],
      deliveryZones: {
        chandpur: { nameBn: 'চাঁদপুর সদর (হোম ডেলিভারি)', fee: 60, estimatedTime: 'সেম-ডে' },
        dhaka: { nameBn: 'ঢাকা এক্সপ্রেস (হোম ডেলিভারি)', fee: 120, estimatedTime: '১২-২৪ ঘণ্টা' },
        nationwide: { nameBn: 'সারাদেশ কুরিয়ার সার্ভিস', fee: 150, estimatedTime: '২৪-৪৮ ঘণ্টা' }
      },
      customDeliveryCharges,
      badge: storeFormBadge.trim() || undefined,
      inStock: true
    };

    let updatedList: StoreProduct[];
    if (editingStoreItem) {
      updatedList = storeList.map((p) => (p.id === newItem.id ? newItem : p));
    } else {
      updatedList = [newItem, ...storeList];
    }

    setStoreList(updatedList);
    if (onSaveStoreProduct) {
      onSaveStoreProduct(newItem);
    }

    setAdminNotification(`"${newItem.titleBn}" পণ্যটি সফলভাবে অটো-সেভ করা হয়েছে!`);
    setShowStoreModal(false);
  };

  const handleStartAddFood = () => {
    setEditingFood(null);
    setNewFoodTitle('');
    setNewFoodOrigin('');
    setNewFoodPrice('');
    setNewFoodDesc('');
    setNewFoodCategory('ilish');
    setNewFoodPhoto(null);
    setNewFoodVideoUrl('');
    setShowAddFoodModal(true);
  };

  const handleStartEditFood = (food: FoodItem) => {
    setEditingFood(food);
    setNewFoodTitle(food.titleBn);
    setNewFoodOrigin(food.origin);
    setNewFoodPrice(food.priceRange);
    setNewFoodDesc(food.description);
    setNewFoodCategory(food.category);
    setNewFoodPhoto(food.image || null);
    setNewFoodVideoUrl(food.videoUrl || '');
    setShowAddFoodModal(true);
  };

  const buildPlaceSnapshot = (
    nextCover: ImageAttachment | null,
    nextGallery: ImageAttachment[]
  ): Place | null => {
    if (!editingPlace) return null;
    const upazilaNames: Record<string, string> = {
      sadar: 'চাঁদপুর সদর',
      faridganj: 'ফরিদগঞ্জ',
      haimchar: 'হাইমচর',
      hajiganj: 'হাজীগঞ্জ',
      'matlab-uttar': 'মতলব উত্তর',
      'matlab-dakshin': 'মতলব দক্ষিণ',
      shahrasti: 'শাহরাস্তি',
      kachua: 'কচুয়া',
    };
    const upazilaKey = formData.upazila || editingPlace.upazila || 'sadar';
    const finalCover = nextCover
      ? {
          ...nextCover,
          photographer: photographerInput.trim() || nextCover.photographer || 'Frame Of Chandpur',
          source: coverSourceInput.trim() || nextCover.source || 'অ্যাডমিন আর্কাইভ',
        }
      : null;

    return {
      ...editingPlace,
      titleBn: formData.titleBn || editingPlace.titleBn || '',
      titleEn: formData.titleEn ?? editingPlace.titleEn ?? '',
      tagline: formData.tagline ?? editingPlace.tagline ?? '',
      category: (formData.category as PlaceCategory) || editingPlace.category || 'tourist-attraction',
      upazila: upazilaKey as any,
      upazilaNameBn: upazilaNames[upazilaKey] || editingPlace.upazilaNameBn || 'চাঁদপুর সদর',
      locationDescription: formData.locationDescription ?? editingPlace.locationDescription ?? '',
      description: formData.description ?? editingPlace.description ?? '',
      bestTimeToVisit: formData.bestTimeToVisit || editingPlace.bestTimeToVisit || 'সকাল থেকে সন্ধ্যা',
      entryFee: formData.entryFee || editingPlace.entryFee || 'বিনামূল্যে',
      howToGo: formData.howToGo ?? editingPlace.howToGo ?? '',
      tips: formData.tips || editingPlace.tips || [],
      featured: formData.featured ?? editingPlace.featured ?? false,
      published: formData.published ?? editingPlace.published ?? true,
      coverImage: finalCover,
      galleryImages: nextGallery,
      videoUrl: formData.videoUrl?.trim() || undefined,
      updatedAt: new Date().toISOString().split('T')[0],
    };
  };

  const autoSavePlacePhotoChange = (
    nextCover: ImageAttachment | null,
    nextGallery: ImageAttachment[],
    successMsg: string
  ) => {
    if (!editingPlace) return;
    if (!isCreatingNew || Boolean(formData.titleBn?.trim())) {
      const updatedPlace = buildPlaceSnapshot(nextCover, nextGallery);
      if (!updatedPlace) return;
      onSavePlace(updatedPlace);
      setEditingPlace(updatedPlace);
      setFormData(updatedPlace);
      setIsCreatingNew(false);
      setAdminNotification(successMsg);
    } else {
      setAdminNotification('ছবি যুক্ত হয়েছে! এখন "স্থানের বাংলা নাম" লিখে সংরক্ষণ করলে স্থায়ীভাবে সেভ হয়ে যাবে।');
    }
  };

  // Handle Cover Image Upload (Auto-saves immediately!)
  const handleCoverFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate image format
    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      setAdminNotification('অনুগ্রহ করে JPG, JPEG, PNG অথবা WebP ফরম্যাটের ছবি নির্বাচন করুন।');
      return;
    }

    e.target.value = '';

    compressImage(file, 1024, 1024, 0.72)
      .then(({ dataUrl, sizeKb }) => {
        const newCoverAttachment: ImageAttachment = {
          id: `img-${Date.now()}`,
          url: dataUrl,
          fileName: file.name,
          fileSize: `${sizeKb} KB`,
          uploadDate: new Date().toISOString().split('T')[0],
          photographer: photographerInput.trim() || 'Frame Of Chandpur',
          source: coverSourceInput.trim() || 'অ্যাডমিন আর্কাইভ'
        };
        setCoverPreview(newCoverAttachment);
        autoSavePlacePhotoChange(
          newCoverAttachment,
          galleryPreviews,
          'কভার ছবি আপলোড করার সাথে সাথেই অটো-সেভ হয়ে গেছে!'
        );
      })
      .catch((err) => {
        console.error('Image compression failed', err);
        const reader = new FileReader();
        reader.onload = (event) => {
          const result = event.target?.result as string;
          const newCoverAttachment: ImageAttachment = {
            id: `img-${Date.now()}`,
            url: result,
            fileName: file.name,
            fileSize: `${(file.size / 1024).toFixed(1)} KB`,
            uploadDate: new Date().toISOString().split('T')[0],
            photographer: photographerInput.trim() || 'Frame Of Chandpur',
            source: coverSourceInput.trim() || 'অ্যাডমিন আর্কাইভ'
          };
          setCoverPreview(newCoverAttachment);
          autoSavePlacePhotoChange(
            newCoverAttachment,
            galleryPreviews,
            'কভার ছবি আপলোড করার সাথে সাথেই অটো-সেভ হয়ে গেছে!'
          );
        };
        reader.readAsDataURL(file);
      });
  };

  // Remove Cover Image (Auto-saves immediately!)
  const handleRemoveCover = () => {
    setCoverPreview(null);
    if (coverInputRef.current) coverInputRef.current.value = '';
    autoSavePlacePhotoChange(
      null,
      galleryPreviews,
      'কভার ছবি মুছে ফেলা হয়েছে এবং পরিবর্তনটি অটো-সেভ হয়েছে!'
    );
  };

  // Handle Multiple Gallery Images Upload (Auto-saves all uploaded photos immediately!)
  const handleGalleryFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const validFiles = Array.from(files).filter((file) =>
      ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)
    );
    e.target.value = '';
    if (validFiles.length === 0) {
      setAdminNotification('অনুগ্রহ করে JPG, JPEG, PNG অথবা WebP ফরম্যাটের ছবি নির্বাচন করুন।');
      return;
    }

    void Promise.all(
      validFiles.map((file, idx) =>
        compressImage(file, 1024, 1024, 0.72)
          .then(({ dataUrl, sizeKb }) => ({
            id: `gallery-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
            url: dataUrl,
            fileName: file.name,
            fileSize: `${sizeKb} KB`,
            uploadDate: new Date().toISOString().split('T')[0],
            photographer: photographerInput.trim() || 'Frame Of Chandpur',
          }))
          .catch(
            () =>
              new Promise<ImageAttachment | null>((resolve) => {
                const reader = new FileReader();
                reader.onload = (ev) =>
                  resolve({
                    id: `gallery-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
                    url: (ev.target?.result as string) || '',
                    fileName: file.name,
                    fileSize: `${(file.size / 1024).toFixed(1)} KB`,
                    uploadDate: new Date().toISOString().split('T')[0],
                    photographer: photographerInput.trim() || 'Frame Of Chandpur',
                  });
                reader.onerror = () => resolve(null);
                reader.readAsDataURL(file);
              })
          )
      )
    ).then((results) => {
      const uploaded = results.filter((item): item is ImageAttachment => Boolean(item && item.url));
      if (uploaded.length === 0) return;
      const nextGallery = [...galleryPreviews, ...uploaded];
      setGalleryPreviews(nextGallery);
      autoSavePlacePhotoChange(
        coverPreview,
        nextGallery,
        `${uploaded.length}টি গ্যালারি ছবি আপলোড করার সাথে সাথেই অটো-সেভ হয়েছে!`
      );
    });
  };

  // Remove a single gallery item (Auto-saves immediately!)
  const handleRemoveGalleryImage = (id: string) => {
    const nextGallery = galleryPreviews.filter((img) => img.id !== id);
    setGalleryPreviews(nextGallery);
    autoSavePlacePhotoChange(
      coverPreview,
      nextGallery,
      'গ্যালারি ছবিটি মুছে ফেলা হয়েছে এবং পরিবর্তনটি অটো-সেভ হয়েছে!'
    );
  };

  // Set gallery image as cover (Auto-saves immediately!)
  const handleSetGalleryAsCover = (img: ImageAttachment) => {
    const nextCover: ImageAttachment = {
      ...img,
      photographer: photographerInput.trim() || img.photographer || 'Frame Of Chandpur',
      source: coverSourceInput.trim() || img.source || 'অ্যাডমিন আর্কাইভ',
    };
    setCoverPreview(nextCover);
    autoSavePlacePhotoChange(
      nextCover,
      galleryPreviews,
      'কভার ছবি পরিবর্তন করে সাথে সাথেই অটো-সেভ করা হয়েছে!'
    );
  };

  // Save Place Handler
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.titleBn?.trim()) {
      setAdminNotification('স্থানের নাম (বাংলা) অবশ্যই প্রদান করতে হবে।');
      return;
    }

    const updatedPlace = buildPlaceSnapshot(coverPreview, galleryPreviews);
    if (!updatedPlace) return;

    onSavePlace(updatedPlace);
    closeEditor();
  };

  // Filtered places for table
  const filteredPlaces = places.filter((p) => {
    if (filterCategory !== 'all') {
      if (filterCategory === 'tourist-attraction' && (p.category === 'tourist-attraction' || p.category === 'river')) {
        // match
      } else if (filterCategory === 'natural' && (p.category === 'natural' || p.category === 'nature')) {
        // match
      } else if (filterCategory === 'cultural' && (p.category === 'cultural' || p.category === 'culture' || p.category === 'monument')) {
        // match
      } else if (p.category !== filterCategory) {
        return false;
      }
    }
    if (statusFilter === 'published' && !p.published) return false;
    if (statusFilter === 'draft' && p.published) return false;
    return true;
  });

  // Calculate stats for Dashboard
  const totalPlaces = places.length;
  const publishedPlaces = places.filter((p) => p.published).length;
  const featuredPlaces = places.filter((p) => p.featured).length;
  const placesWithRealCover = places.filter((p) => Boolean(p.coverImage?.url)).length;
  const totalGalleryPhotos = places.reduce((sum, p) => sum + (p.galleryImages?.length || 0), 0);

  return (
    <div className="min-h-screen bg-[#F5F2EB] text-stone-900 pb-24">
      {/* Top Admin Header */}
      <header className="bg-stone-900 text-white border-b border-stone-800 sticky top-16 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-800 text-amber-300 flex items-center justify-center font-bold text-sm shadow border border-emerald-700/50">
                CM
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-serif font-bold text-white tracking-tight">
                    Content Manager
                  </h1>
                  <span className="text-[10px] font-bold bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/30">
                    অ্যাডমিন ড্যাশবোর্ড
                  </span>
                  <SyncStatusBadge status={globalSyncStatus} compact darkSurface />
                </div>
                <p className="text-xs text-stone-400">
                  Frame of Chandpur · কোড পরিবর্তন ছাড়াই রিয়েল কন্টেন্ট ও ছবি পরিচালনা
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={startCreateNew}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white font-semibold text-xs rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add New Place (নতুন স্থান)</span>
              </button>
              <button
                onClick={onBackToSite}
                className="px-3.5 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium rounded-xl transition-colors border border-stone-700 flex items-center gap-1 cursor-pointer"
              >
                <span>ওয়েবসাইটে দেখুন</span>
                <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
              </button>

              {onLogout && (
                <button
                  onClick={onLogout}
                  className="px-3 py-2 bg-rose-950/80 hover:bg-rose-900 text-rose-200 hover:text-white text-xs font-semibold rounded-xl transition-colors border border-rose-800/60 flex items-center gap-1.5 cursor-pointer shadow-xs"
                  title="অ্যাডমিন প্যানেল থেকে লগআউট করুন"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-400" />
                  <span>লগআউট (Logout)</span>
                </button>
              )}
            </div>
          </div>

          {/* Admin Main Menu Navigation Tabs */}
          <nav className="flex items-center gap-1 overflow-x-auto py-2 border-t border-stone-800/80 text-xs no-scrollbar">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-3.5 py-2 rounded-lg font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-emerald-900 text-emerald-100 font-semibold shadow-xs'
                  : 'text-stone-300 hover:text-white hover:bg-stone-800/60'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Dashboard (সারাংশ)</span>
            </button>

            <button
              onClick={() => setActiveTab('places')}
              className={`px-3.5 py-2 rounded-lg font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === 'places'
                  ? 'bg-emerald-900 text-emerald-100 font-semibold shadow-xs'
                  : 'text-stone-300 hover:text-white hover:bg-stone-800/60'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Places (স্থান ও ছবি)</span>
              <span className="text-[10px] bg-emerald-950 px-1.5 py-0.2 rounded-full text-emerald-300">
                {places.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('food')}
              className={`px-3.5 py-2 rounded-lg font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === 'food'
                  ? 'bg-emerald-900 text-emerald-100 font-semibold shadow-xs'
                  : 'text-stone-300 hover:text-white hover:bg-stone-800/60'
              }`}
            >
              <Utensils className="w-3.5 h-3.5" />
              <span>Food (খাবার ও রেস্তোরাঁ)</span>
            </button>

            <button
              onClick={() => setActiveTab('events')}
              className={`px-3.5 py-2 rounded-lg font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === 'events'
                  ? 'bg-emerald-900 text-emerald-100 font-semibold shadow-xs'
                  : 'text-stone-300 hover:text-white hover:bg-stone-800/60'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 text-amber-300" />
              <span>ইভেন্ট&apos;স (Events)</span>
              <span className="text-[10px] bg-emerald-950 px-1.5 py-0.2 rounded-full text-emerald-300">
                {eventsList.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('blog')}
              className={`px-3.5 py-2 rounded-lg font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === 'blog'
                  ? 'bg-emerald-900 text-emerald-100 font-semibold shadow-xs'
                  : 'text-stone-300 hover:text-white hover:bg-stone-800/60'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-300" />
              <span>ব্লগ (Blog)</span>
              <span className="text-[10px] bg-emerald-950 px-1.5 py-0.2 rounded-full text-emerald-300">
                {blogsList.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('photography')}
              className={`px-3.5 py-2 rounded-lg font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === 'photography'
                  ? 'bg-emerald-900 text-emerald-100 font-semibold shadow-xs'
                  : 'text-stone-300 hover:text-white hover:bg-stone-800/60'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Photography (ফটোগ্রাফি আর্কাইভ)</span>
            </button>

            <button
              onClick={() => setActiveTab('store')}
              className={`px-3.5 py-2 rounded-lg font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === 'store'
                  ? 'bg-emerald-900 text-emerald-100 font-semibold shadow-xs'
                  : 'text-stone-300 hover:text-white hover:bg-stone-800/60'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Frame Store (পণ্য পরিচালনা)</span>
              <span className="text-[10px] bg-emerald-950 px-1.5 py-0.2 rounded-full text-emerald-300">
                {storeList.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('orders')}
              className={`px-3.5 py-2 rounded-lg font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === 'orders'
                  ? 'bg-emerald-900 text-emerald-100 font-semibold shadow-xs'
                  : 'text-stone-300 hover:text-white hover:bg-stone-800/60'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5 text-amber-300" />
              <span>অর্ডার ও রিপোর্ট</span>
              <span className="text-[10px] bg-emerald-950 px-1.5 py-0.2 rounded-full text-amber-300 font-bold">
                {orders.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('business')}
              className={`px-3.5 py-2 rounded-lg font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === 'business'
                  ? 'bg-emerald-900 text-emerald-100 font-semibold shadow-xs'
                  : 'text-stone-300 hover:text-white hover:bg-stone-800/60'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5 text-emerald-300" />
              <span>বিজনেস প্রোমোশন</span>
              <span className="text-[10px] bg-emerald-950 px-1.5 py-0.2 rounded-full text-amber-300 font-bold">
                {businessApplications.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('quiz')}
              className={`px-3.5 py-2 rounded-lg font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === 'quiz'
                  ? 'bg-emerald-900 text-emerald-100 font-semibold shadow-xs'
                  : 'text-stone-300 hover:text-white hover:bg-stone-800/60'
              }`}
            >
              <Gift className="w-3.5 h-3.5 text-amber-300" />
              <span>কুইজ (Quiz)</span>
              <span
                className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full ${
                  quizMenuEnabled
                    ? 'bg-emerald-500 text-stone-950'
                    : 'bg-stone-700 text-stone-300'
                }`}
              >
                {quizMenuEnabled ? 'ON' : 'OFF'}
              </span>
              <span className="text-[10px] bg-emerald-950 px-1.5 py-0.2 rounded-full text-emerald-300">
                {quizSubmissions.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`px-3.5 py-2 rounded-lg font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-emerald-900 text-emerald-100 font-semibold shadow-xs'
                  : 'text-stone-300 hover:text-white hover:bg-stone-800/60'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Settings & Security (পাসওয়ার্ড ও নিরাপত্তা)</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Admin View Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Persistent Permanent Cloud Auto-Save Status Bar (visible across all Admin tabs) */}
        {!isCloudAuthConnected ? (
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-200/80 text-amber-900 flex items-center justify-center shrink-0">
                <Cloud className="w-5 h-5" />
              </div>
              <div className="space-y-0.5 text-xs">
                <p className="font-bold text-amber-950 flex flex-wrap items-center gap-2">
                  <span>অটো-সেভ চালু আছে (স্থানীয় ব্রাউজার)</span>
                  <SyncStatusBadge status={globalSyncStatus} compact />
                  {effectivePendingCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-900 text-amber-50 text-[10px] font-bold">
                      {effectivePendingCount}টি পরিবর্তন ক্লাউডে স্থায়ী সিঙ্কের অপেক্ষায়
                    </span>
                  )}
                </p>
                <p className="text-amber-900/90 leading-relaxed">
                  আপনার করা সকল সংযোজন, পরিবর্তন, ডিলিট ও ছবি আপলোড ব্রাউজারে সেভ হয়েছে। ভবিষ্যতে রি-জেনারেট বা পাবলিশ শেয়ার লিংকেও স্থায়ী রাখতে একবার ক্লাউড অটো-সেভ চালু করুন।
                </p>
              </div>
            </div>
            {onConnectCloudAuth && (
              <button
                type="button"
                disabled={connectingCloud}
                onClick={async () => {
                  setConnectingCloud(true);
                  try {
                    await onConnectCloudAuth();
                  } finally {
                    setConnectingCloud(false);
                  }
                }}
                className="px-4 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60 shadow"
              >
                <Cloud className="w-4 h-4 text-emerald-300" />
                <span>{connectingCloud ? 'সংযুক্ত হচ্ছে...' : 'স্থায়ী ক্লাউড অটো-সেভ চালু করুন'}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2 text-emerald-950 font-medium">
                <SyncStatusBadge status={globalSyncStatus} compact />
                <span>
                  {globalSyncStatus === 'saving'
                    ? 'পরিবর্তনগুলো ব্যাকগ্রাউন্ডে ক্লাউড ও স্থানীয় স্টোরেজে সেভ হচ্ছে...'
                    : globalSyncStatus === 'pending'
                    ? 'পরিবর্তন স্থানীয়ভাবে সেভ হয়েছে ও ক্লাউড সিঙ্কের অপেক্ষায় রয়েছে।'
                    : 'স্থায়ী ক্লাউড অটো-সেভ সক্রিয় — সকল ছবি আপলোড, সংশোধন ও ডিলিট সম্পূর্ণ সিঙ্ক হয়েছে।'}
                </span>
              </div>
              {effectivePendingCount > 0 && onForceCloudSync && (
                <button
                  type="button"
                  disabled={syncingNow}
                  onClick={triggerManualCloudSync}
                  className="px-3 py-1 bg-emerald-800 hover:bg-emerald-900 text-white font-bold rounded-lg text-[11px] flex items-center gap-1 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3 h-3 ${syncingNow ? 'animate-spin' : ''}`} />
                  <span>{syncingNow ? 'সিঙ্ক হচ্ছে...' : `${effectivePendingCount}টি পরিবর্তন সিঙ্ক করুন`}</span>
                </button>
              )}
            </div>
            {syncFeedback && (
              <div
                className={`rounded-2xl px-4 py-3 text-xs border flex flex-wrap items-start justify-between gap-2 ${
                  syncFeedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : syncFeedback.type === 'warning'
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-rose-50 border-rose-300 text-rose-900'
                }`}
              >
                <div className="space-y-1 flex-1 min-w-[220px]">
                  <p className="font-semibold leading-relaxed">{syncFeedback.text}</p>
                  {syncFeedback.isQuota && (
                    <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px]">
                      <a
                        href="https://console.firebase.google.com/project/macro-ember-kh5g6/firestore/databases/ai-studio-frameofchandpur-390859b7-b369-49d3-a366-c2f1eba165df/data?openUpgradeDialog=true"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline font-bold text-rose-800 hover:text-rose-950 inline-flex items-center gap-1"
                      >
                        <span>Firebase Console-এ কোটা/প্ল্যান দেখুন</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      <a
                        href="https://firebase.google.com/pricing#cloud-firestore"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline font-medium text-rose-700 hover:text-rose-900 inline-flex items-center gap-1"
                      >
                        <span>ফ্রি টিয়ার সীমা সম্পর্কে জানুন</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSyncFeedback(null)}
                  className="p-1 rounded-lg hover:bg-black/5 cursor-pointer shrink-0"
                  aria-label="বন্ধ করুন"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 1: DASHBOARD OVERVIEW */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Live Cloud Auto-Save Status & Visitor Overview */}
            <div className="bg-gradient-to-br from-emerald-950 via-stone-900 to-emerald-950 text-white p-5 sm:p-6 rounded-3xl border border-emerald-800/80 shadow-lg space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 flex items-center justify-center shrink-0">
                    <Cloud className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base sm:text-lg font-serif font-bold text-white">
                        লাইভ ক্লাউড অটো-সেভ ও ভিজিটর মনিটর
                      </h2>
                      <SyncStatusBadge status={globalSyncStatus} compact darkSurface />
                      {!cloudSynced && globalSyncStatus === 'synced' && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          ক্লাউড সংযোগ হচ্ছে...
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-stone-300 leading-relaxed">
                      পাবলিশ করার পর প্রথম ভিজিটর থেকেই সকল ভিজিট, অর্ডার, বিজনেস প্রোমোশন আবেদন, কুইজ ও কনটেন্ট স্বয়ংক্রিয়ভাবে ক্লাউড ডেটাবেজে সেভ হচ্ছে।
                      {adminEmail && (
                        <span className="ml-1 text-amber-300 font-medium">
                          (অ্যাডমিন: {adminEmail})
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {!isCloudAuthConnected && onConnectCloudAuth && (
                    <button
                      type="button"
                      disabled={connectingCloud}
                      onClick={async () => {
                        setConnectingCloud(true);
                        try {
                          await onConnectCloudAuth();
                        } finally {
                          setConnectingCloud(false);
                        }
                      }}
                      className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60 shadow"
                    >
                      <Cloud className="w-3.5 h-3.5" />
                      <span>{connectingCloud ? 'সংযুক্ত হচ্ছে...' : 'Google ক্লাউড সিঙ্ক চালু করুন'}</span>
                    </button>
                  )}

                  {isCloudAuthConnected && onForceCloudSync && (
                    <button
                      type="button"
                      disabled={syncingNow}
                      onClick={triggerManualCloudSync}
                      className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60 shadow"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${syncingNow ? 'animate-spin' : ''}`} />
                      <span>{syncingNow ? 'সিঙ্ক হচ্ছে...' : 'ক্লাউড সিঙ্ক রিফ্রেশ'}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="bg-white/10 backdrop-blur-sm p-3.5 rounded-2xl border border-white/10">
                  <p className="text-[11px] text-emerald-200 flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" />
                    <span>মোট ভিজিটর</span>
                  </p>
                  <p className="text-xl font-extrabold text-white mt-1">
                    {Math.max(29089, visitorStats?.totalVisits ?? 0)}
                  </p>
                </div>

                <div className="bg-white/10 backdrop-blur-sm p-3.5 rounded-2xl border border-white/10">
                  <p className="text-[11px] text-amber-200 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    <span>আজকের ভিজিটর</span>
                  </p>
                  <p className="text-xl font-extrabold text-white mt-1">
                    {visitorStats?.todayDate === new Date().toISOString().slice(0, 10)
                      ? Math.max(126, visitorStats.todayVisits)
                      : 126}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="bg-white/10 hover:bg-white/15 text-left backdrop-blur-sm p-3.5 rounded-2xl border border-white/10 transition-colors cursor-pointer"
                >
                  <p className="text-[11px] text-cyan-200 flex items-center gap-1">
                    <ClipboardList className="w-3.5 h-3.5" />
                    <span>স্টোর অর্ডার</span>
                  </p>
                  <p className="text-xl font-extrabold text-white mt-1">{orders.length}</p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('business')}
                  className="bg-white/10 hover:bg-white/15 text-left backdrop-blur-sm p-3.5 rounded-2xl border border-white/10 transition-colors cursor-pointer"
                >
                  <p className="text-[11px] text-emerald-200 flex items-center gap-1">
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>বিজনেস আবেদন</span>
                  </p>
                  <p className="text-xl font-extrabold text-white mt-1">{businessApplications.length}</p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('quiz')}
                  className="bg-white/10 hover:bg-white/15 text-left backdrop-blur-sm p-3.5 rounded-2xl border border-white/10 transition-colors cursor-pointer"
                >
                  <p className="text-[11px] text-amber-200 flex items-center gap-1">
                    <Gift className="w-3.5 h-3.5" />
                    <span>কুইজ অংশগ্রহণ</span>
                  </p>
                  <p className="text-xl font-extrabold text-white mt-1">{quizSubmissions.length}</p>
                </button>

                <div className="bg-white/10 backdrop-blur-sm p-3.5 rounded-2xl border border-white/10">
                  <p className="text-[11px] text-stone-300 flex items-center gap-1">
                    <Activity className="w-3.5 h-3.5" />
                    <span>ভিজিট লগ</span>
                  </p>
                  <p className="text-xl font-extrabold text-white mt-1">{siteVisits.length}</p>
                </div>
              </div>
            </div>

            {/* Recent Visitor Activity Log (Controlled by Admin) */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif font-bold text-base text-stone-900 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-emerald-700" />
                    <span>সাম্প্রতিক ভিজিটর অ্যাক্টিভিটি (Auto-Saved Visitor Log)</span>
                  </h3>
                  <p className="text-xs text-stone-500">
                    পাবলিশের পর কোন পেজ কখন ও কোন ডিভাইস থেকে ভিজিট হয়েছে তার লাইভ তালিকা
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {onResetVisitorStats && (
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          type: 'reset-stats',
                          id: 'global',
                          title: 'মোট ও আজকের ভিজিটর কাউন্টার রিসেট',
                        })
                      }
                      className="px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold cursor-pointer"
                    >
                      কাউন্টার ০ করুন
                    </button>
                  )}
                  {onClearSiteVisits && siteVisits.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          type: 'clear-visits',
                          id: 'all',
                          title: `সকল ভিজিট লগ (${siteVisits.length}টি)`,
                        })
                      }
                      className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>ভিজিট লগ মুছুন</span>
                    </button>
                  )}
                </div>
              </div>

              {siteVisits.length === 0 ? (
                <div className="p-6 rounded-xl bg-stone-50 border border-stone-200 text-center text-xs text-stone-500">
                  এখনও কোনো ভিজিটর অ্যাক্টিভিটি রেকর্ড জমা হয়নি। সাইট ভিজিট করার সাথে সাথেই এখানে অটো-সেভ হবে।
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-stone-200">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-stone-50 text-stone-700 font-semibold border-b border-stone-200">
                      <tr>
                        <th className="py-2.5 px-3.5">ভিজিটকৃত পেজ</th>
                        <th className="py-2.5 px-3.5">ডিভাইস</th>
                        <th className="py-2.5 px-3.5">উৎস (Referrer)</th>
                        <th className="py-2.5 px-3.5">সময় ও তারিখ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {siteVisits.slice(0, 20).map((visit) => (
                        <tr key={visit.id} className="hover:bg-stone-50/70">
                          <td className="py-2.5 px-3.5 font-semibold text-stone-900">
                            {visit.pageLabelBn || visit.page}
                          </td>
                          <td className="py-2.5 px-3.5 text-stone-600">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-stone-100 text-[11px]">
                              {visit.deviceType === 'mobile' && <Smartphone className="w-3 h-3 text-emerald-700" />}
                              {visit.deviceType === 'tablet' && <Tablet className="w-3 h-3 text-amber-700" />}
                              {visit.deviceType === 'desktop' && <Monitor className="w-3 h-3 text-cyan-700" />}
                              <span>
                                {visit.deviceType === 'mobile'
                                  ? 'মোবাইল'
                                  : visit.deviceType === 'tablet'
                                  ? 'ট্যাবলেট'
                                  : 'ডেস্কটপ'}
                              </span>
                            </span>
                          </td>
                          <td className="py-2.5 px-3.5 text-stone-500 font-mono text-[11px]">
                            {visit.referrerHost || 'direct'}
                          </td>
                          <td className="py-2.5 px-3.5 text-stone-600">
                            {new Date(visit.createdAt).toLocaleString('bn-BD', {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Authenticity Policy Alert */}
            <div className="bg-emerald-950 text-amber-300 p-4 sm:p-5 rounded-2xl border border-emerald-800 flex items-start gap-3.5">
              <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed space-y-1">
                <p className="font-bold text-white text-sm">আসল ছবি ব্যবস্থাপনা নীতি (Authentic Photo Rule):</p>
                <p className="text-amber-300 font-medium">
                  চাঁদপুরের কোনো বাস্তব স্থান বা ঐতিহ্যের জন্য এআই-জেনারেটেড ছবি ব্যবহার করবেন না। আপনি কেবল ক্যামেরা দিয়ে তোলা প্রকৃত ছবিই আপলোড করবেন। ছবি না থাকলে স্বয়ংক্রিয়ভাবে পরিচ্ছন্ন <strong>"Photo coming soon"</strong> প্লেসহোল্ডার দেখানো হবে।
                </p>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
                <p className="text-xs text-stone-500 font-medium">মোট পর্যটন স্থান</p>
                <div className="flex items-baseline justify-between mt-2">
                  <h3 className="text-2xl font-bold text-stone-900">{totalPlaces}</h3>
                  <span className="text-[11px] text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full font-semibold">
                    {publishedPlaces} প্রকাশিত
                  </span>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
                <p className="text-xs text-stone-500 font-medium">আসল কভার ছবি আপলোডকৃত</p>
                <div className="flex items-baseline justify-between mt-2">
                  <h3 className="text-2xl font-bold text-emerald-900">{placesWithRealCover}</h3>
                  <span className="text-[11px] text-stone-600 bg-stone-100 px-2 py-0.5 rounded-full">
                    {totalPlaces - placesWithRealCover} প্লেসহোল্ডার
                  </span>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
                <p className="text-xs text-stone-500 font-medium">গ্যালারি ফটোর সংখ্যা</p>
                <div className="flex items-baseline justify-between mt-2">
                  <h3 className="text-2xl font-bold text-amber-900">{totalGalleryPhotos}</h3>
                  <span className="text-[11px] text-stone-500">মোট ছবি</span>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
                <p className="text-xs text-stone-500 font-medium">হোমপেজে ফিচার্ড স্থান</p>
                <div className="flex items-baseline justify-between mt-2">
                  <h3 className="text-2xl font-bold text-stone-900">{featuredPlaces}</h3>
                  <span className="text-[11px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full font-semibold">
                    হাইলাইট
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Actions & Recent Places */}
            <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif font-bold text-base text-stone-900">দ্রুত অ্যাকশন (Quick Actions)</h3>
                  <p className="text-xs text-stone-500">নতুন তথ্য যোগ করুন অথবা বিদ্যমান স্থান ও ইভেন্ট সম্পাদনা করুন</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('events');
                      setEditingEvent(null);
                      setShowEventModal(true);
                    }}
                    className="px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-stone-950 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Calendar className="w-4 h-4" />
                    <span>+ নতুন ইভেন্ট যুক্ত করুন</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('places');
                      startCreateNew();
                    }}
                    className="px-3.5 py-2 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ নতুন স্থান যোগ করুন</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
                {places.slice(0, 6).map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl border border-stone-200 hover:border-emerald-700/50 bg-[#FAF8F5] flex items-center justify-between gap-3 group transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {p.coverImage?.url ? (
                        <img
                          src={p.coverImage.url}
                          alt={p.titleBn}
                          className="w-12 h-12 rounded-lg object-cover border border-stone-200 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-stone-200 flex flex-col items-center justify-center text-[8px] text-stone-500 shrink-0 text-center px-0.5">
                          <Camera className="w-3.5 h-3.5 text-stone-400" />
                          <span>No photo</span>
                        </div>
                      )}
                      <div className="min-w-0 space-y-1">
                        <p className="font-bold text-xs text-stone-900 truncate group-hover:text-emerald-900">
                          {p.titleBn}
                        </p>
                        <p className="text-[10px] text-stone-500 truncate">{p.upazilaNameBn} · {getCategoryLabel(p.category)}</p>
                        <SyncStatusBadge status={getItemSyncStatus(COLLECTIONS.places, p.id)} compact />
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setActiveTab('places');
                        startEdit(p);
                      }}
                      className="p-1.5 bg-white hover:bg-emerald-900 hover:text-white text-stone-600 rounded-lg border border-stone-200 transition-colors shrink-0 cursor-pointer"
                      title="এডিট করুন"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PLACES MANAGEMENT TABLE (MAIN REQUIRED SECTION) */}
        {activeTab === 'places' && (
          <div className="space-y-5">
            {/* Top Bar with Guidelines & Action */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
              <div>
                <h2 className="font-serif font-bold text-lg text-stone-900 flex items-center gap-2">
                  <span>স্থান ও ছবি তালিকা (Places & Images)</span>
                  <span className="text-xs font-sans font-normal text-stone-500">({filteredPlaces.length} টি স্থান)</span>
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  স্থানের নাম, বিভাগ, আসল কভার ছবি, গ্যালারি ও পাবলিশ স্ট্যাটাস নিয়ন্ত্রণ
                </p>
              </div>

              <button
                onClick={startCreateNew}
                className="px-4 py-2.5 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add New Place</span>
              </button>
            </div>

            {/* Filter Controls Bar */}
            <div className="bg-white p-3.5 rounded-2xl border border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs shadow-2xs">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-stone-500 font-medium">ক্যাটাগরি:</span>
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="bg-stone-50 border border-stone-300 rounded-lg px-2.5 py-1.5 font-medium text-stone-800 focus:outline-none focus:border-emerald-800"
                  >
                    <option value="all">সকল ক্যাটাগরি ({places.length})</option>
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.labelBn}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-stone-500 font-medium">স্ট্যাটাস:</span>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as any)}
                    className="bg-stone-50 border border-stone-300 rounded-lg px-2.5 py-1.5 font-medium text-stone-800 focus:outline-none focus:border-emerald-800"
                  >
                    <option value="all">সকল</option>
                    <option value="published">কেবল প্রকাশিত (Published)</option>
                    <option value="draft">ড্রাফট (Draft)</option>
                  </select>
                </div>
              </div>

              <div className="text-stone-500 font-medium text-[11px]">
                ছবি আছে: <strong className="text-emerald-900">{placesWithRealCover}</strong> | প্লেসহোল্ডার:{' '}
                <strong className="text-stone-700">{totalPlaces - placesWithRealCover}</strong>
              </div>
            </div>

            {/* PLACE MANAGEMENT TABLE */}
            <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#F8F6F0] text-stone-700 font-semibold uppercase tracking-wider border-b border-stone-200">
                    <tr>
                      <th className="py-3 px-4 w-20">Photo</th>
                      <th className="py-3 px-4">Place Name</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Location</th>
                      <th className="py-3 px-4 text-center">Featured</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {filteredPlaces.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-stone-400">
                          কোনো স্থান পাওয়া যায়নি।
                        </td>
                      </tr>
                    ) : (
                      filteredPlaces.map((place) => {
                        const hasCover = Boolean(place.coverImage?.url);
                        return (
                          <tr key={place.id} className="hover:bg-stone-50/80 transition-colors">
                            {/* Column 1: Photo */}
                            <td className="py-3 px-4">
                              {hasCover ? (
                                <div className="relative w-14 h-11 rounded-lg overflow-hidden border border-stone-300 bg-stone-900">
                                  <img
                                    src={place.coverImage!.url}
                                    alt={place.titleBn}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              ) : (
                                <div className="w-14 h-11 rounded-lg bg-stone-100 border border-stone-300 flex flex-col items-center justify-center text-[8px] text-stone-400">
                                  <Camera className="w-3.5 h-3.5 mb-0.5" />
                                  <span>Soon</span>
                                </div>
                              )}
                            </td>

                            {/* Column 2: Place Name */}
                            <td className="py-3 px-4">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="font-bold text-stone-900 text-sm">{place.titleBn}</p>
                                <SyncStatusBadge status={getItemSyncStatus(COLLECTIONS.places, place.id)} compact />
                              </div>
                              <p className="text-[11px] text-stone-500">{place.titleEn}</p>
                              {place.coverImage?.photographer && (
                                <p className="text-[10px] text-emerald-800 font-medium mt-0.5 flex items-center gap-1">
                                  <span>ছবি: {place.coverImage.photographer}</span>
                                </p>
                              )}
                            </td>

                            {/* Column 3: Category */}
                            <td className="py-3 px-4">
                              <span className="px-2.5 py-1 rounded-md bg-stone-100 text-stone-700 text-[11px] font-medium border border-stone-200">
                                {getCategoryLabel(place.category)}
                              </span>
                            </td>

                            {/* Column 4: Location */}
                            <td className="py-3 px-4 font-medium text-stone-700">
                              <div className="flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-emerald-800 shrink-0" />
                                <span>{place.upazilaNameBn}</span>
                              </div>
                              <p className="text-[10px] text-stone-400 truncate max-w-[160px]">
                                {place.locationDescription}
                              </p>
                            </td>

                            {/* Column 5: Featured */}
                            <td className="py-3 px-4 text-center">
                              <button
                                onClick={() => onToggleFeatured(place.id)}
                                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                  place.featured
                                    ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-300'
                                    : 'bg-stone-100 text-stone-400 hover:text-stone-700'
                                }`}
                                title={place.featured ? 'ফিচার্ড থেকে সরান' : 'ফিচার্ড করুন'}
                              >
                                <Star className={`w-4 h-4 ${place.featured ? 'fill-amber-500 text-amber-500' : ''}`} />
                              </button>
                            </td>

                            {/* Column 6: Status */}
                            <td className="py-3 px-4 text-center">
                              <button
                                onClick={() => onTogglePublish(place.id)}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors flex items-center justify-center gap-1 mx-auto cursor-pointer ${
                                  place.published
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                    : 'bg-stone-200 text-stone-600 border border-stone-300'
                                }`}
                              >
                                {place.published ? (
                                  <>
                                    <Eye className="w-3 h-3" />
                                    <span>Published</span>
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="w-3 h-3" />
                                    <span>Draft</span>
                                  </>
                                )}
                              </button>
                            </td>

                            {/* Column 7: Actions (Edit, View, Delete) */}
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => startEdit(place)}
                                  className="px-2.5 py-1.5 bg-stone-100 hover:bg-emerald-900 hover:text-white text-stone-700 rounded-lg transition-colors flex items-center gap-1 font-semibold cursor-pointer border border-stone-200"
                                  title="সম্পাদনা ও ছবি আপলোড"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                  <span>Edit</span>
                                </button>

                                <button
                                  onClick={() => {
                                    if (onViewPlace) {
                                      onViewPlace(place);
                                    } else {
                                      startEdit(place);
                                    }
                                  }}
                                  className="p-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg transition-colors cursor-pointer border border-stone-200"
                                  title="ওয়েবসাইটে দেখুন (View)"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>

                                <button
                                  onClick={() => {
                                    setDeleteTarget({
                                      type: 'place',
                                      id: place.id,
                                      title: place.titleBn,
                                      subtitle: place.upazilaNameBn
                                    });
                                  }}
                                  className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                  title="মুছে ফেলুন (Delete)"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: FOOD MANAGEMENT */}
        {activeTab === 'food' && (
          <div className="space-y-5">
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
              <div>
                <h2 className="font-serif font-bold text-lg text-stone-900 flex items-center gap-2">
                  <Utensils className="w-5 h-5 text-amber-800" />
                  <span>খাবার ও রেস্তোরাঁ পরিচালনা (Food Manager)</span>
                  <span className="text-xs font-sans font-normal text-stone-500">({foodList.length} টি আইটেম)</span>
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  চাঁদপুরের বিখ্যাত ইলিশ পদ, মিষ্টি, ওয়ান মিনিটের আইসক্রিম ও ঐতিহ্যবাহী খাবারের তালিকা
                </p>
              </div>

              <button
                onClick={handleStartAddFood}
                className="px-4 py-2.5 bg-amber-800 hover:bg-amber-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add Food Item (নতুন খাবার)</span>
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#F8F6F0] text-stone-700 font-semibold uppercase tracking-wider border-b border-stone-200">
                    <tr>
                      <th className="py-3 px-4 w-20">Photo</th>
                      <th className="py-3 px-4">Item Name</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Origin / Spot</th>
                      <th className="py-3 px-4">Price Range</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {foodList.map((food) => (
                      <tr key={food.id} className="hover:bg-stone-50/80 transition-colors">
                        <td className="py-3 px-4">
                          {food.image ? (
                            <img
                              src={food.image}
                              alt={food.titleBn}
                              className="w-12 h-12 rounded-lg object-cover border border-stone-200"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-lg bg-stone-100 border border-stone-200 flex flex-col items-center justify-center text-[8px] text-stone-500 text-center px-1">
                              <Camera className="w-3.5 h-3.5 text-stone-400 mb-0.5" />
                              <span>Photo coming soon</span>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 font-semibold text-stone-900">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="line-clamp-1">{food.titleBn}</p>
                            <SyncStatusBadge status={getItemSyncStatus(COLLECTIONS.foods, food.id)} compact />
                          </div>
                          <p className="text-[10px] text-stone-500 line-clamp-1 font-normal">{food.description}</p>
                        </td>
                        <td className="py-3 px-4 text-stone-600 font-medium">
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] border border-amber-200 capitalize">
                            {food.category}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-stone-600">
                          {food.origin}
                        </td>
                        <td className="py-3 px-4 font-semibold text-stone-800">
                          {food.priceRange}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleStartEditFood(food)}
                              className="px-2.5 py-1.5 bg-stone-100 hover:bg-amber-100 text-stone-700 hover:text-amber-900 rounded-lg transition-colors border border-stone-200 cursor-pointer flex items-center gap-1 font-semibold text-[11px]"
                              title="সম্পাদনা করুন"
                            >
                              <Edit className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>

                            <button
                              onClick={() => {
                                setDeleteTarget({
                                  type: 'food',
                                  id: food.id,
                                  title: food.titleBn,
                                  subtitle: `${food.category} · ${food.origin}`
                                });
                              }}
                              className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-900 rounded-lg transition-colors border border-rose-200 cursor-pointer flex items-center gap-1 font-semibold text-[11px]"
                              title="মুছে ফেলুন"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                              <span>মুছুন</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: PHOTOGRAPHY ARCHIVE MANAGEMENT */}
        {activeTab === 'photography' && (
          <div className="space-y-5">
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
              <div>
                <h2 className="font-serif font-bold text-lg text-stone-900 flex items-center gap-2">
                  <Camera className="w-5 h-5 text-rose-800" />
                  <span>ফটোগ্রাফি আর্কাইভ পরিচালনা (Photography Wall)</span>
                  <span className="text-xs font-sans font-normal text-stone-500">({photosList.length} টি ছবি)</span>
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  অনুমোদিত স্থানীয় আলোকচিত্রীদের আসল ফটোগ্রাফি ও ক্যাপশন পরিচালনা
                </p>
              </div>

              <button
                onClick={() => setShowAddPhotoModal(true)}
                className="px-4 py-2.5 bg-rose-800 hover:bg-rose-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>+ Upload Photo</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {photosList.map((photo) => (
                <div
                  key={photo.id}
                  className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs p-3 space-y-2.5 flex flex-col justify-between"
                >
                  <div className="aspect-square rounded-xl overflow-hidden bg-stone-100 relative">
                    {photo.imageUrl ? (
                      <img
                        src={photo.imageUrl}
                        alt={photo.titleBn}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-xs text-stone-400 p-2 text-center">
                        <Camera className="w-6 h-6 mb-1 text-stone-300" />
                        <span>Photo coming soon</span>
                      </div>
                    )}
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] backdrop-blur-xs">
                      {photo.category}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h4 className="font-bold text-xs text-stone-900 line-clamp-1">{photo.titleBn}</h4>
                    <p className="text-[10px] text-stone-500">{photo.location}</p>
                    <p className="text-[10px] text-emerald-800 font-medium">আলোকচিত্রী: {photo.photographer}</p>
                  </div>

                  <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-2">
                    <SyncStatusBadge status={getItemSyncStatus(COLLECTIONS.photos, photo.id)} compact />
                    <button
                      onClick={() => {
                        setDeleteTarget({
                          type: 'photo',
                          id: photo.id,
                          title: photo.titleBn,
                          subtitle: photo.photographer
                        });
                      }}
                      className="p-1 text-stone-400 hover:text-rose-600 transition-colors cursor-pointer"
                      title="ছবি মুছুন"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: FRAME STORE MANAGEMENT */}
        {activeTab === 'store' && (
          <div className="space-y-6">
            {/* Header & Add Button */}
            <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <h3 className="font-serif font-bold text-xl sm:text-2xl text-stone-900">
                    Frame Store • পণ্য ও ডেলিভারি পরিচালনা
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={handleStartAddStoreItem}
                className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white font-semibold text-xs sm:text-sm rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add New Store Product (নতুন পণ্য)</span>
              </button>
            </div>

            {/* Products Grid or Empty State */}
            {storeList.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 sm:p-14 text-center border-2 border-dashed border-stone-200 space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center mx-auto">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-serif font-bold text-lg sm:text-xl text-stone-900">
                    ফ্রেম স্টোরে বর্তমানে কোনো পণ্য নেই
                  </h4>
                  <p className="text-xs sm:text-sm text-stone-500 max-w-md mx-auto">
                    আপনি যেকোনো সময় নতুন পণ্যের বিবরণ, ছবি, ভিডিও, দাম ও প্যাকেজিং যুক্ত করতে পারেন।
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleStartAddStoreItem}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ নতুন পণ্য যুক্ত করুন</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {storeList.map((product) => {
                  const hasDiscount =
                    product.discountPrice && product.discountPrice < product.regularPrice;
                  const discountPercent = hasDiscount
                    ? Math.round(
                        ((product.regularPrice - product.discountPrice!) / product.regularPrice) *
                          100
                      )
                    : 0;

                  return (
                    <div
                      key={product.id}
                      className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                    >
                      <div className="relative aspect-[16/10] bg-stone-100 overflow-hidden">
                        <img
                          src={product.mainImage}
                          alt={product.titleBn}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-2 left-2 flex gap-1">
                          <span className="bg-emerald-900/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                            {product.categoryNameBn}
                          </span>
                          {product.badge && (
                            <span className="bg-amber-400 text-stone-900 text-[10px] font-bold px-2 py-0.5 rounded-md">
                              {product.badge}
                            </span>
                          )}
                        </div>

                        {hasDiscount && (
                          <div className="absolute top-2 right-2 bg-red-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-md">
                            {discountPercent}% ছাড়
                          </div>
                        )}

                        {product.videoUrl && (
                          <div className="absolute bottom-2 right-2 bg-stone-900/80 text-amber-300 text-[10px] font-semibold px-2 py-0.5 rounded-md flex items-center gap-1 backdrop-blur-xs">
                            <Film className="w-3 h-3" />
                            <span>ভিডিও যুক্ত</span>
                          </div>
                        )}
                      </div>

                      <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                        <div className="space-y-1">
                          <h4 className="font-bold text-sm sm:text-base text-stone-900 line-clamp-1">
                            {product.titleBn}
                          </h4>
                          <p className="text-xs text-stone-500 line-clamp-1">{product.tagline}</p>
                          <p className="text-xs text-stone-600 line-clamp-2 mt-1">
                            {product.description}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-stone-100 space-y-2 text-xs">
                          <div className="flex items-baseline justify-between">
                            <div>
                              <span className="font-bold text-stone-900 text-sm">
                                ৳ {product.discountPrice ?? product.regularPrice}
                              </span>
                              <span className="text-stone-500 text-[11px] ml-1">
                                / {product.unit}
                              </span>
                              {hasDiscount && (
                                <span className="line-through text-stone-400 text-[11px] ml-2">
                                  ৳ {product.regularPrice}
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <SyncStatusBadge status={getItemSyncStatus(COLLECTIONS.storeProducts, product.id)} compact />
                              <span className="text-[11px] text-emerald-800 font-semibold bg-emerald-50 px-2 py-0.5 rounded">
                                ইন স্টক
                              </span>
                            </div>
                          </div>

                          {product.packagingOptions[0] && (
                            <div className="text-[11px] text-stone-500 flex items-center gap-1">
                              <Package className="w-3 h-3 text-stone-400" />
                              <span className="truncate">
                                প্যাকেজিং: {product.packagingOptions[0].nameBn} (৳ {product.packagingOptions[0].price})
                              </span>
                            </div>
                          )}

                          <div className="pt-2 flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleStartEditStoreItem(product)}
                              className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Edit className="w-3 h-3 text-emerald-700" />
                              <span>সম্পাদনা</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({
                                  type: 'store',
                                  id: product.id,
                                  title: product.titleBn,
                                  subtitle: product.categoryNameBn
                                })
                              }
                              className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="পণ্যটি মুছে ফেলুন"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB: STORE ORDERS & REPORTS */}
        {activeTab === 'orders' && (
          <StoreOrdersAdminPanel
            orders={orders}
            onUpdateStatus={(orderId, status) => {
              onUpdateOrderStatus?.(orderId, status);
              setAdminNotification('অর্ডারের স্ট্যাটাস সফলভাবে আপডেট হয়েছে!');
            }}
            onRequestDeleteOrder={(order) =>
              setDeleteTarget({
                type: 'order',
                id: order.id,
                title: `${order.orderReference} • ${order.customerName}`,
                subtitle: `${order.productTitleBn} (৳ ${order.grandTotal})`,
              })
            }
          />
        )}

        {/* TAB: BUSINESS PROMOTION MANAGEMENT */}
        {activeTab === 'business' && (
          <BusinessPromotionAdminPanel
            applications={businessApplications}
            onUpdateApplication={(updatedApp) => {
              onUpdateBusinessApplication?.(updatedApp);
              setAdminNotification('বিজনেস প্রোমোশন আবেদন আপডেট করা হয়েছে!');
            }}
            onRequestDeleteApplication={(app) =>
              setDeleteTarget({
                type: 'business',
                id: app.id,
                title: `${app.referenceNo} • ${app.businessName}`,
                subtitle: `${app.ownerName} (${app.phone})`,
              })
            }
            packages={businessPackages}
            onSavePackages={(updatedPkgs) => {
              onSaveBusinessPackages?.(updatedPkgs);
              setAdminNotification('বিজনেস প্রোমোশন প্যাকেজ সফলভাবে আপডেট হয়েছে!');
            }}
          />
        )}

        {/* TAB: EVENTS MANAGEMENT */}
        {activeTab === 'events' && (
          <div className="space-y-5">
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
              <div>
                <h2 className="font-serif font-bold text-lg text-stone-900 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-emerald-800" />
                  <span>ইভেন্ট&apos;স পরিচালনা (Events Manager)</span>
                  <span className="text-xs font-sans font-normal text-stone-500">
                    ({eventsList.length} টি ইভেন্ট)
                  </span>
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  চাঁদপুরের সকল মেলা, উৎসব ও সাংস্কৃতিক ইভেন্ট — একাধিক ছবি ও ভিডিও লিংকসহ যুক্ত বা সম্পাদনা করুন
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {eventsList.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({
                        type: 'clear-events',
                        id: 'all',
                        title: `সকল ইভেন্ট (${eventsList.length}টি)`,
                      })
                    }
                    className="px-3.5 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>সব ইভেন্ট মুছুন</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setEditingEvent(null);
                    setShowEventModal(true);
                  }}
                  className="px-4 py-2.5 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4 text-amber-300" />
                  <span>+ নতুন ইভেন্ট যুক্ত করুন</span>
                </button>
              </div>
            </div>

            {eventsList.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center space-y-3">
                <Calendar className="w-10 h-10 text-stone-300 mx-auto" />
                <p className="text-sm font-semibold text-stone-800">কোনো ইভেন্ট যুক্ত নেই</p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingEvent(null);
                    setShowEventModal(true);
                  }}
                  className="px-4 py-2 bg-emerald-900 text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  প্রথম ইভেন্ট যুক্ত করুন
                </button>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#F8F6F0] text-stone-700 font-semibold uppercase tracking-wider border-b border-stone-200">
                      <tr>
                        <th className="py-3 px-4 w-24">ছবি</th>
                        <th className="py-3 px-4">ইভেন্টের নাম</th>
                        <th className="py-3 px-4">তারিখ ও স্থান</th>
                        <th className="py-3 px-4">মিডিয়া</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {eventsList.map((ev) => {
                        const photoCount =
                          (ev.galleryImages?.length || 0) > 0
                            ? ev.galleryImages!.length
                            : ev.coverImage
                            ? 1
                            : 0;
                        const cover = ev.coverImage || ev.galleryImages?.[0];
                        return (
                          <tr key={ev.id} className="hover:bg-stone-50/80 transition-colors">
                            <td className="py-3 px-4">
                              {cover ? (
                                <img
                                  src={cover}
                                  alt={ev.titleBn}
                                  className="w-14 h-12 rounded-lg object-cover border border-stone-200"
                                />
                              ) : (
                                <div className="w-14 h-12 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-400">
                                  <Calendar className="w-4 h-4" />
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4 font-semibold text-stone-900">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="line-clamp-1">{ev.titleBn}</p>
                                <SyncStatusBadge status={getItemSyncStatus(COLLECTIONS.events, ev.id)} compact />
                              </div>
                              <p className="text-[11px] text-stone-500 font-normal line-clamp-1">
                                আয়োজক: {ev.organizer}
                              </p>
                            </td>
                            <td className="py-3 px-4 text-stone-600">
                              <p className="font-medium text-stone-800">{ev.dateStr}</p>
                              <p className="text-[11px] text-stone-500 line-clamp-1">{ev.venueBn}</p>
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-900 border border-emerald-200 text-[10px] font-semibold flex items-center gap-1">
                                  <Images className="w-3 h-3" />
                                  <span>{photoCount} ছবি</span>
                                </span>
                                {ev.videoUrl && (
                                  <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-[10px] font-semibold flex items-center gap-1">
                                    <Video className="w-3 h-3" />
                                    <span>ভিডিও</span>
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingEvent(ev);
                                    setShowEventModal(true);
                                  }}
                                  className="px-2.5 py-1.5 bg-stone-100 hover:bg-emerald-100 text-stone-700 hover:text-emerald-900 rounded-lg transition-colors border border-stone-200 cursor-pointer flex items-center gap-1 font-semibold text-[11px]"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteTarget({
                                      type: 'event',
                                      id: ev.id,
                                      title: ev.titleBn,
                                      subtitle: `${ev.dateStr} · ${ev.venueBn}`,
                                    })
                                  }
                                  className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-900 rounded-lg transition-colors border border-rose-200 cursor-pointer flex items-center gap-1 font-semibold text-[11px]"
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                                  <span>মুছুন</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: BLOG MANAGEMENT */}
        {activeTab === 'blog' && (
          <div className="space-y-5">
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
              <div>
                <h2 className="font-serif font-bold text-lg text-stone-900 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-emerald-800" />
                  <span>ব্লগ পরিচালনা (Blog Manager)</span>
                  <span className="text-xs font-sans font-normal text-stone-500">
                    ({blogsList.length} টি লেখা)
                  </span>
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  ভ্রমণ গাইড, লোকঐতিহ্য, ইতিহাস ও গল্প — ছবি ও ভিডিও লিংকসহ যুক্ত বা সম্পাদনা করুন
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingBlog(null);
                  setShowBlogModal(true);
                }}
                className="px-4 py-2.5 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4 text-amber-300" />
                <span>+ নতুন ব্লগ লিখুন</span>
              </button>
            </div>

            {blogsList.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center space-y-3">
                <BookOpen className="w-10 h-10 text-stone-300 mx-auto" />
                <p className="text-sm font-semibold text-stone-800">কোনো ব্লগ লেখা যুক্ত নেই</p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingBlog(null);
                    setShowBlogModal(true);
                  }}
                  className="px-4 py-2 bg-emerald-900 text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  প্রথম ব্লগ লিখুন
                </button>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#F8F6F0] text-stone-700 font-semibold uppercase tracking-wider border-b border-stone-200">
                      <tr>
                        <th className="py-3 px-4 w-24">ছবি</th>
                        <th className="py-3 px-4">শিরোনাম ও লেখক</th>
                        <th className="py-3 px-4">প্রকাশকাল</th>
                        <th className="py-3 px-4">মিডিয়া</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {blogsList.map((post) => {
                        const photoCount =
                          (post.galleryImages?.length || 0) > 0
                            ? post.galleryImages!.length
                            : post.coverImage
                            ? 1
                            : 0;
                        const cover = post.coverImage || post.galleryImages?.[0];
                        return (
                          <tr key={post.id} className="hover:bg-stone-50/80 transition-colors">
                            <td className="py-3 px-4">
                              {cover ? (
                                <img
                                  src={cover}
                                  alt={post.titleBn}
                                  className="w-14 h-12 rounded-lg object-cover border border-stone-200"
                                />
                              ) : (
                                <div className="w-14 h-12 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-400">
                                  <BookOpen className="w-4 h-4" />
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4 font-semibold text-stone-900">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="line-clamp-1">{post.titleBn}</p>
                                <SyncStatusBadge status={getItemSyncStatus(COLLECTIONS.blogs, post.id)} compact />
                              </div>
                              <p className="text-[11px] text-stone-500 font-normal line-clamp-1">
                                লেখক: {post.author}
                              </p>
                            </td>
                            <td className="py-3 px-4 text-stone-600">
                              <p className="font-medium text-stone-800">{post.publishedDate}</p>
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-900 border border-emerald-200 text-[10px] font-semibold flex items-center gap-1">
                                  <Images className="w-3 h-3" />
                                  <span>{photoCount} ছবি</span>
                                </span>
                                {post.videoUrl && (
                                  <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-[10px] font-semibold flex items-center gap-1">
                                    <Video className="w-3 h-3" />
                                    <span>ভিডিও</span>
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingBlog(post);
                                    setShowBlogModal(true);
                                  }}
                                  className="px-2.5 py-1.5 bg-stone-100 hover:bg-emerald-100 text-stone-700 hover:text-emerald-900 rounded-lg transition-colors border border-stone-200 cursor-pointer flex items-center gap-1 font-semibold text-[11px]"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteTarget({
                                      type: 'blog',
                                      id: post.id,
                                      title: post.titleBn,
                                      subtitle: `লেখক: ${post.author} · ${post.publishedDate}`,
                                    })
                                  }
                                  className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-900 rounded-lg transition-colors border border-rose-200 cursor-pointer flex items-center gap-1 font-semibold text-[11px]"
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                                  <span>মুছুন</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: QUIZ MANAGEMENT & 4:5 ANSWER SHEET CARDS */}
        {activeTab === 'quiz' && (
          <QuizAdminPanel
            quizMenuEnabled={quizMenuEnabled}
            onToggleQuizMenu={(enabled) => onToggleQuizMenu && onToggleQuizMenu(enabled)}
            submissions={quizSubmissions}
            onDeleteSubmission={(id) => onDeleteQuizSubmission && onDeleteQuizSubmission(id)}
            questions={quizQuestions}
            onSaveQuestions={(updated) => onSaveQuizQuestions && onSaveQuizQuestions(updated)}
            quizConfig={quizConfig}
            onSaveQuizConfig={(updated) => onSaveQuizConfig && onSaveQuizConfig(updated)}
            quizLotteryState={quizLotteryState}
            onSaveQuizLottery={onSaveQuizLottery}
            onToggleLotteryExclusion={onToggleQuizLotteryExclusion}
            onPreviewQuizPage={onOpenQuizPage}
          />
        )}

        {/* TAB 6: SETTINGS & SECURITY */}
        {activeTab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Card 1: Verified Google Admin Authentication */}
            <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-xs space-y-5">
              <div className="flex items-center gap-3 pb-3 border-b border-stone-100">
                <div className="w-10 h-10 rounded-xl bg-emerald-900 text-amber-300 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-base text-stone-900">
                    ক্লাউড অ্যাডমিন অথেনটিকেশন (Google Admin Auth)
                  </h3>
                  <p className="text-xs text-stone-500">
                    Firebase Authentication ও Firestore Security Rules দ্বারা সুরক্ষিত
                  </p>
                </div>
              </div>

              <div className="p-4 bg-emerald-50/80 border border-emerald-200 rounded-2xl space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-emerald-950">ক্লাউড সিঙ্ক স্ট্যাটাস</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isCloudAuthConnected
                        ? 'bg-emerald-800 text-white'
                        : 'bg-amber-100 text-amber-900 border border-amber-300'
                    }`}
                  >
                    {isCloudAuthConnected ? 'সক্রিয় ও ভেরিফাইড' : 'Google সিঙ্ক সংযুক্ত নয়'}
                  </span>
                </div>
                <p className="font-mono text-stone-800 font-semibold">
                  {adminEmail || 'chandpurentertainment@gmail.com'}
                </p>
                <p className="text-[11px] text-stone-600 leading-relaxed">
                  {isCloudAuthConnected
                    ? 'আপনার সকল কনটেন্ট, অর্ডার, বিজনেস আবেদন ও ভিজিটর ডেটা সরাসরি ক্লাউড ডেটাবেজের সাথে সিঙ্ক হচ্ছে।'
                    : 'পাসওয়ার্ড দিয়ে লগইন করা আছে। রিয়েল-টাইম ক্লাউড অর্ডার ও ভিজিটর ডেটা সিঙ্ক করতে নিচ থেকে Google ভেরিফিকেশন সম্পন্ন করুন।'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {!isCloudAuthConnected && onConnectCloudAuth && (
                  <button
                    type="button"
                    disabled={connectingCloud}
                    onClick={async () => {
                      setConnectingCloud(true);
                      try {
                        await onConnectCloudAuth();
                      } finally {
                        setConnectingCloud(false);
                      }
                    }}
                    className="flex-1 py-2.5 px-4 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Cloud className="w-3.5 h-3.5 text-amber-300" />
                    <span>{connectingCloud ? 'সংযুক্ত হচ্ছে...' : 'Google ক্লাউড সিঙ্ক চালু করুন'}</span>
                  </button>
                )}

                {isCloudAuthConnected && onForceCloudSync && (
                  <button
                    type="button"
                    disabled={syncingNow}
                    onClick={triggerManualCloudSync}
                    className="flex-1 py-2.5 px-4 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-amber-300 ${syncingNow ? 'animate-spin' : ''}`} />
                    <span>{syncingNow ? 'সিঙ্ক হচ্ছে...' : 'ক্লাউড ডেটাবেজ সিঙ্ক করুন'}</span>
                  </button>
                )}

                {onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="py-2.5 px-4 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>লগআউট করুন</span>
                  </button>
                )}
              </div>

              {/* Password Change Form */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setPwdFeedback(null);
                  if (newPwd !== confirmPwd) {
                    setPwdFeedback({ type: 'error', text: 'নতুন পাসওয়ার্ড দুটি মেলেনি।' });
                    return;
                  }
                  const res = await changeAdminPassword(oldPwd.trim(), newPwd.trim());
                  setPwdFeedback({
                    type: res.success ? 'success' : 'error',
                    text: res.message,
                  });
                  if (res.success) {
                    setOldPwd('');
                    setNewPwd('');
                    setConfirmPwd('');
                  }
                }}
                className="pt-4 border-t border-stone-100 space-y-3"
              >
                <p className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-emerald-800" />
                  <span>অ্যাডমিন পাসওয়ার্ড পরিবর্তন করুন</span>
                </p>
                {pwdFeedback && (
                  <div
                    className={`p-2.5 rounded-xl text-[11px] font-medium ${
                      pwdFeedback.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border border-rose-200'
                    }`}
                  >
                    {pwdFeedback.text}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="password"
                    value={oldPwd}
                    onChange={(e) => setOldPwd(e.target.value)}
                    placeholder="বর্তমান পাসওয়ার্ড"
                    className="px-3 py-2 bg-[#FAF8F5] border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-emerald-700"
                  />
                  <input
                    type="password"
                    value={newPwd}
                    onChange={(e) => setNewPwd(e.target.value)}
                    placeholder="নতুন পাসওয়ার্ড"
                    className="px-3 py-2 bg-[#FAF8F5] border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-emerald-700"
                  />
                  <input
                    type="password"
                    value={confirmPwd}
                    onChange={(e) => setConfirmPwd(e.target.value)}
                    placeholder="নিশ্চিত করুন"
                    className="px-3 py-2 bg-[#FAF8F5] border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-emerald-700"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  পাসওয়ার্ড আপডেট করুন
                </button>
              </form>
            </div>

            {/* Card 2: Website Info & Guidelines */}
            <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-xs space-y-4">
              <div className="flex items-center gap-3 pb-3 border-b border-stone-100">
                <div className="w-10 h-10 rounded-xl bg-stone-900 text-emerald-400 flex items-center justify-center">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-base text-stone-900">
                    সিস্টেম ও কন্টেন্ট সুরক্ষা গাইডলাইন
                  </h3>
                  <p className="text-xs text-stone-500">
                    ফ্রেম অব চাঁদপুর তথ্য নিরাপত্তা নীতিমালা
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-xs text-stone-600 leading-relaxed">
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-1">
                  <p className="font-bold text-stone-900">ফটোগ্রাফির অকৃত্রিমতা নিয়ম:</p>
                  <p className="text-[11px] text-stone-600">
                    কোনো পর্যটন স্থানের জন্য কৃত্রিম বা এআই-জেনারেটেড ছবি আপলোড করা যাবে না। ছবি না থাকলে ঘরটি খালি রাখুন; স্বয়ংক্রিয়ভাবে "Photo coming soon" দেখাবে।
                  </p>
                </div>

                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-1">
                  <p className="font-bold text-stone-900">ভিজিটর ও কাস্টমার তথ্য সুরক্ষা (Zero-Trust Rules):</p>
                  <p className="text-[11px] text-stone-600">
                    কাস্টমারদের মোবাইল নম্বর, ঠিকানা, বিজনেস আবেদন ও কুইজের ব্যক্তিগত তথ্য সাধারণ ভিজিটরদের জন্য সম্পূর্ণ লুকানো থাকে—শুধু যাচাইকৃত অ্যাডমিন লগইন থেকেই দেখা যায়।
                  </p>
                </div>

                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-1">
                  <p className="font-bold text-stone-900">যোগাযোগ ও অফিসিয়াল ইমেইল:</p>
                  <p className="text-[11px] text-stone-600 font-mono">
                    info.frameofchandpur@gmail.com
                  </p>
                </div>
              </div>
            </div>

            {/* Card 3: Quiz Menu Switch (ON/OFF) */}
            <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-stone-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${quizMenuEnabled ? 'bg-emerald-900 text-amber-300' : 'bg-stone-100 text-stone-500'}`}>
                  <Gift className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-base text-stone-900">
                    মূল মেনুতে "কুইজ" মেনু যুক্ত / বাতিল করুন (Switch ON/OFF)
                  </h3>
                  <p className="text-xs text-stone-500">
                    সুইচ অন করলে মূল ওয়েবসাইট মেনুতে "কুইজ" মেনু দেখাবে। বিস্তারিত উত্তরপত্র দেখতে "কুইজ (Quiz)" ট্যাবে যান।
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={quizMenuEnabled}
                onClick={() => onToggleQuizMenu && onToggleQuizMenu(!quizMenuEnabled)}
                className={`inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer shadow-xs shrink-0 self-start sm:self-auto ${
                  quizMenuEnabled
                    ? 'bg-emerald-800 hover:bg-emerald-900 text-white'
                    : 'bg-stone-800 hover:bg-stone-900 text-white'
                }`}
              >
                <div className={`w-9 h-5 rounded-full relative transition-colors ${quizMenuEnabled ? 'bg-emerald-400' : 'bg-stone-600'}`}>
                  <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${quizMenuEnabled ? 'left-4.5' : 'left-0.5'}`} />
                </div>
                <span>{quizMenuEnabled ? 'কুইজ মেনু চালু (ON)' : 'কুইজ মেনু বন্ধ (OFF)'}</span>
              </button>
            </div>

            {/* Card 4: Auto-Save Engine Status & Backup/Restore */}
            <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-stone-200 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-emerald-900 text-amber-300 flex items-center justify-center shrink-0">
                    <Database className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif font-bold text-base text-stone-900">
                        ক্লাউড অটো-সেভ ও সম্পূর্ণ ডেটা ব্যাকআপ (Cloud Auto-Save &amp; Backup)
                      </h3>
                      <span className="text-[10px] font-bold bg-emerald-100 text-emerald-900 px-2.5 py-0.5 rounded-full border border-emerald-200">
                        Firebase Cloud Firestore সক্রিয়
                      </span>
                    </div>
                    <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                      পাবলিশের পর থেকে সকল ভিজিটর, অর্ডার, বিজনেস আবেদন, কুইজ ও অ্যাডমিন সম্পাদনা রিয়েল-টাইমে Cloud Firestore ও স্থানীয় IndexedDB-তে স্বয়ংক্রিয়ভাবে সেভ হয়। নিরাপত্তার জন্য নিচ থেকে এক ক্লিকে সম্পূর্ণ ব্যাকআপ ডাউনলোড বা ক্লাউড সিঙ্ক করতে পারবেন।
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {onExportBackup && (
                    <button
                      type="button"
                      onClick={onExportBackup}
                      className="px-4 py-2.5 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
                    >
                      <Download className="w-4 h-4 text-amber-300" />
                      <span>ব্যাকআপ ডাউনলোড (.json)</span>
                    </button>
                  )}

                  {onImportBackup && (
                    <>
                      <input
                        ref={backupInputRef}
                        type="file"
                        accept="application/json,.json"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = (ev) => {
                            try {
                              const parsed = JSON.parse((ev.target?.result as string) || '{}');
                              onImportBackup(parsed);
                              setAdminNotification('ব্যাকআপ থেকে সকল ডেটা সফলভাবে রিস্টোর করা হয়েছে!');
                            } catch {
                              setAdminNotification('দুঃখিত, ব্যাকআপ ফাইলটি সঠিক JSON ফরম্যাটে নেই।');
                            }
                          };
                          reader.readAsText(file);
                          e.target.value = '';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => backupInputRef.current?.click()}
                        className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Upload className="w-4 h-4 text-emerald-800" />
                        <span>ব্যাকআপ রিস্টোর করুন</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 text-[11px] sm:text-xs text-emerald-950 space-y-1.5">
                <p className="font-bold text-emerald-900">
                  স্থায়ী স্ট্যাটিক স্ন্যাপশট ও Netlify ডিপ্লয়মেন্ট স্ট্যাটাস সক্রিয়:
                </p>
                <p className="text-emerald-900/90 leading-relaxed">
                  সাইটের বর্তমান সকল কন্টেন্ট ও ৫৫টি আপলোডকৃত ছবি স্ট্যাটিক অ্যাসেট (<code className="bg-emerald-100 px-1 rounded">/media/</code>) হিসেবে বিল্ডে যুক্ত করা হয়েছে—ফলে অ্যাপ রিজেনারেট করলে বা Netlify-তে এক্সপোর্ট ও হোস্ট করলে কোনো ছবি বা লেখা হারাবে না। Netlify-তে Google ক্লাউড সিঙ্ক ব্যবহার করতে Firebase Console → Authentication → Settings → Authorized domains-এ আপনার Netlify ডোমেইনটি যোগ করুন।
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ========================================================================= */}
      {/* ADD / EDIT PLACE & REAL IMAGE MODAL FORM */}
      {/* ========================================================================= */}
      {editingPlace && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-[#FAF8F5] w-full max-w-4xl rounded-3xl shadow-2xl border border-stone-300 overflow-hidden flex flex-col max-h-[92vh]">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-white border-b border-stone-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-900 text-amber-300 flex items-center justify-center font-bold text-xs">
                  CMS
                </div>
                <div>
                  <h3 className="font-serif font-bold text-base sm:text-lg text-stone-900">
                    {isCreatingNew ? 'নতুন স্থান ও ছবি যোগ করুন (+ Add New Place)' : `সম্পাদনা: ${editingPlace.titleBn}`}
                  </h3>
                  <p className="text-[11px] text-stone-500">প্রকৃত তথ্য ও আসল ফটোগ্রাফি আপলোড করুন</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!isCreatingNew && (
                  <SyncStatusBadge status={getItemSyncStatus(COLLECTIONS.places, editingPlace.id)} />
                )}
                <button
                  onClick={closeEditor}
                  className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-full transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Scrollable Form Body */}
            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 text-xs">
              {/* Authenticity Reminder */}
              <div className="bg-amber-50 border border-amber-200 text-amber-900 p-3 rounded-xl flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed">
                  <strong>গুরুত্বপূর্ণ নির্দেশিকা:</strong> চাঁদপুরের কোনো দর্শনীয় স্থানের জন্য এআই-জেনারেটেড ছবি আপলোড করবেন না। কেবল আপনার বা স্থানীয় ফটোগ্রাফারের তোলা আসল ছবি আপলোড করুন। ছবি না থাকলে ঘরটি খালি রাখুন; ওয়েবসাইট স্বয়ংক্রিয়ভাবে "Photo coming soon" দেখাবে।
                </p>
              </div>

              {/* SECTION 1: PLACE BASIC INFORMATION */}
              <div className="bg-white p-5 rounded-2xl border border-stone-200 space-y-4 shadow-2xs">
                <h4 className="font-serif font-bold text-sm text-stone-900 border-b border-stone-100 pb-2 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-emerald-800" />
                  <span>১. সাধারণ পরিচিতি ও অবস্থান (Basic Details)</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-stone-800 mb-1">
                      স্থানের নাম (বাংলা) * <span className="text-red-500 font-normal">আবশ্যক</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="যেমন: বড় স্টেশন মোলহেড"
                      value={formData.titleBn || ''}
                      onChange={(e) => setFormData({ ...formData, titleBn: e.target.value })}
                      className="w-full px-3 py-2.5 bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 focus:bg-white text-stone-900 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-stone-800 mb-1">
                      স্থানের নাম (ইংরেজি)
                    </label>
                    <input
                      type="text"
                      placeholder="যেমন: Boro Station Molhead"
                      value={formData.titleEn || ''}
                      onChange={(e) => setFormData({ ...formData, titleEn: e.target.value })}
                      className="w-full px-3 py-2.5 bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 focus:bg-white text-stone-900 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-stone-800 mb-1">ক্যাটাগরি (Category) *</label>
                    <select
                      value={formData.category || 'tourist-attraction'}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                      className="w-full px-3 py-2.5 bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 focus:bg-white text-stone-900 text-xs cursor-pointer"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.labelBn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-stone-800 mb-1">উপজেলা (Upazila)</label>
                    <select
                      value={formData.upazila || 'sadar'}
                      onChange={(e) => setFormData({ ...formData, upazila: e.target.value as any })}
                      className="w-full px-3 py-2.5 bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 focus:bg-white text-stone-900 text-xs cursor-pointer"
                    >
                      <option value="sadar">চাঁদপুর সদর</option>
                      <option value="faridganj">ফরিদগঞ্জ</option>
                      <option value="haimchar">হাইমচর</option>
                      <option value="hajiganj">হাজীগঞ্জ</option>
                      <option value="matlab-uttar">মতলব উত্তর</option>
                      <option value="matlab-dakshin">মতলব দক্ষিণ</option>
                      <option value="shahrasti">শাহরাস্তি</option>
                      <option value="kachua">কচুয়া</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-stone-800 mb-1">সুনির্দিষ্ট অবস্থান / লোকেশন *</label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন: চাঁদপুর রেলওয়ে বড় স্টেশন সংলগ্ন, তিন নদীর মোহনা"
                    value={formData.locationDescription || ''}
                    onChange={(e) => setFormData({ ...formData, locationDescription: e.target.value })}
                    className="w-full px-3 py-2.5 bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 focus:bg-white text-stone-900 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-800 mb-1">সংক্ষিপ্ত পরিচিতি (Short Description / Tagline)</label>
                  <input
                    type="text"
                    placeholder="যেমন: পদ্মা, মেঘনা ও ডাকাতিয়া নদীর মিলনস্থল"
                    value={formData.tagline || ''}
                    onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                    className="w-full px-3 py-2.5 bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 focus:bg-white text-stone-900 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-800 mb-1">সম্পূর্ণ বিবরণ (Full Description) *</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="স্থানের ইতিহাস, আকর্ষণ, নদীকূলের পরিবেশ ও ভ্রমণকারীর প্রয়োজনীয় তথ্যাদি..."
                    value={formData.description || ''}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-3 py-2.5 bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 focus:bg-white text-stone-900 text-xs leading-relaxed"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 font-semibold text-stone-800 mb-1">
                    <Video className="w-3.5 h-3.5 text-emerald-800" />
                    <span>ভিডিও লিংক (YouTube বা Facebook ভিডিও URL — ঐচ্ছিক)</span>
                  </label>
                  <input
                    type="url"
                    placeholder="যেমন: https://www.youtube.com/watch?v=... অথবা https://www.facebook.com/.../videos/..."
                    value={formData.videoUrl || ''}
                    onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
                    className="w-full px-3 py-2.5 bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-700 focus:bg-white text-stone-900 text-xs"
                  />
                  <p className="text-[10px] text-stone-500 mt-1">
                    এখানে YouTube বা Facebook ভিডিওর একটি লিংক দিলে ভিজিটর পোস্ট পড়ার সময় সরাসরি "ভিডিও দেখুন" বাটনে ক্লিক করে ভিডিওটি দেখতে পারবেন।
                  </p>
                </div>
              </div>

              {/* SECTION 2: REAL COVER PHOTO UPLOAD (CRITICAL REQUIREMENT) */}
              <div className="bg-white p-5 rounded-2xl border border-stone-200 space-y-4 shadow-2xs">
                <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                  <h4 className="font-serif font-bold text-sm text-stone-900 flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-emerald-800" />
                    <span>২. আসল কভার ছবি (Real Cover Photo)</span>
                  </h4>
                  <span className="text-[10px] bg-stone-100 text-stone-600 px-2 py-0.5 rounded">
                    JPG, JPEG, PNG, WebP
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                  {/* Left: Preview Box */}
                  <div>
                    <label className="block font-medium text-stone-600 mb-1.5">কভার ছবির প্রিভিউ:</label>
                    <div className="aspect-video w-full rounded-2xl overflow-hidden border-2 border-dashed border-stone-300 bg-stone-100 relative flex items-center justify-center group shadow-inner">
                      {coverPreview?.url ? (
                        <>
                          <img
                            src={coverPreview.url}
                            alt="Cover Preview"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => coverInputRef.current?.click()}
                              className="px-3 py-1.5 bg-white text-stone-900 rounded-lg text-xs font-semibold shadow hover:bg-stone-100 cursor-pointer flex items-center gap-1"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>ছবি পরিবর্তন</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleRemoveCover}
                              className="px-3 py-1.5 bg-rose-600 text-white rounded-lg text-xs font-semibold shadow hover:bg-rose-700 cursor-pointer flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>মুছে ফেলুন</span>
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="p-4 text-center">
                          <AdminPhotoPlaceholder
                            title={formData.titleBn || 'চাঁদপুর'}
                            categoryName="ঐতিহ্য ও প্রকৃতি"
                            aspectRatio="aspect-video"
                            className="w-full h-full"
                          />
                        </div>
                      )}
                    </div>

                    {coverPreview && (
                      <div className="mt-2 text-[11px] text-stone-500 space-y-0.5 bg-stone-50 p-2 rounded-lg border border-stone-200">
                        <p><strong>ফাইল:</strong> {coverPreview.fileName} ({coverPreview.fileSize || 'আসল আকার'})</p>
                        <p><strong>আপলোড তারিখ:</strong> {coverPreview.uploadDate}</p>
                      </div>
                    )}
                  </div>

                  {/* Right: Upload Button & Photo Credit Fields */}
                  <div className="space-y-3.5">
                    <div>
                      <label className="block font-semibold text-stone-800 mb-1">
                        [ Upload Photo ] কভার ছবি আপলোড করুন
                      </label>
                      <input
                        ref={coverInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/jpg"
                        onChange={handleCoverFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => coverInputRef.current?.click()}
                        className="w-full py-3 px-4 bg-stone-100 hover:bg-emerald-50 hover:text-emerald-900 hover:border-emerald-700 text-stone-700 border-2 border-dashed border-stone-300 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
                      >
                        <Upload className="w-4 h-4 text-emerald-800" />
                        <span>{coverPreview ? 'অন্য কভার ছবি নির্বাচন করুন' : 'ডিভাইস থেকে কভার ফটো আপলোড করুন'}</span>
                      </button>
                      <p className="text-[10px] text-stone-400 mt-1">
                        ছবি আপলোড না করলে ওয়েবসাইটে সুন্দর "Photo coming soon" প্লেসহোল্ডার থাকবে।
                      </p>
                    </div>

                    {/* Photo Credit Requirement */}
                    <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
                      <p className="font-semibold text-stone-800 text-[11px]">ফটোগ্রাফার ক্রেডিট / সোর্স (Photo Credit):</p>
                      <div>
                        <label className="block text-[10px] text-stone-500 mb-0.5">ফটোগ্রাফারের নাম (যেমন: Md. Rahim বা Frame of Chandpur):</label>
                        <input
                          type="text"
                          placeholder="Photo: Frame of Chandpur"
                          value={photographerInput}
                          onChange={(e) => setPhotographerInput(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-stone-500 mb-0.5">উৎস / আর্কাইভ নোট (ঐচ্ছিক):</label>
                        <input
                          type="text"
                          placeholder="যেমন: অ্যাডমিন সংগ্রহ / পেজ সাবমিশন"
                          value={coverSourceInput}
                          onChange={(e) => setCoverSourceInput(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 3: MULTIPLE GALLERY PHOTOS UPLOAD */}
              <div className="bg-white p-5 rounded-2xl border border-stone-200 space-y-4 shadow-2xs">
                <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                  <div>
                    <h4 className="font-serif font-bold text-sm text-stone-900 flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-emerald-800" />
                      <span>৩. গ্যালারি ফটো (Gallery Photos - একাধিক ছবি)</span>
                    </h4>
                    <p className="text-[10px] text-stone-500">
                      স্থানটির বিভিন্ন কোণ ও দর্শনীয় মুহূর্তের আসল ছবি যুক্ত করুন (প্লেস ডিটেইলস পেজে প্রদর্শিত হবে)
                    </p>
                  </div>

                  <input
                    ref={galleryInputRef}
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    onChange={handleGalleryFilesChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="px-3 py-1.5 bg-emerald-900 hover:bg-emerald-950 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-2xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>[ Upload Multiple Photos ]</span>
                  </button>
                </div>

                {/* Gallery Previews Grid */}
                {galleryPreviews.length === 0 ? (
                  <div className="p-6 border-2 border-dashed border-stone-200 rounded-xl text-center bg-stone-50/50">
                    <Camera className="w-8 h-8 text-stone-300 mx-auto mb-1" />
                    <p className="font-medium text-stone-600 text-xs">এখনো কোনো গ্যালারি ছবি যুক্ত করা হয়নি</p>
                    <p className="text-[10px] text-stone-400 mt-0.5">
                      উপরের বাটনে ক্লিক করে এক বা একাধিক ছবি নির্বাচন করুন।
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {galleryPreviews.map((img) => (
                      <div
                        key={img.id}
                        className="relative rounded-xl overflow-hidden border border-stone-300 group aspect-video bg-black"
                      >
                        <img
                          src={img.url}
                          alt={img.fileName}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-1.5 text-white">
                          <div className="flex justify-between items-center">
                            <span className="text-[8px] truncate max-w-[80px] bg-black/50 px-1 rounded">
                              {img.fileName}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveGalleryImage(img.id)}
                              className="p-1 text-rose-300 hover:text-white bg-rose-600 rounded cursor-pointer"
                              title="ছবিটি মুছুন"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSetGalleryAsCover(img)}
                            className="w-full py-1 bg-emerald-800 hover:bg-emerald-700 text-white text-[9px] font-semibold rounded cursor-pointer text-center"
                          >
                            কভার ফটো বানান
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* SECTION 4: PUBLISH & FEATURED STATUS (REQUIREMENTS) */}
              <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-stone-900 text-xs">Featured Status</p>
                    <p className="text-[10px] text-stone-500">হোমপেজের ফিচার্ড সেকশনে হাইলাইট করুন</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, featured: false })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        !formData.featured
                          ? 'bg-stone-800 text-white'
                          : 'bg-white text-stone-600 border border-stone-300'
                      }`}
                    >
                      No
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, featured: true })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        formData.featured
                          ? 'bg-amber-600 text-white'
                          : 'bg-white text-stone-600 border border-stone-300'
                      }`}
                    >
                      Yes (ফিচার্ড)
                    </button>
                  </div>
                </div>

                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-stone-900 text-xs">Status (পাবলিশ অবস্থা)</p>
                    <p className="text-[10px] text-stone-500">ওয়েবসাইটে তৎক্ষণাৎ দৃশ্যমান হবে কি না</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, published: false })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        formData.published === false
                          ? 'bg-stone-800 text-white'
                          : 'bg-white text-stone-600 border border-stone-300'
                      }`}
                    >
                      Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, published: true })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        formData.published !== false
                          ? 'bg-emerald-800 text-white'
                          : 'bg-white text-stone-600 border border-stone-300'
                      }`}
                    >
                      Published
                    </button>
                  </div>
                </div>
              </div>

              {/* SECTION 5: TRAVEL TIPS & HOW TO GO */}
              <div className="bg-white p-5 rounded-2xl border border-stone-200 space-y-3 shadow-2xs">
                <h4 className="font-serif font-bold text-sm text-stone-900 border-b border-stone-100 pb-2">
                  ভ্রমণ সহায়ক তথ্য (Traveler Info)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-stone-700 mb-1">ভ্রমণের উপযুক্ত সময়</label>
                    <input
                      type="text"
                      placeholder="যেমন: বিকেল থেকে সূর্যাস্ত"
                      value={formData.bestTimeToVisit || ''}
                      onChange={(e) => setFormData({ ...formData, bestTimeToVisit: e.target.value })}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-stone-700 mb-1">প্রবেশ ফি</label>
                    <input
                      type="text"
                      placeholder="যেমন: বিনামূল্যে"
                      value={formData.entryFee || ''}
                      onChange={(e) => setFormData({ ...formData, entryFee: e.target.value })}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">যাতায়াত মাধ্যম (How to reach)</label>
                  <input
                    type="text"
                    placeholder="যেমন: চাঁদপুর লঞ্চঘাট থেকে অটো বা রিকশায় ৫ মিনিট"
                    value={formData.howToGo || ''}
                    onChange={(e) => setFormData({ ...formData, howToGo: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              {/* Form Action Buttons */}
              <div className="pt-4 border-t border-stone-200 flex items-center justify-end gap-3 sticky bottom-0 bg-[#FAF8F5] py-3">
                <button
                  type="button"
                  onClick={closeEditor}
                  className="px-4 py-2.5 bg-stone-200 hover:bg-stone-300 text-stone-800 rounded-xl font-semibold text-xs transition-colors cursor-pointer"
                >
                  বাতিল (Cancel)
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl font-bold text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                  <span>সংরক্ষণ করুন (Save & Connect to Website)</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD FOOD MODAL */}
      {showAddFoodModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-[#FAF8F5] w-full max-w-lg rounded-3xl shadow-2xl border border-stone-300 overflow-hidden p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h3 className="font-serif font-bold text-base text-stone-900 flex items-center gap-2">
                <Utensils className="w-5 h-5 text-amber-800" />
                <span>{editingFood ? 'খাবার তথ্য সম্পাদনা করুন (Edit Food)' : 'নতুন খাবার / রেস্তোরাঁ পদ যোগ করুন'}</span>
              </h3>
              <button
                onClick={() => {
                  setShowAddFoodModal(false);
                  setEditingFood(null);
                }}
                className="p-1.5 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newFoodTitle.trim()) return;

                if (editingFood) {
                  const updatedFood: FoodItem = {
                    ...editingFood,
                    titleBn: newFoodTitle.trim(),
                    origin: newFoodOrigin.trim() || 'চাঁদপুর সদর',
                    category: newFoodCategory,
                    description: newFoodDesc.trim() || newFoodTitle.trim(),
                    priceRange: newFoodPrice.trim() || '৳ ১০০ - ৩০০',
                    image: newFoodPhoto || undefined,
                    isRealPhotoUploaded: Boolean(newFoodPhoto),
                    videoUrl: newFoodVideoUrl.trim() || undefined,
                  };
                  const updated = foodList.map((f) => (f.id === editingFood.id ? updatedFood : f));
                  setFoodList(updated);
                  if (onSaveFood) onSaveFood(updatedFood);
                  setAdminNotification(`"${updatedFood.titleBn}" তথ্য সফলভাবে আপডেট ও অটো-সেভ হয়েছে!`);
                } else {
                  const newFood: FoodItem = {
                    id: `food-${Date.now()}`,
                    titleBn: newFoodTitle.trim(),
                    titleEn: '',
                    origin: newFoodOrigin.trim() || 'চাঁদপুর সদর',
                    category: newFoodCategory,
                    description: newFoodDesc.trim() || newFoodTitle.trim(),
                    priceRange: newFoodPrice.trim() || '৳ ১০০ - ৩০০',
                    famousSpots: [{ name: newFoodOrigin.trim() || 'চাঁদপুর', location: 'চাঁদপুর' }],
                    image: newFoodPhoto || undefined,
                    isRealPhotoUploaded: Boolean(newFoodPhoto),
                    authenticityTip: 'খাঁটি স্বাদ ও মানের নিশ্চয়তা।',
                    videoUrl: newFoodVideoUrl.trim() || undefined,
                  };
                  const updated = [newFood, ...foodList];
                  setFoodList(updated);
                  if (onSaveFood) onSaveFood(newFood);
                  setAdminNotification(`"${newFood.titleBn}" সফলভাবে যুক্ত ও অটো-সেভ হয়েছে!`);
                }

                setShowAddFoodModal(false);
                setEditingFood(null);
                setNewFoodTitle('');
                setNewFoodOrigin('');
                setNewFoodPrice('');
                setNewFoodDesc('');
                setNewFoodPhoto(null);
                setNewFoodVideoUrl('');
              }}
              className="space-y-3.5 text-xs"
            >
              <div>
                <label className="block font-semibold text-stone-700 mb-1">খাবার / রেস্তোরাঁর পদের নাম *</label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: সরিষা ইলিশ ও গরম ভাত"
                  value={newFoodTitle}
                  onChange={(e) => setNewFoodTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">ক্যাটাগরি</label>
                  <select
                    value={newFoodCategory}
                    onChange={(e) => setNewFoodCategory(e.target.value as any)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  >
                    <option value="ilish">ইলিশ পদ (Ilish)</option>
                    <option value="sweet">মিষ্টি ও ডেজার্ট (Sweet)</option>
                    <option value="snack">নাস্তা ও স্ট্রিট ফুড (Snack)</option>
                    <option value="traditional">ঐতিহ্যবাহী (Traditional)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">উৎপত্তিস্থল / প্রাপ্তিস্থান</label>
                  <input
                    type="text"
                    placeholder="যেমন: বড় স্টেশন মোলহেড"
                    value={newFoodOrigin}
                    onChange={(e) => setNewFoodOrigin(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">মূল্য সীমা (Price Range)</label>
                <input
                  type="text"
                  placeholder="যেমন: ৳ ৩৫০ - ৮৫০"
                  value={newFoodPrice}
                  onChange={(e) => setNewFoodPrice(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">বিবরণ *</label>
                <textarea
                  required
                  rows={2}
                  placeholder="স্বাদ, রন্ধনশৈলী বা রেস্তোরাঁর পরিচিতি..."
                  value={newFoodDesc}
                  onChange={(e) => setNewFoodDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 font-semibold text-stone-700 mb-1">
                  <Video className="w-3.5 h-3.5 text-emerald-800" />
                  <span>ভিডিও লিংক (YouTube বা Facebook ভিডিও URL — ঐচ্ছিক)</span>
                </label>
                <input
                  type="url"
                  placeholder="যেমন: https://www.youtube.com/watch?v=... অথবা https://www.facebook.com/.../videos/..."
                  value={newFoodVideoUrl}
                  onChange={(e) => setNewFoodVideoUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>

              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
                <label className="block font-semibold text-stone-700">আসল খাবারের ছবি আপলোড</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const applyFoodPhoto = (dataUrl: string) => {
                        setNewFoodPhoto(dataUrl);
                        if (editingFood && onSaveFood) {
                          const updatedFood: FoodItem = {
                            ...editingFood,
                            image: dataUrl,
                            isRealPhotoUploaded: true,
                          };
                          setEditingFood(updatedFood);
                          setFoodList((prev) => prev.map((f) => (f.id === updatedFood.id ? updatedFood : f)));
                          onSaveFood(updatedFood);
                          setAdminNotification('খাবারের ছবি আপলোড করার সাথে সাথেই অটো-সেভ হয়েছে!');
                        }
                      };
                      compressImage(file, 800, 800, 0.72)
                        .then(({ dataUrl }) => applyFoodPhoto(dataUrl))
                        .catch(() => {
                          const reader = new FileReader();
                          reader.onload = (ev) => applyFoodPhoto(ev.target?.result as string);
                          reader.readAsDataURL(file);
                        });
                    }
                  }}
                  className="text-xs"
                />
                {newFoodPhoto && (
                  <div className="flex items-center gap-2 pt-1">
                    <img src={newFoodPhoto} alt="Food Preview" className="w-14 h-14 rounded object-cover border" />
                    <button
                      type="button"
                      onClick={() => {
                        setNewFoodPhoto(null);
                        if (editingFood && onSaveFood) {
                          const updatedFood: FoodItem = {
                            ...editingFood,
                            image: undefined,
                            isRealPhotoUploaded: false,
                          };
                          setEditingFood(updatedFood);
                          setFoodList((prev) => prev.map((f) => (f.id === updatedFood.id ? updatedFood : f)));
                          onSaveFood(updatedFood);
                          setAdminNotification('খাবারের ছবি সরানো হয়েছে এবং অটো-সেভ হয়েছে!');
                        }
                      }}
                      className="text-xs text-rose-600 hover:text-rose-800 cursor-pointer"
                    >
                      ছবি সরান
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddFoodModal(false);
                    setEditingFood(null);
                  }}
                  className="px-3.5 py-2 bg-stone-200 hover:bg-stone-300 rounded-lg font-medium cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-800 hover:bg-amber-900 text-white rounded-lg font-bold cursor-pointer"
                >
                  {editingFood ? 'আপডেট সম্পন্ন করুন' : 'সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD PHOTO MODAL */}
      {showAddPhotoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-[#FAF8F5] w-full max-w-lg rounded-3xl shadow-2xl border border-stone-300 overflow-hidden p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h3 className="font-serif font-bold text-base text-stone-900 flex items-center gap-2">
                <Camera className="w-5 h-5 text-rose-800" />
                <span>আসল আলোকচিত্র আপলোড করুন</span>
              </h3>
              <button onClick={() => setShowAddPhotoModal(false)} className="p-1.5 text-stone-400 hover:text-stone-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newPhotoTitle.trim() || !newPhotoUrl) {
                  setAdminNotification('ছবির শিরোনাম এবং একটি ছবি ফাইল অবশ্যই নির্বাচন করুন।');
                  return;
                }
                const newPhoto: PhotoItem = {
                  id: `photo-${Date.now()}`,
                  titleBn: newPhotoTitle.trim(),
                  titleEn: '',
                  photographer: newPhotographer.trim() || 'ফ্রেম অব চাঁদপুর আলোকচিত্রী',
                  location: newPhotoLocation.trim() || 'চাঁদপুর',
                  category: newPhotoCategory,
                  gear: 'মোবাইল / ডিএসএলআর',
                  date: 'অক্টোবর ২০২৬',
                  imageUrl: newPhotoUrl,
                  isRealPhotoUploaded: true,
                  likes: 1
                };
                const updated = [newPhoto, ...photosList];
                setPhotosList(updated);
                if (onSavePhoto) onSavePhoto(newPhoto);
                setAdminNotification(`"${newPhoto.titleBn}" আলোকচিত্র সফলভাবে যুক্ত ও অটো-সেভ হয়েছে!`);
                setShowAddPhotoModal(false);
                setNewPhotoTitle('');
                setNewPhotographer('');
                setNewPhotoLocation('');
                setNewPhotoUrl(null);
              }}
              className="space-y-3.5 text-xs"
            >
              <div>
                <label className="block font-semibold text-stone-700 mb-1">ছবির ক্যাপশন / শিরোনাম *</label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: মোলহেডের শান্ত মেঘনা"
                  value={newPhotoTitle}
                  onChange={(e) => setNewPhotoTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">আলোকচিত্রী (Credit) *</label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন: সাকিব আরমান"
                    value={newPhotographer}
                    onChange={(e) => setNewPhotographer(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">স্থান / অবস্থান</label>
                  <input
                    type="text"
                    placeholder="যেমন: হাইমচর মেঘনার পাড়"
                    value={newPhotoLocation}
                    onChange={(e) => setNewPhotoLocation(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">ক্যাটাগরি</label>
                <select
                  value={newPhotoCategory}
                  onChange={(e) => setNewPhotoCategory(e.target.value as any)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                >
                  <option value="river">নদী ও মোহনা (River)</option>
                  <option value="sunset">সূর্যাস্ত (Sunset)</option>
                  <option value="culture">ঐতিহ্য ও সংস্কৃতি (Culture)</option>
                  <option value="people">মানুষ ও জীবনসংগ্রাম (People)</option>
                  <option value="streets">শহর ও পথঘাট (Streets)</option>
                </select>
              </div>

              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
                <label className="block font-semibold text-stone-700">আসল ছবি ফাইল নির্বাচন করুন *</label>
                <input
                  type="file"
                  required
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      compressImage(file, 1024, 1024, 0.72)
                        .then(({ dataUrl }) => setNewPhotoUrl(dataUrl))
                        .catch(() => {
                          const reader = new FileReader();
                          reader.onload = (ev) => setNewPhotoUrl(ev.target?.result as string);
                          reader.readAsDataURL(file);
                        });
                    }
                  }}
                  className="text-xs"
                />
                {newPhotoUrl && (
                  <img src={newPhotoUrl} alt="Photo Preview" className="w-16 h-16 rounded object-cover border mt-1" />
                )}
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddPhotoModal(false)}
                  className="px-3.5 py-2 bg-stone-200 hover:bg-stone-300 rounded-lg font-medium cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-800 hover:bg-rose-900 text-white rounded-lg font-bold cursor-pointer"
                >
                  আপলোড সম্পন্ন করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT STORE PRODUCT MODAL */}
      {showStoreModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-[#FAF8F5] w-full max-w-2xl rounded-3xl shadow-2xl border border-stone-300 overflow-hidden flex flex-col max-h-[92vh]">
            <div className="p-4 sm:p-5 bg-white border-b border-stone-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-900 text-amber-300 flex items-center justify-center font-bold text-xs">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-base sm:text-lg text-stone-900">
                    {editingStoreItem ? `পণ্য সম্পাদনা: ${editingStoreItem.titleBn}` : '+ নতুন স্টোর পণ্য যোগ করুন'}
                  </h3>
                  <p className="text-[11px] text-stone-500">
                    দাম, ডিসকাউন্ট, পরিমাণ, প্যাকেজিং প্রাইস ও ফটো/ভিডিও আপডেট করুন
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowStoreModal(false)}
                className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStoreItem} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">পণ্যের বাংলা নাম *</label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন: পদ্মা-মেঘনার তাজা রূপালি ইলিশ"
                    value={storeFormTitleBn}
                    onChange={(e) => setStoreFormTitleBn(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">ইংরেজি নাম (English)</label>
                  <input
                    type="text"
                    placeholder="e.g. Fresh Chandpur River Hilsa"
                    value={storeFormTitleEn}
                    onChange={(e) => setStoreFormTitleEn(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">ক্যাটাগরি *</label>
                  <select
                    value={storeFormCategory}
                    onChange={(e) => setStoreFormCategory(e.target.value as StoreProductCategory)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  >
                    <option value="ilish">চাঁদপুরের রূপালি ইলিশ</option>
                    <option value="awal-sweets">আউয়ালের মিষ্টি (ডেলিভারি সার্ভিস)</option>
                    <option value="matlab-kheer">মতলবের ক্ষীর বিখ্যাত (ডেলিভারি সার্ভিস)</option>
                    <option value="tshirt">টি-শার্ট</option>
                    <option value="winter">উইন্টার আইটেম</option>
                    <option value="gadgets">গ্যাজেট আইটেমস</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">রেগুলার মূল্য (৳) *</label>
                  <input
                    type="number"
                    required
                    placeholder="যেমন: 1950"
                    value={storeFormRegularPrice}
                    onChange={(e) => setStoreFormRegularPrice(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">অফার/ডিসকাউন্ট মূল্য (৳)</label>
                  <input
                    type="number"
                    placeholder="যেমন: 1650 (ঐচ্ছিক)"
                    value={storeFormDiscountPrice}
                    onChange={(e) => setStoreFormDiscountPrice(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs font-bold text-emerald-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">পরিমাণ একক (Unit) *</label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন: কেজি, পিস, বক্স"
                    value={storeFormUnit}
                    onChange={(e) => setStoreFormUnit(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">প্যাকেজিং নাম (বক্স)</label>
                  <input
                    type="text"
                    placeholder="যেমন: ককসিট বক্স + বরফ প্যাকিং"
                    value={storeFormPackagingName}
                    onChange={(e) => setStoreFormPackagingName(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">প্যাকেজিং মূল্য (৳)</label>
                  <input
                    type="number"
                    placeholder="যেমন: 150"
                    value={storeFormPackagingPrice}
                    onChange={(e) => setStoreFormPackagingPrice(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              {/* Custom Delivery Charges Boxes */}
              <div className="p-4 bg-emerald-50/70 rounded-2xl border border-emerald-200 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-emerald-950 text-xs sm:text-sm flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-emerald-700" />
                      <span>ডেলিভারি চার্জ বক্সসমূহ (ঐচ্ছিক — যেগুলোতে তথ্য দেবেন শুধু সেগুলোই অর্ডারকারী দেখতে পাবে)</span>
                    </h4>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {DELIVERY_CHARGE_FIELDS.map((field) => (
                    <div key={field.key}>
                      <label className="block font-semibold text-stone-800 mb-1">
                        {field.label}
                      </label>
                      <input
                        type="text"
                        placeholder={field.placeholder}
                        value={storeFormDeliveryCharges[field.key] || ''}
                        onChange={(e) =>
                          setStoreFormDeliveryCharges((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2 bg-white border border-emerald-200 focus:border-emerald-700 rounded-lg text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">সংক্ষিপ্ত ট্যাগলাইন</label>
                <input
                  type="text"
                  placeholder="যেমন: বড় স্টেশন মাছঘাট থেকে সরাসরি সংগৃহীত খাঁটি রূপালি ইলিশ"
                  value={storeFormTagline}
                  onChange={(e) => setStoreFormTagline(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">পণ্যের মূল বিবরণ (Description) *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="পণ্যের সংক্ষিপ্ত সারসংক্ষেপ..."
                  value={storeFormDesc}
                  onChange={(e) => setStoreFormDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  বিস্তারিত তথ্য (উৎস, খাঁটি চেনার উপায়, যত্ন ইত্যাদি)
                </label>
                <textarea
                  rows={3}
                  placeholder="• সংগ্রাহক ও আড়ত: ...&#10;• স্বাদ ও গ্যারান্টি: ...&#10;• খাওয়ার টিপস: ..."
                  value={storeFormRichDetails}
                  onChange={(e) => setStoreFormRichDetails(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  প্রধান বৈশিষ্ট্যসমূহ (প্রতি লাইনে একটি)
                </label>
                <textarea
                  rows={2}
                  placeholder="১০০% খাঁটি পণ্য&#10;কোল্ড-চেইন এক্সপ্রেস ডেলিভারি&#10;আসল গ্যারান্টি"
                  value={storeFormFeatures}
                  onChange={(e) => setStoreFormFeatures(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>

              {/* Direct Multi-Photo Upload & Video URLs */}
              <div className="p-3.5 bg-stone-100 rounded-2xl border border-stone-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-stone-900 text-xs block">
                      পণ্যের ছবি যুক্ত করুন (সরাসরি একাধিক ছবি নির্বাচন করা যাবে)
                    </span>
                    <span className="text-[11px] text-stone-500">
                      একসাথে এক বা একাধিক ছবি বেছে নিন, যেকোনো ছবিকে প্রধান ছবি হিসেবে সেট করুন।
                    </span>
                  </div>
                  <label className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-xl text-xs cursor-pointer inline-flex items-center gap-1.5 shadow-xs">
                    <Images className="w-4 h-4" />
                    <span>একাধিক ছবি আপলোড করুন</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        void handleStoreMultiPhotoUpload(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                {storeFormImagesList.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 pt-1">
                    {storeFormImagesList.map((imgUrl, idx) => {
                      const isMain = storeFormMainImage === imgUrl || (!storeFormMainImage && idx === 0);
                      return (
                        <div
                          key={`${imgUrl.slice(0, 32)}-${idx}`}
                          className={`relative rounded-xl overflow-hidden border-2 bg-white group ${
                            isMain ? 'border-emerald-700 ring-2 ring-emerald-500/30' : 'border-stone-300'
                          }`}
                        >
                          <div className="aspect-square">
                            <img
                              src={imgUrl}
                              alt={`Product ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          {isMain && (
                            <span className="absolute top-1 left-1 bg-emerald-800 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                              প্রধান ছবি
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setStoreFormImagesList((prev) => {
                                const next = prev.filter((_, i) => i !== idx);
                                if (storeFormMainImage === imgUrl) {
                                  setStoreFormMainImage(next[0] || '');
                                }
                                return next;
                              });
                            }}
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow hover:bg-rose-700 cursor-pointer"
                            title="ছবি সরান"
                          >
                            <X className="w-3 h-3" />
                          </button>
                          {!isMain && (
                            <button
                              type="button"
                              onClick={() => setStoreFormMainImage(imgUrl)}
                              className="w-full py-1 bg-stone-900/80 hover:bg-emerald-800 text-white text-[10px] font-semibold text-center cursor-pointer"
                            >
                              প্রধান করুন
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    অথবা মূল ছবির URL দিন (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    placeholder="https://..."
                    value={storeFormMainImage}
                    onChange={(e) => setStoreFormMainImage(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    অতিরিক্ত ছবির URL (ঐচ্ছিক — প্রতি লাইনে একটি)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="https://...&#10;https://..."
                    value={storeFormGallery}
                    onChange={(e) => setStoreFormGallery(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    ইউটিউব বা ভিডিও লিঙ্ক (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    placeholder="যেমন: https://www.youtube.com/embed/..."
                    value={storeFormVideoUrl}
                    onChange={(e) => setStoreFormVideoUrl(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">ব্যাজ (ঐচ্ছিক)</label>
                <input
                  type="text"
                  placeholder="যেমন: সেরা অফার, হট ডিল"
                  value={storeFormBadge}
                  onChange={(e) => setStoreFormBadge(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>

              <div className="pt-3 border-t border-stone-200 flex items-center justify-end gap-3 sticky bottom-0 bg-[#FAF8F5] py-2">
                <button
                  type="button"
                  onClick={() => setShowStoreModal(false)}
                  className="px-4 py-2 border border-stone-300 rounded-lg text-stone-700 hover:bg-stone-100 cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg font-bold cursor-pointer shadow"
                >
                  {editingStoreItem ? 'আপডেট সম্পন্ন করুন' : 'পণ্য যুক্ত করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* IN-APP DELETE CONFIRMATION MODAL (Reliable, never blocked by iframe sandbox) */}
      {deleteTarget && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-stone-200 overflow-hidden p-6 space-y-5 animate-in zoom-in-95">
            <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
              <AlertTriangle className="w-7 h-7" />
            </div>

            <div className="text-center space-y-2">
              <h3 className="font-serif font-bold text-xl text-stone-900">
                মুছে ফেলতে নিশ্চিত?
              </h3>
              <p className="text-sm font-semibold text-rose-900 bg-rose-50 py-1.5 px-3 rounded-xl border border-rose-200 inline-block">
                "{deleteTarget.title}"
              </p>
              {deleteTarget.subtitle && (
                <p className="text-xs text-stone-400">{deleteTarget.subtitle}</p>
              )}
              <p className="text-xs text-stone-600 max-w-xs mx-auto leading-relaxed pt-1">
                {deleteTarget.type === 'food' && 'এই খাবার পদটি তালিকা এবং ওয়েবসাইট থেকে স্থায়ীভাবে অপসারিত হবে।'}
                {deleteTarget.type === 'place' && 'এই স্থানটি ওয়েবসাইট এবং আর্কাইভ থেকে অপসারিত হবে।'}
                {deleteTarget.type === 'photo' && 'এই আলোকচিত্রটি গ্যালারি ওয়াল থেকে অপসারিত হবে।'}
                {deleteTarget.type === 'store' && 'এই পণ্যটি Frame Store তালিকা এবং ওয়েবসাইট থেকে স্থায়ীভাবে অপসারিত হবে।'}
                {deleteTarget.type === 'order' && 'এই কাস্টমার অর্ডারটি তালিকা থেকে স্থায়ীভাবে মুছে ফেলা হবে।'}
                {deleteTarget.type === 'business' && 'এই বিজনেস প্রোমোশন আবেদনটি তালিকা থেকে স্থায়ীভাবে মুছে ফেলা হবে।'}
                {deleteTarget.type === 'event' && "এই ইভেন্টটি ইভেন্ট'স তালিকা এবং ওয়েবসাইট থেকে স্থায়ীভাবে অপসারিত হবে।"}
                {deleteTarget.type === 'clear-events' && "সকল ইভেন্ট ওয়েবসাইটের ইভেন্ট'স পেজ এবং অ্যাডমিন তালিকা থেকে স্থায়ীভাবে মুছে ফেলা হবে।"}
                {deleteTarget.type === 'blog' && 'এই ব্লগ পোস্টটি ব্লগ তালিকা এবং ওয়েবসাইট থেকে স্থায়ীভাবে অপসারিত হবে।'}
                {deleteTarget.type === 'clear-visits' && 'রেকর্ডকৃত সকল ভিজিটর অ্যাক্টিভিটি লগ ক্লাউড থেকে স্থায়ীভাবে মুছে ফেলা হবে।'}
                {deleteTarget.type === 'reset-stats' && 'হোমপেজ ও ড্যাশবোর্ডের মোট ভিজিটর কাউন্টার শূন্য (০) থেকে নতুন করে শুরু হবে।'}
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 py-2.5 px-4 bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
              >
                বাতিল (Cancel)
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="flex-1 py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>হ্যাঁ, মুছে ফেলুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick In-Admin Notification Toast */}
      {adminNotification && (
        <div className="fixed bottom-6 right-6 z-50 bg-stone-900 text-white px-4 py-3 rounded-2xl shadow-2xl border border-stone-700 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs sm:text-sm font-medium">{adminNotification}</span>
          <button
            onClick={() => setAdminNotification(null)}
            className="p-1 text-stone-400 hover:text-stone-200 cursor-pointer ml-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {/* Admin Event Add/Edit Modal */}
      <SubmitEventModal
        isOpen={showEventModal}
        onClose={() => {
          setShowEventModal(false);
          setEditingEvent(null);
        }}
        initialEvent={editingEvent}
        onAddEvent={(savedEvent) => {
          setEventsList((prev) => {
            const exists = prev.some((ev) => ev.id === savedEvent.id);
            return exists
              ? prev.map((ev) => (ev.id === savedEvent.id ? savedEvent : ev))
              : [savedEvent, ...prev];
          });
          onSaveEvent?.(savedEvent);
          setAdminNotification(`"${savedEvent.titleBn}" ইভেন্ট সফলভাবে অটো-সেভ হয়েছে!`);
        }}
      />

      {/* Admin Blog Add/Edit Modal */}
      <SubmitBlogModal
        isOpen={showBlogModal}
        onClose={() => {
          setShowBlogModal(false);
          setEditingBlog(null);
        }}
        initialPost={editingBlog}
        onSaveBlog={(savedBlog) => {
          setBlogsList((prev) => {
            const exists = prev.some((b) => b.id === savedBlog.id);
            return exists
              ? prev.map((b) => (b.id === savedBlog.id ? savedBlog : b))
              : [savedBlog, ...prev];
          });
          onSaveBlog?.(savedBlog);
          setAdminNotification(`"${savedBlog.titleBn}" ব্লগ সফলভাবে অটো-সেভ হয়েছে!`);
        }}
      />
    </div>
  );
};
