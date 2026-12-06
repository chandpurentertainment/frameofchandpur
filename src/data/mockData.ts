import { Place, Story, LocalEvent, FoodItem, PhotoItem, CustomMap, BusinessPackage, StoreProduct, StoreProductCategory } from '../types';
import {
  BUNDLED_PLACES,
  BUNDLED_FOODS,
  BUNDLED_EVENTS,
  BUNDLED_PHOTOS,
  BUNDLED_STORE_PRODUCTS,
  BUNDLED_BUSINESS_PACKAGES,
} from './bundledSnapshot';

export const PLACES_DATA: Place[] = BUNDLED_PLACES;

export const STORIES_DATA: Story[] = [
  {
    id: 'story-meghna-fishermen',
    titleBn: 'মেঘনার বুক চিরে রূপালি শিকার: চাঁদপুরের জেলেদের জীবনগাঁথা',
    titleEn: 'Silver Hunt on the Meghna: Life of Chandpur Fishermen',
    excerpt: 'ভোরের কুয়াশা ভেদ করে জাল ফেলা, নদীর বুকে উত্তাল ঢেউয়ের সাথে লড়াই আর রূপালি ইলিশের রূপকথার মতো এক বাস্তবিক জীবন।',
    content: [
      'চাঁদপুরের মেঘনা নদী শুধু একটি জলধারা নয়, এটি লাখো মানুষের জীবনের প্রধান রক্তনালী। মাঝরাতে যখন পুরো শহর নিস্তব্ধ ঘুমিয়ে পড়ে, তখন মেঘনার জলে ভেসে ওঠে সারি সারি কাঠের নৌকা ও ট্রলারের টিমটিমে বাতি।',
      'জেলেরা জানান, ইলিশ শিকার কোনো সাধারণ কাজ নয়; নদীর স্রোতের গতি, চাঁদের তিথি আর বাতাসের অভিমুখ বুঝে তাদের জাল ফেলতে হয়। মেঘনা ও পদ্মার মিলনস্থলে নদীর গভীরতা ও লবণাক্ততার ভারসাম্য ইলিশকে দেয় তার অতুলনীয় স্বাদ।',
      'ঝড়-ঝাপটা উপেক্ষা করে নদী যাদের আশ্রয়, তাদের চোখেমুখে ক্লান্তি থাকলেও একটি খাঁটি চকচকে ইলিশ জালে উঠলে মুখে যে আলো ফোটে, তা ফ্রেম অব চাঁদপুরের ক্যামেরায় ধারণ করা অনন্য এক সম্পদ।'
    ],
    author: 'তানভীর আহমেদ',
    authorRole: 'চিফ স্টোরিটেলার, ফ্রেম অব চাঁদপুর',
    publishedDate: 'অক্টোবর ২০২৬',
    readTime: '৫ মিনিট পাঠ',
    category: 'নদী ও লোকজীবন',
    isRealPhotoUploaded: false,
    quote: 'নদীই আমাদের মা, নদীই আমাদের ঘর। মেঘনার ঢেউ না শুনলে আমাদের ঘুম আসে না।',
    tags: ['মেঘনা নদী', 'ইলিশ', 'জেলে জীবন', 'চাঁদপুর ঐতিহ্য']
  },
  {
    id: 'story-one-minute-icecream',
    titleBn: 'ওয়ান মিনিটের আইসক্রিম: অর্ধশতকের মিষ্টি নস্টালজিয়া',
    titleEn: 'One Minute Ice Cream: Half a Century of Nostalgia',
    excerpt: 'চাঁদপুর ভ্রমণে এসে ওয়ান মিনিটের আইসক্রিম না খেলে সফর যেন অপূর্ণই থেকে যায়।',
    content: [
      '১৯৬৫ সালের দিকে যাত্রা শুরু করা এই ঐতিহ্যবাহী দোকানটি আজ চাঁদপুরবাসীর আবেগের নাম। তৎকালীন সময়ে মাত্র এক মিনিটে গ্রাহকের সামনে স্পেশাল ভ্যানিলা আইসক্রিম পরিবেশন করার দ্রুততার কারণেই নাম হয়েছিল "ওয়ান মিনিট"।',
      'আজ অর্ধশত বছর পরেও সেই সনাতনী স্বাদ ধরে রাখা হয়েছে খাঁটি গাভীর দুধের ঘন মালাই আর বাদামের সংমিশ্রণে। কেবল স্থানীয়রা নন, দেশের বিভিন্ন প্রান্ত থেকে আগত ভ্রমণপিপাসুরা এখানে ঢুঁ মারেন স্বাদ নিতে।',
      'আধুনিক ব্র্যান্ডের ভিড়েও ওয়ান মিনিট আজও প্রমাণ করে—আন্তরিকতা আর ঐতিহ্যের স্বাদ কখনোই পুরনো হয় না।'
    ],
    author: 'ফারহানা ইসলাম',
    authorRole: 'কালচারাল রাইটার',
    publishedDate: 'সেপ্টেম্বর ২০২৬',
    readTime: '৪ মিনিট পাঠ',
    category: 'খাবার ও সংস্কৃতি',
    isRealPhotoUploaded: false,
    quote: 'দুধের খাঁটি মালাই আর বাদামের ঘ্রাণে প্রতি চামচে ফিরে আসে ছেলেবেলার সেই স্মৃতি।',
    tags: ['খাবার', 'চকবাজার', 'ঐতিহ্য', 'মিষ্টি']
  },
  {
    id: 'story-rupsha-legacy',
    titleBn: 'রূপসা জমিদার বাড়ির বিস্মৃত সিংহদ্বার ও লোককথার প্রতিধ্বনি',
    titleEn: 'Echoes of the Forgotten Lion Gate of Rupsha Estate',
    excerpt: 'আড়াইশ বছরের ক্ষয়ে যাওয়া লাল ইট, কারুকার্যময় স্তম্ভ আর প্রজাবৎসল রূপনারায়ণ রায়ের জমিদারি অধ্যায়।',
    content: [
      'চাঁদপুরের ফরিদগঞ্জ উপজেলার রূপসা গ্রামে পা রাখলেই মনে হবে সময় যেন হঠাৎ থমকে গেছে। একদা এই সিংহদ্বারের সামনে ছিল পাইক-পেয়াদার পদচারণা ও রাজসিক শানশওকত।',
      'প্রাসাদের কারুকার্যময় দেওয়াল আর বিশাল নাটমন্দিরের ধ্বংসাবশেষ এখনো জানান দেয় সেই আভিজাত্যের কথা। স্থানীয় প্রবীণরা বলেন, জমিদার পরিবারের দানশীলতা ও শিক্ষা বিস্তারের বহু ইতিহাস মিশে আছে এ মাটির সঙ্গে।',
      'সংরক্ষণের অভাবে বাড়িটির অনেক অংশ আজ ক্ষয়ে যাচ্ছে, তবে ইতিহাসের অনুরাগীদের জন্য এটি এখনও চাঁদপুরের অন্যতম সেরা অন্বেষণ ক্ষেত্র।'
    ],
    author: 'মুনতাসির মাহিম',
    authorRole: 'হেরিটেজ গবেষক',
    publishedDate: 'আগস্ট ২০২৬',
    readTime: '৬ মিনিট পাঠ',
    category: 'ইতিহাস ও প্রত্নতত্ত্ব',
    isRealPhotoUploaded: false,
    tags: ['জমিদার বাড়ি', 'ফরিদগঞ্জ', 'প্রত্নতত্ত্ব', 'ইতিহাস']
  }
];

