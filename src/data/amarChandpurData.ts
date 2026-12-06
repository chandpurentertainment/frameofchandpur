import { Place } from '../types';

export type UpazilaId =
  | 'sadar'
  | 'faridganj'
  | 'haimchar'
  | 'hajiganj'
  | 'kachua'
  | 'matlab-dakshin'
  | 'matlab-uttar'
  | 'shahrasti';

export type VisitStatus = 'unvisited' | 'visited' | 'wishlist';

export interface CuratedSpot {
  id: string;
  titleBn: string;
  locationBn: string;
  categoryBn: string;
  highlightBn: string;
  mapCoords: { x: number; y: number }; // 0..100 percentage on map canvas
  linkedPlaceId?: string;
}

export interface UpazilaInfo {
  id: UpazilaId;
  order: number;
  nameBn: string;
  taglineBn: string;
  summaryBn: string;
  riverOrIdentityBn: string;
  famousFoodBn: string;
  svgPath: string;
  labelCoords: { x: number; y: number }; // in 0..520 x 0..550 viewBox
  spots: CuratedSpot[];
}

export interface MergedUpazilaSpot extends CuratedSpot {
  linkedPlace?: Place;
  isAdminAdded?: boolean;
}

export const CHANDPUR_UPAZILAS: UpazilaInfo[] = [
  {
    id: 'sadar',
    order: 1,
    nameBn: 'চাঁদপুর সদর',
    taglineBn: 'পদ্মা, মেঘনা ও ডাকাতিয়ার মিলনস্থল এবং ইলিশের বাণিজ্যিক রাজধানী',
    summaryBn:
      'তিন নদীর মোহনা মোলহেড, শতবর্ষী নদী বন্দর, ইলিশের ঐতিহাসিক আড়ত এবং মুক্তিযুদ্ধের স্মৃতিস্তম্ভে সমৃদ্ধ চাঁদপুরের প্রাণকেন্দ্র।',
    riverOrIdentityBn: 'পদ্মা-মেঘনা-ডাকাতিয়া মোহনা',
    famousFoodBn: 'সরষে ইলিশ, বড় স্টেশন ইলিশ ভাজা, ওয়ান মিনিট আইসক্রিম',
    svgPath:
      'M138,215 L235,205 L248,255 L232,315 L170,330 L125,295 L118,245 Z',
    labelCoords: { x: 184, y: 268 },
    spots: [
      {
        id: 'spot-boro-station-molhead',
        titleBn: 'বড় স্টেশন মোলহেড (তিন নদীর মোহনা)',
        locationBn: 'বড় স্টেশন, মেঘনার তীর, চাঁদপুর সদর',
        categoryBn: 'নদী ও মোহনা',
        highlightBn: 'পদ্মা, মেঘনা ও ডাকাতিয়ার মিলনস্থল এবং সূর্যাস্ত দর্শনের সেরা জায়গা।',
        mapCoords: { x: 26, y: 48 },
        linkedPlaceId: 'boro-station-molhead',
      },
      {
        id: 'spot-mini-coxsbazar',
        titleBn: 'চাঁদপুরের মিনি কক্সবাজার (মেঘনার চর)',
        locationBn: 'রাজরাজেশ্বর ইউনিয়ন, পদ্মা-মেঘনা মোহনা',
        categoryBn: 'প্রকৃতি ও চর',
        highlightBn: 'নদীর বুকে জেগে ওঠা বিস্তীর্ণ সাদা বালুচর ও সৈকতের আবহ।',
        mapCoords: { x: 21, y: 54 },
        linkedPlaceId: 'chandpur-mini-coxsbazar',
      },
      {
        id: 'spot-roktodhara-ongikar',
        titleBn: 'রক্তধারা ও অঙ্গীকার স্মৃতিস্তম্ভ',
        locationBn: 'মোলহেড ও মুক্তিযোদ্ধা সড়ক লেক চত্বর',
        categoryBn: 'মুক্তিযুদ্ধ স্মারক',
        highlightBn: '১৯৭১-এর মহান মুক্তিযুদ্ধের অমর স্মৃতি ও স্থাপত্যশৈলী।',
        mapCoords: { x: 33, y: 45 },
        linkedPlaceId: 'roktodhara-monument',
      },
      {
        id: 'spot-chandpur-machghat',
        titleBn: 'চাঁদপুর লঞ্চ ঘাট ও বড় স্টেশন মাছঘাট',
        locationBn: 'বড় স্টেশন রোড, চাঁদপুর সদর',
        categoryBn: 'ঐতিহ্য ও বন্দর',
        highlightBn: 'দেশের অন্যতম বৃহৎ রূপালি ইলিশের পাইকারি বাজার ও শতবর্ষী ঘাট।',
        mapCoords: { x: 35, y: 52 },
        linkedPlaceId: 'chandpur-launch-ghat',
      },
    ],
  },
  {
    id: 'faridganj',
    order: 2,
    nameBn: 'ফরিদগঞ্জ',
    taglineBn: 'জমিদার বাড়ি, প্রাচীন মঠ ও ডাকাতিয়া তীরবর্তী ঐতিহ্যের জনপদ',
    summaryBn:
      'ব্রিটিশ-মুঘল স্থাপত্যের রূপসা জমিদার বাড়ি, রহস্যময় লোহাগড় মঠ এবং ডাকাতিয়া নদীর শান্ত গ্রামীণ সৌন্দর্যে ভরপুর উপজেলা।',
    riverOrIdentityBn: 'ডাকাতিয়া নদী বিধৌত জনপদ',
    famousFoodBn: 'হাজী আউয়াল সুইটসের স্পঞ্জ রসগোল্লা ও মালাইকারি',
    svgPath:
      'M232,315 L322,300 L345,388 L295,446 L212,440 L185,375 Z',
    labelCoords: { x: 266, y: 374 },
    spots: [
      {
        id: 'spot-rupsha-zamindar-bari',
        titleBn: 'রূপসা জমিদার বাড়ি',
        locationBn: 'রূপসা ইউনিয়ন, ফরিদগঞ্জ',
        categoryBn: 'ঐতিহাসিক স্থাপত্য',
        highlightBn: 'আড়াইশ বছরের পুরোনো সিংহদুয়ার, নাটমন্দির ও বিশালাকার দীঘি।',
        mapCoords: { x: 54, y: 71 },
        linkedPlaceId: 'rupsha-zamindar-bari',
      },
      {
        id: 'spot-lohogor-moth',
        titleBn: 'ঐতিহাসিক লোহাগড় মঠ',
        locationBn: 'লোহাগড় গ্রাম, চান্দ্রা বাজার সড়ক, ফরিদগঞ্জ',
        categoryBn: 'প্রত্নতত্ত্ব',
        highlightBn: 'ডাকাতিয়ার কোল ঘেঁষে দাঁড়িয়ে থাকা শত বছরের সুউচ্চ মঠ ও বৈঠকখানা।',
        mapCoords: { x: 47, y: 65 },
        linkedPlaceId: 'lohogor-moth',
      },
      {
        id: 'spot-koroitoli-zamindar-bari',
        titleBn: 'কড়ৈতলী জমিদার বাড়ি',
        locationBn: 'কড়ৈতলী বাজার সংলগ্ন, ফরিদগঞ্জ',
        categoryBn: 'প্রাচীন ঐতিহ্য',
        highlightBn: 'প্রাচীন পোড়ামাটির নকশা ও কারুকার্যখচিত জমিদারি প্রাসাদ।',
        mapCoords: { x: 59, y: 64 },
      },
    ],
  },
  {
    id: 'haimchar',
    order: 3,
    nameBn: 'হাইমচর',
    taglineBn: 'মেঘনা উপকূল, মিষ্টি পান ও দিগন্তবিস্তৃত চরাঞ্চলের প্রকৃতি',
    summaryBn:
      'উত্তাল মেঘনা নদীর তীরে গ্রোয়েন বাঁধ, মনোরম সূর্যাস্ত, বিস্তীর্ণ সবুজ চরাঞ্চল আর জিআই ঐতিহ্যবাহী মিষ্টি পানের বরজ।',
    riverOrIdentityBn: 'মেঘনা তীর ও চরাঞ্চল',
    famousFoodBn: 'হাইমচরের ঐতিহ্যবাহী মিষ্টি পান ও তাজা নদীর মাছ',
    svgPath:
      'M125,295 L185,375 L212,440 L175,512 L105,495 L88,390 Z',
    labelCoords: { x: 146, y: 416 },
    spots: [
      {
        id: 'spot-haimchar-groen-bandh',
        titleBn: 'হাইমচর মেঘনা তীর রক্ষা বাঁধ ও গ্রোয়েন পয়েন্ট',
        locationBn: 'আলগী দুর্গাপুর, হাইমচর',
        categoryBn: 'নদী ও সূর্যাস্ত',
        highlightBn: 'মেঘনার বিশাল জলরাশির বুকে গোধূলির রক্তিম সূর্যাস্ত দেখার নিরিবিলি স্থান।',
        mapCoords: { x: 24, y: 74 },
      },
      {
        id: 'spot-char-bhairabi-pan',
        titleBn: 'চরভৈরবী লঞ্চঘাট ও ঐতিহ্যবাহী পানের বরজ',
        locationBn: 'চরভৈরবী, হাইমচর',
        categoryBn: 'লোকজীবন ও প্রকৃতি',
        highlightBn: 'সারি সারি মিষ্টি পানের বরজ ও নদীপাড়ের জেলে জীবনের জীবন্ত ছবি।',
        mapCoords: { x: 30, y: 84 },
      },
      {
        id: 'spot-nilkomol-ishanbala',
        titleBn: 'নীলকমল ও ঈশানবালা চরাঞ্চল',
        locationBn: 'নীলকমল ইউনিয়ন, হাইমচর',
        categoryBn: 'দ্বীপ ও চর',
        highlightBn: 'চারপাশে অথৈ মেঘনা আর সবুজ গ্রাম্য প্রকৃতির নির্মল পরিবেশ।',
        mapCoords: { x: 21, y: 86 },
      },
    ],
  },
  {
    id: 'hajiganj',
    order: 4,
    nameBn: 'হাজীগঞ্জ',
    taglineBn: 'শতবর্ষী বড় মসজিদ, জমিদার প্রাসাদ ও ডাকাতিয়ার বাণিজ্য নগরী',
    summaryBn:
      'উপমহাদেশ খ্যাত হাজীগঞ্জ ঐতিহাসিক বড় মসজিদ ও বড়কুল জমিদার বাড়ির জন্য পরিচিত একটি সমৃদ্ধ ঐতিহাসিক উপজেলা।',
    riverOrIdentityBn: 'ডাকাতিয়া তীরবর্তী ঐতিহ্য',
    famousFoodBn: 'হাজীগঞ্জের ঐতিহ্যবাহী রসমালাই ও ঘরোয়া পিঠা',
    svgPath:
      'M248,255 L345,235 L368,295 L322,300 L232,315 Z',
    labelCoords: { x: 302, y: 274 },
    spots: [
      {
        id: 'spot-hajiganj-boro-mosjid',
        titleBn: 'হাজীগঞ্জ ঐতিহাসিক বড় মসজিদ',
        locationBn: 'হাজীগঞ্জ বাজার, চাঁদপুর-কুমিল্লা মহাসড়ক',
        categoryBn: 'ধর্মীয় স্থাপত্য',
        highlightBn: '১৯৩১ সালে নির্মিত বাংলাদেশের অন্যতম বৃহৎ ও দৃষ্টিনন্দন জামে মসজিদ।',
        mapCoords: { x: 58, y: 49 },
        linkedPlaceId: 'hajiganj-grand-mosque',
      },
      {
        id: 'spot-borkul-zamindar-bari',
        titleBn: 'বড়কুল জমিদার বাড়ি (ভাগ্যিতা বাড়ি)',
        locationBn: 'বড়কুল গ্রাম, ডাকাতিয়ার দক্ষিণ পাড়, হাজীগঞ্জ',
        categoryBn: 'ঐতিহাসিক প্রাসাদ',
        highlightBn: 'চিনি-টিকরির কারুকার্য, শৌখিন পাকা পুকুর ও বাবা লোকনাথের মন্দির।',
        mapCoords: { x: 55, y: 53 },
        linkedPlaceId: 'borkul-zamindar-bari',
      },
      {
        id: 'spot-olipur-shahi-mosque',
        titleBn: 'অলিপুর আলমগীরী শাহী মসজিদ',
        locationBn: 'অলিপুর, হাজীগঞ্জ',
        categoryBn: 'মুঘল স্থাপত্য',
        highlightBn: 'মোঘল আমলের অনুপ্রেরণায় নির্মিত প্রাচীন পাঁচ গম্বুজবিশিষ্ট মসজিদ।',
        mapCoords: { x: 63, y: 47 },
      },
    ],
  },
  {
    id: 'kachua',
    order: 5,
    nameBn: 'কচুয়া',
    taglineBn: 'শতবর্ষী রথযাত্রা, প্রাচীন মঠ ও সবুজ উদ্যানের কৃষি সমৃদ্ধ উপজেলা',
    summaryBn:
      'সাচারের ঐতিহাসিক রথযাত্রা ও মন্দির, প্রাচীন জমিদার স্মৃতিচিহ্ন এবং আধুনিক কুল/বড়ই বাগানের জন্য সুপরিচিত উপজেলা।',
    riverOrIdentityBn: 'সাচার ঐতিহ্য ও গ্রামীণ প্রকৃতি',
    famousFoodBn: 'কচুয়ার সুস্বাদু রসালো বড়ই ও সাচারের ঐতিহ্যবাহী মিষ্টি',
    svgPath:
      'M325,132 L416,138 L442,232 L368,265 L345,235 L300,192 Z',
    labelCoords: { x: 374, y: 196 },
    spots: [
      {
        id: 'spot-sachar-jagannath-dham',
        titleBn: 'সাচার জগন্নাথ ধাম ও রথযাত্রা প্রাঙ্গণ',
        locationBn: 'সাচার বাজার, কচুয়া',
        categoryBn: 'সাংস্কৃতিক ঐতিহ্য',
        highlightBn: 'প্রায় দেড়শ বছরের প্রাচীন রথযাত্রা উৎসব ও শৈল্পিক মন্দির স্থাপত্য।',
        mapCoords: { x: 74, y: 31 },
      },
      {
        id: 'spot-tulatoli-moth',
        titleBn: 'তুলাতলী প্রাচীন মঠ ও রহস্যময় দীঘি',
        locationBn: 'তুলাতলী, কচুয়া',
        categoryBn: 'প্রত্নতত্ত্ব',
        highlightBn: 'শতাব্দী প্রাচীন লাল ইটের কারুকার্যময় মঠ ও শান্ত গ্রামীণ পরিবেশ।',
        mapCoords: { x: 70, y: 39 },
      },
      {
        id: 'spot-kachua-boroi-bagan',
        titleBn: 'আটোমোড় কুল ও কৃষি পর্যটন উদ্যান',
        locationBn: 'আটোমোড়, কচুয়া',
        categoryBn: 'কৃষি ও প্রকৃতি',
        highlightBn: 'বিস্তীর্ণ ফল বাগান ও সবুজে ঘেরা নিরিবিলি ভ্রমণ পথ।',
        mapCoords: { x: 78, y: 38 },
      },
    ],
  },
  {
    id: 'matlab-dakshin',
    order: 6,
    nameBn: 'মতলব দক্ষিণ',
    taglineBn: 'ছানার ক্ষীরের রাজধানী ও ধনাগোদা নদী তীরবর্তী শান্ত জনপদ',
    summaryBn:
      'বাংলার বিখ্যাত মতলবের ক্ষীর, ধনাগোদা নদীর তীর, ঐতিহাসিক বোয়ালিয়া জমিদার বাড়ি ও নান্দনিক সেতুর সৌন্দর্যে অনন্য।',
    riverOrIdentityBn: 'ধনাগোদা নদী ও ক্ষীর ঐতিহ্য',
    famousFoodBn: 'মতলবের খাঁটি ছানার ক্ষীর (আদি গান্ধী ঘোষ কেবিন) ও রসগোল্লা',
    svgPath:
      'M235,148 L300,145 L300,192 L345,235 L248,255 L235,205 Z',
    labelCoords: { x: 278, y: 202 },
    spots: [
      {
        id: 'spot-matlab-kheer-bazar',
        titleBn: 'মতলব বাজার ও আদি গান্ধী ঘোষ ক্ষীর ঐতিহ্য',
        locationBn: 'মতলব বাজার, মতলব দক্ষিণ',
        categoryBn: 'ঐতিহ্য ও স্বাদ',
        highlightBn: 'ব্রিটিশ আমল থেকে চলে আসা খাঁটি ছানার দানাদার ক্ষীরের আদি ঠিকানা।',
        mapCoords: { x: 52, y: 36 },
      },
      {
        id: 'spot-dhanagoda-bridge',
        titleBn: 'ধনাগোদা নদী ও মতলব সেতু ভিউপয়েন্ট',
        locationBn: 'মতলব পৌরসভা, মতলব দক্ষিণ',
        categoryBn: 'নদী ও সেতু',
        highlightBn: 'শান্ত ধনাগোদা নদীর ওপর বিকেলের বাতাস ও নৌকা ভ্রমণের দারুণ পরিবেশ।',
        mapCoords: { x: 49, y: 32 },
      },
      {
        id: 'spot-boalia-zamindar',
        titleBn: 'বোয়ালিয়া প্রাচীন জমিদার বাড়ি',
        locationBn: 'বোয়ালিয়া, মতলব দক্ষিণ',
        categoryBn: 'ইতিহাস',
        highlightBn: 'শতবর্ষী ভবনের ধ্বংসাবশেষ ও গ্রামীণ ঐতিহ্যের নিরিবিলি নিদর্শন।',
        mapCoords: { x: 58, y: 40 },
      },
    ],
  },
  {
    id: 'matlab-uttar',
    order: 7,
    nameBn: 'মতলব উত্তর',
    taglineBn: 'ষাটনল পর্যটন কেন্দ্র, মেঘনা-ধনাগোদা বেড়িবাঁধ ও মোহনপুর রিসোর্ট',
    summaryBn:
      'নদীভিত্তিক আধুনিক পর্যটনের অন্যতম আকর্ষণ—ষাটনল পর্যটন কেন্দ্র, মোহনপুর পর্যটন লিমিটেড এবং দীর্ঘ সবুজ বেড়িবাঁধ সড়ক।',
    riverOrIdentityBn: 'মেঘনা ও ধনাগোদা বেড়িবাঁধ',
    famousFoodBn: 'ষাটনলের তাজা নদী মাছ ও বেড়িবাঁধের ধারে গ্রামীণ খাবার',
    svgPath:
      'M158,52 L288,46 L312,115 L300,145 L235,148 L152,188 L128,125 Z',
    labelCoords: { x: 224, y: 112 },
    spots: [
      {
        id: 'spot-shatnol-porjoton',
        titleBn: 'ষাটনল পর্যটন কেন্দ্র (মেঘনা পাড়)',
        locationBn: 'ষাটনল, মতলব উত্তর',
        categoryBn: 'পর্যটন কেন্দ্র',
        highlightBn: 'মেঘনা নদীর তীরে নির্মিত প্রাকৃতিক সৌন্দর্যমণ্ডিত বিখ্যাত পর্যটন স্পট ও ঘাট।',
        mapCoords: { x: 34, y: 16 },
      },
      {
        id: 'spot-mohanpur-tourism',
        titleBn: 'মোহনপুর পর্যটন লিমিটেড ও মেঘনা বিচ',
        locationBn: 'মোহনপুর, মতলব উত্তর',
        categoryBn: 'রিসোর্ট ও সৈকত',
        highlightBn: 'নদী তীরবর্তী আধুনিক বিনোদন কেন্দ্র, বালুময় পাড় ও পরিবারসহ সময় কাটানোর জায়গা।',
        mapCoords: { x: 38, y: 24 },
      },
      {
        id: 'spot-meghna-dhanagoda-beribandh',
        titleBn: 'মেঘনা-ধনাগোদা সবুজ বেড়িবাঁধ সড়ক',
        locationBn: 'মতলব উত্তর বেড়িবাঁধ',
        categoryBn: 'প্রকৃতি ও ভ্রমণ পথ',
        highlightBn: 'এক পাশে নদী ও অন্য পাশে সবুজ গ্রাম—ভ্রমণ ও বাইক রাইডের জন্য অনবদ্য।',
        mapCoords: { x: 47, y: 20 },
      },
    ],
  },
  {
    id: 'shahrasti',
    order: 8,
    nameBn: 'শাহরাস্তি',
    taglineBn: 'হযরত শাহরাস্তি (রহ.)-এর মাজার ও প্রাচীন মেহের কালীবাড়ির পুণ্যভূমি',
    summaryBn:
      'আধ্যাত্মিক ঐতিহ্য, শতবর্ষী মেহের কালীবাড়ি মন্দির, ঐতিহাসিক দীঘি ও শান্ত গ্রামীণ প্রকৃতির সমন্বয়ে গড়ে ওঠা ঐতিহাসিক জনপদ।',
    riverOrIdentityBn: 'ধর্মীয় ঐতিহ্য ও প্রাচীন দীঘি',
    famousFoodBn: 'শাহরাস্তির ঘরোয়া গুড়ের মিষ্টি ও স্থানীয় দই',
    svgPath:
      'M368,265 L442,232 L468,340 L418,412 L345,388 L322,300 L368,295 Z',
    labelCoords: { x: 400, y: 326 },
    spots: [
      {
        id: 'spot-shahrasti-mazar',
        titleBn: 'হযরত শাহরাস্তি (রহ.) মাজার শরীফ ও প্রাচীন মসজিদ',
        locationBn: 'কাজিরকামতা (শ্রীপুর), শাহরাস্তি',
        categoryBn: 'আধ্যাত্মিক ও ঐতিহাসিক',
        highlightBn: 'চৌদ্দ শতকের সুফি সাধক হযরত রাস্তি শাহ (রহ.)-এর স্মৃতিধন্য ঐতিহাসিক প্রাঙ্গণ।',
        mapCoords: { x: 75, y: 56 },
      },
      {
        id: 'spot-meher-kalibari',
        titleBn: 'মেহের শ্রীশ্রী কালীবাড়ি মন্দির',
        locationBn: 'মেহের, শাহরাস্তি',
        categoryBn: 'শতবর্ষী ঐতিহ্য',
        highlightBn: 'দক্ষিণ-পূর্ব বাংলার প্রাচীন ও ঐতিহ্যবাহী ধর্মীয় স্থাপনা ও নাটমন্দির।',
        mapCoords: { x: 79, y: 63 },
      },
      {
        id: 'spot-shahrasti-dighi-park',
        titleBn: 'নাওড়া প্রাচীন দীঘি ও প্রাকৃতিক পার্ক প্রাঙ্গণ',
        locationBn: 'নাওড়া-মেহের সড়ক, শাহরাস্তি',
        categoryBn: 'প্রকৃতি',
        highlightBn: 'শান্ত জলরাশি, সবুজ বৃক্ষরাজি আর গ্রামীণ নিসর্গের স্নিগ্ধ আবহ।',
        mapCoords: { x: 72, y: 65 },
      },
    ],
  },
];

