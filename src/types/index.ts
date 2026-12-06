export type PageId =
  | 'home'
  | 'places'
  | 'amar-chandpur'
  | 'my-map'
  | 'stories'
  | 'blog'
  | 'events'
  | 'emergency'
  | 'food'
  | 'photography'
  | 'business'
  | 'about'
  | 'frame-store'
  | 'quiz'
  | 'admin'
  | 'admin-places'; // Dedicated Content Manager / Places & Images CMS

export interface ImageAttachment {
  id: string;
  url: string; // Base64 data URL or external asset URL
  fileName: string;
  fileSize?: string;
  uploadDate: string;
  photographer?: string;
  source?: string;
  caption?: string;
}

export type PlaceCategory =
  | 'historical'
  | 'religious'
  | 'natural'
  | 'tourist-attraction'
  | 'food'
  | 'architecture'
  | 'cultural'
  | 'other'
  | 'river'
  | 'nature'
  | 'monument'
  | 'culture';

export interface Place {
  id: string;
  titleBn: string;
  titleEn: string;
  tagline: string;
  category: PlaceCategory;
  upazila: 'sadar' | 'faridganj' | 'haimchar' | 'matlab-uttar' | 'matlab-dakshin' | 'hajiganj' | 'shahrasti' | 'kachua';
  upazilaNameBn: string;
  locationDescription: string;
  coordinates: { x: number; y: number; lat: number; lng: number };
  
  // Real CMS Image Management
  coverImage?: ImageAttachment | null;
  galleryImages: ImageAttachment[];
  videoUrl?: string;
  
  description: string;
  historicalContext?: string;
  bestTimeToVisit: string;
  entryFee: string;
  howToGo: string;
  tips: string[];
  
  // CMS Status Controls
  featured: boolean;
  published: boolean;
  updatedAt?: string;
}

export interface MapPin {
  id: string;
  title: string;
  note?: string;
  x: number;
  y: number;
  lat?: number;
  lng?: number;
  type: 'spot' | 'food' | 'stay' | 'photo' | 'transport';
  color?: string;
  visited?: boolean;
  order: number;
  imageUrl?: string;
}

export interface CustomMap {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  category: 'trip' | 'photo-walk' | 'food-trail' | 'heritage';
  pins: MapPin[];
  isDefault?: boolean;
}

export interface Story {
  id: string;
  titleBn: string;
  titleEn: string;
  excerpt: string;
  content: string[];
  author: string;
  authorRole: string;
  publishedDate: string;
  readTime: string;
  category: string;
  coverImage?: string;
  isRealPhotoUploaded: boolean;
  photoCredit?: string;
  quote?: string;
  tags: string[];
}

export type BlogCategory =
  | 'travel'
  | 'river-life'
  | 'food-culture'
  | 'history'
  | 'photography'
  | 'opinion';

export interface BlogPost {
  id: string;
  titleBn: string;
  titleEn?: string;
  excerpt: string;
  content: string[];
  author: string;
  authorRole: string;
  publishedDate: string;
  readTime: string;
  category: BlogCategory;
  coverImage?: string;
  galleryImages?: string[];
  videoUrl?: string;
  isRealPhotoUploaded: boolean;
  photoCredit?: string;
  quote?: string;
  tags: string[];
  featured?: boolean;
  createdAt?: string;
}

export interface LocalEvent {
  id: string;
  titleBn: string;
  titleEn: string;
  dateStr: string;
  timeStr: string;
  venueBn: string;
  category: 'festival' | 'cultural' | 'fair' | 'photography' | 'sports';
  description: string;
  organizer: string;
  entry: string;
  coverImage?: string;
  galleryImages?: string[];
  videoUrl?: string;
  contact?: string;
  createdAt?: string;
  isRealPhotoUploaded: boolean;
  highlight?: boolean;
  status: 'upcoming' | 'ongoing' | 'annual' | 'past';
}

export interface FoodItem {
  id: string;
  titleBn: string;
  titleEn: string;
  origin: string;
  category: 'ilish' | 'sweet' | 'snack' | 'traditional';
  upazila?: 'sadar' | 'faridganj' | 'haimchar' | 'matlab-uttar' | 'matlab-dakshin' | 'hajiganj' | 'shahrasti' | 'kachua';
  upazilaNameBn?: string;
  description: string;
  priceRange: string;
  famousSpots: { name: string; location: string; note?: string }[];
  image?: string;
  isRealPhotoUploaded: boolean;
  photoCredit?: string;
  authenticityTip: string;
  videoUrl?: string;
}

export interface PhotoItem {
  id: string;
  titleBn: string;
  titleEn: string;
  photographer: string;
  category: 'river' | 'sunset' | 'culture' | 'people' | 'streets';
  location: string;
  gear: string;
  date: string;
  imageUrl?: string;
  isRealPhotoUploaded: boolean;
  likes: number;
  featured?: boolean;
}

export interface BusinessPackage {
  id: string;
  nameBn: string;
  nameEn: string;
  tagline: string;
  features: string[];
  recommendedFor: string;
  priceNote: string;
  popular?: boolean;
}

export type BusinessPromotionStatus = 'pending' | 'contacted' | 'approved' | 'rejected';