export const EVENTS_DATA: LocalEvent[] = BUNDLED_EVENTS;

export const FOOD_DATA: FoodItem[] = BUNDLED_FOODS;

export const PHOTOS_DATA: PhotoItem[] = BUNDLED_PHOTOS;

export const INITIAL_CUSTOM_MAPS: CustomMap[] = [
  {
    id: 'map-1day-tour',
    title: '১ দিনের আদর্শ চাঁদপুর ভ্রমণ রুট',
    description: 'লঞ্চে ঢাকা থেকে ভোরবেলায় এসে মোলহেড, ইলিশ স্বাদ, প্রাচীন জমিদার বাড়ি ঘুরে সন্ধ্যায় ফেরা।',
    createdAt: '2026-09-15',
    updatedAt: '2026-10-01',
    category: 'trip',
    isDefault: true,
    pins: [
      { id: 'pin-1', title: 'চাঁদপুর লঞ্চ ঘাট আগমন', note: 'সকাল ৯:০০ - ঘাটে নেমে সকালের নাস্তা', x: 39, y: 55, type: 'transport', color: '#0f766e', visited: true, order: 1 },
      { id: 'pin-2', title: 'বড় স্টেশন মোলহেড', note: 'সকাল ১০:৩০ - তিন নদীর মোহনা ও রক্তধারা স্মৃতিসৌধ দর্শন', x: 38, y: 52, type: 'spot', color: '#0369a1', visited: true, order: 2 },
      { id: 'pin-3', title: 'মোহনায় ইলিশ ভাজা লাঞ্চ', note: 'দুপুর ১:০০ - হোটেল ধানসিঁড়িতে গরম ইলিশ ভাজা', x: 37, y: 53, type: 'food', color: '#b45309', visited: false, order: 3 },
      { id: 'pin-4', title: 'ওয়ান মিনিটের আইসক্রিম', note: 'দুপুর ২:৩০ - ঐতিহ্যবাহী আইসক্রিম টেস্ট', x: 44, y: 50, type: 'food', color: '#b45309', visited: false, order: 4 },
      { id: 'pin-5', title: 'রূপসা জমিদার বাড়ি', note: 'বিকেল ৪:০০ - প্রাচীন কারুকার্যময় স্থাপত্য পরিদর্শন', x: 58, y: 72, type: 'spot', color: '#4338ca', visited: false, order: 5 },
      { id: 'pin-6', title: 'লঞ্চ ঘাটে ফেরা ও ঢাকা যাত্রা', note: 'সন্ধ্যা ৬:৩০ - সন্ধ্যা লঞ্চে ঢাকার উদ্দেশ্যে রওনা', x: 39, y: 55, type: 'transport', color: '#0f766e', visited: false, order: 6 }
    ]
  },
  {
    id: 'map-photo-walk',
    title: 'নদী ও ঐতিহ্যের ফটোওয়াক ট্রেইল',
    description: 'আলোকচিত্রীদের জন্য মেঘনার চর, বড় স্টেশন ও সূর্যাস্তের সেরা ফ্রেম ধারণের বিশেষ ম্যাপ।',
    createdAt: '2026-09-20',
    updatedAt: '2026-10-04',
    category: 'photo-walk',
    pins: [
      { id: 'p-1', title: 'ভোরের মাছঘাট ফটোশুট', note: 'সকাল ৬:০০ - নিলামের অভিব্যক্তি ও আলো', x: 40, y: 56, type: 'photo', color: '#d97706', visited: true, order: 1 },
      { id: 'p-2', title: 'ডাকাতিয়া রিভারব্রিজ ভিউ', note: 'সকাল ৮:০০ - নদীর প্যানোরামা ফ্রেম', x: 43, y: 52, type: 'photo', color: '#d97706', visited: false, order: 2 },
      { id: 'p-3', title: 'হাইমচর চরের কাশবন', note: 'বিকেল ৩:৩০ - কাশফুল ও বালুচরের দৃশ্য', x: 42, y: 88, type: 'photo', color: '#059669', visited: false, order: 3 },
      { id: 'p-4', title: 'মোলহেড গোল্ডেন আওয়ার', note: 'বিকেল ৫:১৫ - তিন নদীর মিলনস্থলের সূর্যাস্ত', x: 38, y: 52, type: 'photo', color: '#dc2626', visited: false, order: 4 }
    ]
  }
];

export const BUSINESS_PACKAGES: BusinessPackage[] = BUNDLED_BUSINESS_PACKAGES;

export const INITIAL_STORE_PRODUCTS: StoreProduct[] = BUNDLED_STORE_PRODUCTS;

export const STORE_CATEGORIES: { id: StoreProductCategory | 'all'; nameBn: string; count?: number }[] = [
  { id: 'all', nameBn: 'সব পণ্য' },
  { id: 'ilish', nameBn: 'চাঁদপুরের রূপালি ইলিশ' },
  { id: 'awal-sweets', nameBn: 'আউয়ালের মিষ্টি (ডেলিভারি সার্ভিস)' },
  { id: 'matlab-kheer', nameBn: 'মতলবের ক্ষীর বিখ্যাত (ডেলিভারি সার্ভিস)' },
  { id: 'tshirt', nameBn: 'টি-শার্ট' },
  { id: 'winter', nameBn: 'উইন্টার আইটেম' },
  { id: 'gadgets', nameBn: 'গ্যাজেট আইটেমস' }
];
