export type EmergencyCategoryId =
  | 'sadar'
  | 'faridganj'
  | 'hajiganj'
  | 'shahrasti'
  | 'kachua'
  | 'matlab-uttar'
  | 'matlab-dakshin'
  | 'haimchar'
  | 'district-central';

export type EmergencyServiceType =
  | 'admin'
  | 'police'
  | 'fire'
  | 'hospital'
  | 'electricity-gas'
  | 'blood-transport';

export interface EmergencyPhoneEntry {
  displayBn: string;
  tel: string;
  label?: string;
}

export interface EmergencyServiceItem {
  id: string;
  category: EmergencyCategoryId;
  serviceType: EmergencyServiceType;
  titleBn: string;
  phones: EmergencyPhoneEntry[];
  note?: string;
  highlight?: boolean;
}

export interface EmergencyCategoryMeta {
  id: EmergencyCategoryId;
  shortTitleBn: string;
  titleBn: string;
  subtitleBn: string;
}

export const EMERGENCY_CATEGORIES: EmergencyCategoryMeta[] = [
  {
    id: 'sadar',
    shortTitleBn: 'চাঁদপুর সদর',
    titleBn: '১. চাঁদপুর সদর উপজেলা',
    subtitleBn: 'প্রশাসন, মডেল থানা, নৌ থানা, ফায়ার সার্ভিস, জেনারেল হাসপাতাল ও বিদ্যুৎ',
  },
  {
    id: 'faridganj',
    shortTitleBn: 'ফরিদগঞ্জ',
    titleBn: '২. ফরিদগঞ্জ উপজেলা',
    subtitleBn: 'ইউএনও, থানা, ফায়ার সার্ভিস, স্বাস্থ্য কমপ্লেক্স ও পল্লী বিদ্যুৎ',
  },
  {
    id: 'hajiganj',
    shortTitleBn: 'হাজীগঞ্জ',
    titleBn: '৩. হাজীগঞ্জ উপজেলা',
    subtitleBn: 'ইউএনও, থানা, ফায়ার সার্ভিস, স্বাস্থ্য কমপ্লেক্স ও পল্লী বিদ্যুৎ সমিতি-১',
  },
  {
    id: 'shahrasti',
    shortTitleBn: 'শাহরাস্তি',
    titleBn: '৪. শাহরাস্তি উপজেলা',
    subtitleBn: 'ইউএনও, থানা, ফায়ার সার্ভিস, স্বাস্থ্য কমপ্লেক্স ও পল্লী বিদ্যুৎ',
  },
  {
    id: 'kachua',
    shortTitleBn: 'কচুয়া',
    titleBn: '৫. কচুয়া উপজেলা',
    subtitleBn: 'ইউএনও, থানা, ফায়ার সার্ভিস, স্বাস্থ্য কমপ্লেক্স ও পল্লী বিদ্যুৎ',
  },
  {
    id: 'matlab-uttar',
    shortTitleBn: 'মতলব উত্তর',
    titleBn: '৬. মতলব উত্তর উপজেলা',
    subtitleBn: 'ইউএনও, থানা, ফায়ার সার্ভিস, স্বাস্থ্য কমপ্লেক্স ও পল্লী বিদ্যুৎ',
  },
  {
    id: 'matlab-dakshin',
    shortTitleBn: 'মতলব দক্ষিণ',
    titleBn: '৭. মতলব দক্ষিণ উপজেলা',
    subtitleBn: 'ইউএনও, থানা, ফায়ার সার্ভিস, স্বাস্থ্য কমপ্লেক্স ও পল্লী বিদ্যুৎ',
  },
  {
    id: 'haimchar',
    shortTitleBn: 'হাইমচর',
    titleBn: '৮. হাইমচর উপজেলা',
    subtitleBn: 'ইউএনও, থানা, ফায়ার সার্ভিস, স্বাস্থ্য কমপ্লেক্স ও পল্লী বিদ্যুৎ',
  },
  {
    id: 'district-central',
    shortTitleBn: 'কেন্দ্রীয় ও অন্যান্য সেবা',
    titleBn: 'জেলা পর্যায়ের কেন্দ্রীয় ও অন্যান্য জরুরি সেবা',
    subtitleBn: 'ডিসি, এসপি, ব্লাড ব্যাংক, ২৪ ঘণ্টা অ্যাম্বুলেন্স, গ্যাস, লঞ্চ ঘাট ও বাস কাউন্টার',
  },
];