export interface BusinessPromotionApplication {
  id: string;
  referenceNo: string;
  packageId: string;
  packageNameBn: string;
  businessName: string;
  businessType: string;
  businessTypeLabelBn: string;
  ownerName: string;
  phone: string;
  location: string;
  message: string;
  status: BusinessPromotionStatus;
  adminNote?: string;
  submittedAt: string;
}

export type StoreProductCategory =
  | 'ilish'          // চাঁদপুরের রূপালি ইলিশ
  | 'awal-sweets'    // আউয়ালের মিষ্টি (ডেলিভারি সার্ভিস)
  | 'matlab-kheer'   // মতলবের ক্ষীর বিখ্যাত (ডেলিভারি সার্ভিস)
  | 'tshirt'         // টি-শার্ট
  | 'winter'         // উইন্টার আইটেম
  | 'gadgets';       // গ্যাজেট আইটেমস

export interface StorePackagingOption {
  id: string;
  nameBn: string;
  price: number;
  description?: string;
  recommended?: boolean;
}

export interface StoreDeliveryZones {
  chandpur: { nameBn: string; fee: number; estimatedTime: string };
  dhaka: { nameBn: string; fee: number; estimatedTime: string };
  nationwide: { nameBn: string; fee: number; estimatedTime: string };
}

export interface CustomDeliveryCharges {
  courier?: string;                  // কুরিয়ার ডেলিভারি চার্জ
  home?: string;                     // হোম ডেলিভারি চার্জ
  chandpurUpazilas?: string;         // চাঁদপুর জেলার সকল উপজেলার জন্য চার্জ
  outsideChandpurCourier?: string;   // চাঁদপুর জেলার বাহিরে কুরিয়ার ডেলিভারি চার্জ
}

export interface StoreProduct {
  id: string;
  titleBn: string;
  titleEn: string;
  category: StoreProductCategory;
  categoryNameBn: string;
  regularPrice: number;
  discountPrice?: number;
  unit: string; // যেমন: 'কেজি', 'পিস', 'বক্স', 'জোড়া'
  minQuantity?: number;
  quantityStep?: number;
  tagline: string;
  description: string;
  richDetails?: string;
  features: string[];
  mainImage: string;
  galleryImages: string[];
  videoUrl?: string;
  videoTitle?: string;
  packagingOptions: StorePackagingOption[];
  deliveryZones: StoreDeliveryZones;
  customDeliveryCharges?: CustomDeliveryCharges;
  badge?: string;
  inStock: boolean;
}

export type StoreOrderStatus = 'pending' | 'confirmed' | 'delivered' | 'cancelled';

export interface StoreOrder {
  id: string;
  orderReference: string;
  productId: string;
  productTitleBn: string;
  productCategoryNameBn?: string;
  unit: string;
  unitPrice: number;
  quantity: number;
  itemsTotal: number;
  packagingName: string;
  packagingCost: number;
  deliveryOptionKey?: string;
  deliveryOptionLabel: string;
  deliveryChargeText: string;
  deliveryCost: number;
  savings: number;
  grandTotal: number;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerNote?: string;
  status: StoreOrderStatus;
  createdAt: string;
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: [string, string, string, string];
  correctIndex: number; // 0: ক, 1: খ, 2: গ, 3: ঘ
}

export type QuizProfession =
  | 'স্টুডেন্ট'
  | 'চাকরিজীবী'
  | 'উদ্যোক্তা'
  | 'শিক্ষিত বেকার'
  | 'অন্যান্য পেশা';

export interface QuizConfig {
  title: string;
  subtitle: string;
  durationMinutes: number;
}

export interface QuizSubmission {
  id: string;
  fullName: string;
  profession: string;
  mobile: string;
  email?: string;
  photoUrl?: string;
  answers: Record<number, number>; // questionId -> optionIndex (0..3)
  questionsSnapshot?: QuizQuestion[];
  score: number;
  totalQuestions: number;
  timeTakenSeconds: number;
  submittedAt: string;
  autoSubmitted?: boolean;
  deviceId?: string;
  deviceFingerprint?: string;
  networkIp?: string;
  deviceSummary?: string;
  lotteryExcluded?: boolean;
}

export interface QuizLotteryWinner {
  submissionId: string;
  fullName: string;
  profession: string;
  score: number;
  totalQuestions: number;
  timeTakenSeconds: number;
  rank: number;
}

export interface QuizLotteryDrawRecord {
  id: string;
  drawnAt: string;
  drawNumberToday: number;
  eligiblePoolCount: number;
  poolScopeLabel: string;
  winners: QuizLotteryWinner[];
}

export interface QuizLotteryState {
  todayDate: string; // YYYY-MM-DD (local date)
  todayDrawCount: number; // Max 5 draws per day
  latestDraw: QuizLotteryDrawRecord | null;
  history: QuizLotteryDrawRecord[];
  updatedAt: string;
}

export interface VisitorStats {
  totalVisits: number;
  todayVisits: number;
  todayDate: string;
  updatedAt: string;
}

export interface SiteVisit {
  id: string;
  sessionId: string;
  page: string;
  pageLabelBn: string;
  dateStr: string;
  deviceType: 'mobile' | 'tablet' | 'desktop';
  referrerHost: string;
  createdAt: string;
}