export function toBnDigits(input: number | string): string {
  const bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(input).replace(/\d/g, (d) => bn[parseInt(d, 10)] || d);
}

export function getExplorerRank(visitedUpazilasCount: number): {
  titleBn: string;
  subtitleBn: string;
} {
  if (visitedUpazilasCount === 0) {
    return {
      titleBn: 'নবীন পথিক',
      subtitleBn: 'চাঁদপুরের ৮ উপজেলা অন্বেষণ শুরু করুন',
    };
  }
  if (visitedUpazilasCount <= 2) {
    return {
      titleBn: 'নদীপথের অভিযাত্রী',
      subtitleBn: 'চাঁদপুরের ভ্রমণ মানচিত্রে প্রথম পদক্ষেপ',
    };
  }
  if (visitedUpazilasCount <= 4) {
    return {
      titleBn: 'ঐতিহ্য অন্বেষক',
      subtitleBn: 'অর্ধেক চাঁদপুরের গল্প এখন আপনার ভ্রমণ খাতায়',
    };
  }
  if (visitedUpazilasCount <= 6) {
    return {
      titleBn: 'মেঘনা-ডাকাতিয়ার পর্যটক',
      subtitleBn: 'আরও মাত্র কয়েকটি উপজেলা পেরোলেই সম্পূর্ণ জেলা ভ্রমণ',
    };
  }
  if (visitedUpazilasCount === 7) {
    return {
      titleBn: 'চাঁদপুর শীর্ষ পরিব্রাজক',
      subtitleBn: '৮ম উপজেলাটি ছুঁয়ে দিলেই গর্বিত জেলা জয়!',
    };
  }
  return {
    titleBn: 'চাঁদপুর ৮/৮ মহাবিজয়ী',
    subtitleBn: 'চাঁদপুর জেলার সবকটি উপজেলা সগৌরবে ভ্রমণ সম্পন্ন!',
  };
}