export const EMERGENCY_CONTACTS_DATA: EmergencyServiceItem[] = [
  // ১. চাঁদপুর সদর উপজেলা
  {
    id: 'sadar-uno',
    category: 'sadar',
    serviceType: 'admin',
    titleBn: 'উপজেলা নির্বাহী অফিসার (ইউএনও)',
    phones: [{ displayBn: '০১৭৩০-০৬৭০৬০', tel: '01730067060' }],
  },
  {
    id: 'sadar-thana-oc',
    category: 'sadar',
    serviceType: 'police',
    titleBn: 'চাঁদপুর সদর মডেল থানা (ওসি)',
    phones: [
      { displayBn: '০১৩২০-১১৫৯৮১', tel: '01320115981' },
      { displayBn: '০১৭১৩-৩৭৩৭১২', tel: '01713373712' },
    ],
    highlight: true,
  },
  {
    id: 'sadar-thana-duty',
    category: 'sadar',
    serviceType: 'police',
    titleBn: 'ডিউটি অফিসার (সদর থানা)',
    phones: [{ displayBn: '০১৩২০-১১৫৯৮৬', tel: '01320115986' }],
  },
  {
    id: 'sadar-nou-thana',
    category: 'sadar',
    serviceType: 'police',
    titleBn: 'নৌ থানা সদর (ওসি)',
    phones: [{ displayBn: '০১৩২০-১৬৪৫৪০', tel: '01320164540' }],
  },
  {
    id: 'sadar-fire-control',
    category: 'sadar',
    serviceType: 'fire',
    titleBn: 'চাঁদপুর ফায়ার সার্ভিস কন্ট্রোল রুম',
    phones: [
      { displayBn: '০১৯০১-০২১৫১৫', tel: '01901021515' },
      { displayBn: '০১৭২১-১১৪৯৪৯', tel: '01721114949' },
    ],
    highlight: true,
  },
  {
    id: 'sadar-fire-north-south',
    category: 'sadar',
    serviceType: 'fire',
    titleBn: 'উত্তর ও দক্ষিণ ফায়ার স্টেশন',
    phones: [
      { displayBn: '০১৯০১-০২১৭৫৫', tel: '01901021755', label: 'উত্তর' },
      { displayBn: '০১৯০১-০২১৭৫৭', tel: '01901021757', label: 'দক্ষিণ' },
    ],
  },
  {
    id: 'sadar-general-hospital',
    category: 'sadar',
    serviceType: 'hospital',
    titleBn: '২৫০ শয্যাবিশিষ্ট জেনারেল হাসপাতাল',
    phones: [
      { displayBn: '০১৭৩০-৩২৪৭৬৮', tel: '01730324768', label: 'তত্ত্বাবধায়ক' },
      { displayBn: '০৮৪১-৬৩২৯৩', tel: '084163293', label: 'জরুরি বিভাগ' },
    ],
    highlight: true,
  },
  {
    id: 'sadar-electricity',
    category: 'sadar',
    serviceType: 'electricity-gas',
    titleBn: 'পিডিবি ও পল্লী বিদ্যুৎ অভিযোগ',
    phones: [
      { displayBn: '০১৭১১-৩৮৯৩৮২', tel: '01711389382', label: 'পিডিবি' },
      { displayBn: '০১৭৬৯-৪০০৯২৪', tel: '01769400924', label: 'পবিস-২, বাবুরহাট' },
    ],
  },

  // ২. ফরিদগঞ্জ উপজেলা
  {
    id: 'faridganj-uno',
    category: 'faridganj',
    serviceType: 'admin',
    titleBn: 'উপজেলা নির্বাহী অফিসার (ইউএনও)',
    phones: [{ displayBn: '০১৭৩০-০৬৭০৬২', tel: '01730067062' }],
  },
  {
    id: 'faridganj-thana-oc',
    category: 'faridganj',
    serviceType: 'police',
    titleBn: 'ফরিদগঞ্জ থানা (ওসি)',
    phones: [
      { displayBn: '০১৩২০-১১৬১৩৭', tel: '01320116137' },
      { displayBn: '০১৭১৩-৩৭৩৭১৮', tel: '01713373718' },
    ],
  },
  {
    id: 'faridganj-fire',
    category: 'faridganj',
    serviceType: 'fire',
    titleBn: 'ফরিদগঞ্জ ফায়ার সার্ভিস স্টেশন',
    phones: [
      { displayBn: '০১৯০১-০২১৭৭২', tel: '01901021772' },
      { displayBn: '০১৯০১-০২১৭৭৩', tel: '01901021773' },
    ],
  },
  {
    id: 'faridganj-hospital',
    category: 'faridganj',
    serviceType: 'hospital',
    titleBn: 'উপজেলা স্বাস্থ্য কমপ্লেক্স (জরুরি ও অ্যাম্বুলেন্স)',
    phones: [
      { displayBn: '০১৭৩০-৩২৪৭৬৯', tel: '01730324769', label: 'জরুরি' },
      { displayBn: '০১৭২০-৬৮০০৬১', tel: '01720680061', label: 'বেসরকারি অ্যাম্বুলেন্স' },
    ],
  },
  {
    id: 'faridganj-electricity',
    category: 'faridganj',
    serviceType: 'electricity-gas',
    titleBn: 'পল্লী বিদ্যুৎ জোনাল অফিস',
    phones: [{ displayBn: '০১৭৬৯-৪০০৯১৪', tel: '01769400914' }],
  },

  // ৩. হাজীগঞ্জ উপজেলা
  {
    id: 'hajiganj-uno',
    category: 'hajiganj',
    serviceType: 'admin',
    titleBn: 'উপজেলা নির্বাহী অফিসার (ইউএনও)',
    phones: [{ displayBn: '০১৭৩০-০৬৭০৬৪', tel: '01730067064' }],
  },
  {
    id: 'hajiganj-thana-oc',
    category: 'hajiganj',
    serviceType: 'police',
    titleBn: 'হাজীগঞ্জ থানা (ওসি)',
    phones: [
      { displayBn: '০১৩২০-১১৬০০৭', tel: '01320116007' },
      { displayBn: '০১৭১৩-৩৭৩৭১৩', tel: '01713373713' },
    ],
  },
  {
    id: 'hajiganj-fire',
    category: 'hajiganj',
    serviceType: 'fire',
    titleBn: 'হাজীগঞ্জ ফায়ার সার্ভিস স্টেশন',
    phones: [
      { displayBn: '০১৯০১-০২১৭৬১', tel: '01901021761' },
      { displayBn: '০২৩৩৪৪৮৮৩৩৩', tel: '02334488333' },
    ],
  },
  {
    id: 'hajiganj-hospital',
    category: 'hajiganj',
    serviceType: 'hospital',
    titleBn: 'উপজেলা স্বাস্থ্য কমপ্লেক্স',
    phones: [{ displayBn: '০১৭৩০-৩২৪৭৭০', tel: '01730324770' }],
  },
  {
    id: 'hajiganj-electricity',
    category: 'hajiganj',
    serviceType: 'electricity-gas',
    titleBn: 'পল্লী বিদ্যুৎ সমিতি-১ (সদর দপ্তর, হাজীগঞ্জ)',
    phones: [{ displayBn: '০১৭৬৯-৪০০৯১২', tel: '01769400912' }],
  },

  // ৪. শাহরাস্তি উপজেলা
  {
    id: 'shahrasti-uno',
    category: 'shahrasti',
    serviceType: 'admin',
    titleBn: 'উপজেলা নির্বাহী অফিসার (ইউএনও)',
    phones: [{ displayBn: '০১৭৩০-০৬৭০৬৬', tel: '01730067066' }],
  },
  {
    id: 'shahrasti-thana-oc',
    category: 'shahrasti',
    serviceType: 'police',
    titleBn: 'শাহরাস্তি থানা (ওসি)',
    phones: [
      { displayBn: '০১৩২০-১১৬০৮৫', tel: '01320116085' },
      { displayBn: '০১৭১৩-৩৭৩৭১৬', tel: '01713373716' },
    ],
  },
  {
    id: 'shahrasti-fire',
    category: 'shahrasti',
    serviceType: 'fire',
    titleBn: 'শাহরাস্তি ফায়ার সার্ভিস স্টেশন',
    phones: [
      { displayBn: '০১৯০১-০২১৭৬৯', tel: '01901021769' },
      { displayBn: '০২৩৩৪৪৮৮৮৭৭', tel: '02334488877' },
    ],
  },
  {
    id: 'shahrasti-hospital',
    category: 'shahrasti',
    serviceType: 'hospital',
    titleBn: 'উপজেলা স্বাস্থ্য কমপ্লেক্স',
    phones: [
      { displayBn: '০১৭৩০-৩২৪৮৩৬', tel: '01730324836' },
      { displayBn: '০১৭০১-২৪৮৪১০', tel: '01701248410' },
    ],
  },
  {
    id: 'shahrasti-electricity',
    category: 'shahrasti',
    serviceType: 'electricity-gas',
    titleBn: 'পল্লী বিদ্যুৎ জোনাল অফিস',
    phones: [{ displayBn: '০১৭৬৯-৪০০৯৩১', tel: '01769400931' }],
  },

  // ৫. কচুয়া উপজেলা
  {
    id: 'kachua-uno',
    category: 'kachua',
    serviceType: 'admin',
    titleBn: 'উপজেলা নির্বাহী অফিসার (ইউএনও)',
    phones: [{ displayBn: '০১৭৩০-০৬৭০৭০', tel: '01730067070' }],
  },
  {
    id: 'kachua-thana-oc',
    category: 'kachua',
    serviceType: 'police',
    titleBn: 'কচুয়া থানা (ওসি)',
    phones: [
      { displayBn: '০১৩২০-১১৬১১১', tel: '01320116111' },
      { displayBn: '০১৭১৩-৩৭৩৭১৭', tel: '01713373717' },
    ],
  },
  {
    id: 'kachua-fire',
    category: 'kachua',
    serviceType: 'fire',
    titleBn: 'কচুয়া ফায়ার সার্ভিস স্টেশন',
    phones: [
      { displayBn: '০১৯০১-০২১৭৬৫', tel: '01901021765' },
      { displayBn: '০২৩৩৪৪৮৯৩২২', tel: '02334489322' },
    ],
  },
  {
    id: 'kachua-hospital',
    category: 'kachua',
    serviceType: 'hospital',
    titleBn: 'উপজেলা স্বাস্থ্য কমপ্লেক্স',
    phones: [
      { displayBn: '০১৭০১-২৪৮৪০৭', tel: '01701248407' },
      { displayBn: '০১৭৩৭-৩৫৫৪৫৪', tel: '01737355454' },
    ],
  },
  {
    id: 'kachua-electricity',
    category: 'kachua',
    serviceType: 'electricity-gas',
    titleBn: 'পল্লী বিদ্যুৎ জোনাল অফিস',
    phones: [{ displayBn: '০১৭৬৯-৪০০৯১৯', tel: '01769400919' }],
  },

  // ৬. মতলব উত্তর উপজেলা
  {
    id: 'matlab-uttar-uno',
    category: 'matlab-uttar',
    serviceType: 'admin',
    titleBn: 'উপজেলা নির্বাহী অফিসার (ইউএনও)',
    phones: [{ displayBn: '০১৭৩০-০৬৭০৭২', tel: '01730067072' }],
  },
  {
    id: 'matlab-uttar-thana-oc',
    category: 'matlab-uttar',
    serviceType: 'police',
    titleBn: 'মতলব উত্তর থানা (ওসি)',
    phones: [
      { displayBn: '০১৩২০-১১৬০৩৩', tel: '01320116033' },
      { displayBn: '০১৭১৩-৩৭৩৭১৪', tel: '01713373714' },
    ],
  },
  {
    id: 'matlab-uttar-fire',
    category: 'matlab-uttar',
    serviceType: 'fire',
    titleBn: 'মতলব উত্তর ফায়ার সার্ভিস স্টেশন',
    phones: [
      { displayBn: '০১৯০১-০২১৭৭০', tel: '01901021770' },
      { displayBn: '০১৯০১-০২১৭৭১', tel: '01901021771' },
    ],
  },
  {
    id: 'matlab-uttar-hospital',
    category: 'matlab-uttar',
    serviceType: 'hospital',
    titleBn: 'উপজেলা স্বাস্থ্য কমপ্লেক্স',
    phones: [{ displayBn: '০১৭৩০-৩২৪৭৭২', tel: '01730324772' }],
  },
  {
    id: 'matlab-uttar-electricity',
    category: 'matlab-uttar',
    serviceType: 'electricity-gas',
    titleBn: 'পল্লী বিদ্যুৎ জোনাল অফিস',
    phones: [{ displayBn: '০১৭৬৯-৪০০৯২৮', tel: '01769400928' }],
  },

  // ৭. মতলব দক্ষিণ উপজেলা
  {
    id: 'matlab-dakshin-uno',
    category: 'matlab-dakshin',
    serviceType: 'admin',
    titleBn: 'উপজেলা নির্বাহী অফিসার (ইউএনও)',
    phones: [{ displayBn: '০১৭৩০-০৬৭০৭৪', tel: '01730067074' }],
  },
  {
    id: 'matlab-dakshin-thana-oc',
    category: 'matlab-dakshin',
    serviceType: 'police',
    titleBn: 'মতলব দক্ষিণ থানা (ওসি)',
    phones: [
      { displayBn: '০১৩২০-১১৬০৫৯', tel: '01320116059' },
      { displayBn: '০১৭১৩-৩৭৩৭১৫', tel: '01713373715' },
    ],
  },
  {
    id: 'matlab-dakshin-fire',
    category: 'matlab-dakshin',
    serviceType: 'fire',
    titleBn: 'মতলব দক্ষিণ ফায়ার সার্ভিস স্টেশন',
    phones: [
      { displayBn: '০১৯০১-০২১৭৬৭', tel: '01901021767' },
      { displayBn: '০১৯০১-০২১৭৬৬', tel: '01901021766' },
    ],
  },
  {
    id: 'matlab-dakshin-hospital',
    category: 'matlab-dakshin',
    serviceType: 'hospital',
    titleBn: 'উপজেলা স্বাস্থ্য কমপ্লেক্স',
    phones: [{ displayBn: '০১৭৩০-৩২৪৭৭৩', tel: '01730324773' }],
  },
  {
    id: 'matlab-dakshin-electricity',
    category: 'matlab-dakshin',
    serviceType: 'electricity-gas',
    titleBn: 'পল্লী বিদ্যুৎ জোনাল অফিস',
    phones: [{ displayBn: '০১৭৬৯-৪০০৯২২', tel: '01769400922' }],
  },

  // ৮. হাইমচর উপজেলা
  {
    id: 'haimchar-uno',
    category: 'haimchar',
    serviceType: 'admin',
    titleBn: 'উপজেলা নির্বাহী অফিসার (ইউএনও)',
    phones: [{ displayBn: '০১৭৩০-০৬৭০৬৮', tel: '01730067068' }],
  },
  {
    id: 'haimchar-thana-oc',
    category: 'haimchar',
    serviceType: 'police',
    titleBn: 'হাইমচর থানা (ওসি)',
    phones: [
      { displayBn: '০১৩২০-১১৬১৬৩', tel: '01320116163' },
      { displayBn: '০১৭১৩-৩৭৩৭১৯', tel: '01713373719' },
    ],
  },
  {
    id: 'haimchar-fire',
    category: 'haimchar',
    serviceType: 'fire',
    titleBn: 'হাইমচর ফায়ার সার্ভিস স্টেশন',
    phones: [
      { displayBn: '০১৯০১-০২১৭৬৩', tel: '01901021763' },
      { displayBn: '০২৩৩৪৪৮৯৭৪১', tel: '02334489741' },
    ],
  },
  {
    id: 'haimchar-hospital',
    category: 'haimchar',
    serviceType: 'hospital',
    titleBn: 'উপজেলা স্বাস্থ্য কমপ্লেক্স',
    phones: [{ displayBn: '০১৭১২-১৮৮৯৬০', tel: '01712188960' }],
  },
  {
    id: 'haimchar-electricity',
    category: 'haimchar',
    serviceType: 'electricity-gas',
    titleBn: 'পল্লী বিদ্যুৎ সাব-জোনাল অফিস',
    phones: [{ displayBn: '০১৭৬৯-৪০০৯১৮', tel: '01769400918' }],
  },

  // জেলা পর্যায়ের কেন্দ্রীয় ও অন্যান্য জরুরি সেবা
  {
    id: 'district-dc-sp',
    category: 'district-central',
    serviceType: 'admin',
    titleBn: 'জেলা প্রশাসক (ডিসি) ও পুলিশ সুপার (এসপি)',
    phones: [
      { displayBn: '০১৭৩০-০৬৭০৫০', tel: '01730067050', label: 'ডিসি' },
      { displayBn: '০১৩২০-১১৫৯০০', tel: '01320115900', label: 'এসপি' },
    ],
    note: 'অন্যান্য তথ্যের জন্য চাঁদপুর জেলা পোর্টাল ও ফায়ার সার্ভিস চাঁদপুর ওয়েবসাইট দেখুন',
    highlight: true,
  },
  {
    id: 'district-blood-bank',
    category: 'district-central',
    serviceType: 'blood-transport',
    titleBn: 'ব্লাড ব্যাংক ও স্বেচ্ছাসেবী রক্তদান',
    phones: [
      { displayBn: '০১৭৮১-৬৬৮৭৭৩', tel: '01781668773', label: 'চাঁদপুর ব্লাড ডোনেশন সোসাইটি' },
      { displayBn: '০১৭১২-২৬৭৭৯৯', tel: '01712267799', label: 'জীবনদীপ ব্লাড ব্যাংক' },
    ],
    highlight: true,
  },
  {
    id: 'district-ambulance',
    category: 'district-central',
    serviceType: 'hospital',
    titleBn: 'জরুরি অ্যাম্বুলেন্স (জেলাব্যাপী ২৪ ঘণ্টা)',
    phones: [
      { displayBn: '০১৯১৯-৩৩৯৬৮৯', tel: '01919339689' },
      { displayBn: '০১৭২০-১০৬৩১৫', tel: '01720106315' },
    ],
    highlight: true,
  },
  {
    id: 'district-bakhrabad-gas',
    category: 'district-central',
    serviceType: 'electricity-gas',
    titleBn: 'বাখরাবাদ গ্যাস (জরুরি অভিযোগ)',
    phones: [{ displayBn: '০১৭৭০-৭৯২৩০০', tel: '01770792300' }],
  },
  {
    id: 'district-launch-bus',
    category: 'district-central',
    serviceType: 'blood-transport',
    titleBn: 'চাঁদপুর লঞ্চ ঘাট ও প্রধান বাস কাউন্টার',
    phones: [
      { displayBn: '০১৬৪৮-০৬৫০৯৮', tel: '01648065098', label: 'লঞ্চ ঘাট' },
      { displayBn: '০১৭১৫-৪৭০৬০১', tel: '01715470601', label: 'পদ্মা বাস' },
      { displayBn: '০১৯১৯-৬৫৪৮৭২', tel: '01919654872', label: 'সৌদিয়া' },
    ],
  },
];