/**
 * Merges curated spots for an upazila with live published places from the app CMS
 * so any places added via Admin automatically appear inside "আমার চাঁদপুর".
 */
export function getMergedSpotsForUpazila(
  upazila: UpazilaInfo,
  livePlaces: Place[]
): MergedUpazilaSpot[] {
  const publishedPlaces = livePlaces.filter(
    (p) => p.published !== false && p.upazila === upazila.id
  );

  const usedPlaceIds = new Set<string>();
  const merged: MergedUpazilaSpot[] = upazila.spots.map((spot) => {
    const matched = spot.linkedPlaceId
      ? publishedPlaces.find((p) => p.id === spot.linkedPlaceId)
      : publishedPlaces.find(
          (p) =>
            p.titleBn.trim().toLowerCase() === spot.titleBn.trim().toLowerCase()
        );
    if (matched) {
      usedPlaceIds.add(matched.id);
    }
    return {
      ...spot,
      linkedPlace: matched,
      isAdminAdded: false,
    };
  });

  // Append any extra places in this upazila added via Admin CMS
  publishedPlaces.forEach((p, idx) => {
    if (!usedPlaceIds.has(p.id)) {
      const baseX = Math.round((upazila.labelCoords.x / 520) * 100);
      const baseY = Math.round((upazila.labelCoords.y / 550) * 100);
      merged.push({
        id: `cms-${p.id}`,
        titleBn: p.titleBn,
        locationBn: p.locationDescription || upazila.nameBn,
        categoryBn: 'নতুন যুক্ত স্থান',
        highlightBn: p.tagline || p.description.slice(0, 120),
        mapCoords: {
          x: Math.min(88, Math.max(12, baseX + ((idx % 3) - 1) * 4)),
          y: Math.min(88, Math.max(12, baseY + (idx % 2 === 0 ? 4 : -4))),
        },
        linkedPlaceId: p.id,
        linkedPlace: p,
        isAdminAdded: true,
      });
    }
  });

  return merged;
}
