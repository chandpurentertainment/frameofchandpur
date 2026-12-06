import React, { useState, useMemo } from 'react';
import {
  EMERGENCY_CATEGORIES,
  EMERGENCY_CONTACTS_DATA,
  EmergencyCategoryId,
  EmergencyServiceItem,
  EmergencyServiceType,
} from '../data/emergencyData';
import { ShareLinkButton } from '../components/common/ShareLinkButton';
import { buildFullShareUrl, copyTextReliably } from '../utils/router';
import {
  PhoneCall,
  Phone,
  ShieldAlert,
  Building2,
  Flame,
  HeartPulse,
  Zap,
  Bus,
  MapPin,
  Search,
  Copy,
  Check,
  Info,
} from 'lucide-react';

const SERVICE_TYPE_META: Record<
  EmergencyServiceType,
  {
    labelBn: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeClass: string;
  }
> = {
  admin: {
    labelBn: 'প্রশাসন / ইউএনও',
    icon: Building2,
    badgeClass: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  },
  police: {
    labelBn: 'পুলিশ ও আইনশৃঙ্খলা',
    icon: ShieldAlert,
    badgeClass: 'bg-sky-50 text-sky-900 border-sky-200',
  },
  fire: {
    labelBn: 'ফায়ার সার্ভিস',
    icon: Flame,
    badgeClass: 'bg-orange-50 text-orange-950 border-orange-200',
  },
  hospital: {
    labelBn: 'হাসপাতাল ও অ্যাম্বুলেন্স',
    icon: HeartPulse,
    badgeClass: 'bg-rose-50 text-rose-950 border-rose-200',
  },
  'electricity-gas': {
    labelBn: 'বিদ্যুৎ ও গ্যাস',
    icon: Zap,
    badgeClass: 'bg-amber-50 text-amber-950 border-amber-200',
  },
  'blood-transport': {
    labelBn: 'ব্লাড ব্যাংক ও পরিবহন',
    icon: Bus,
    badgeClass: 'bg-indigo-50 text-indigo-950 border-indigo-200',
  },
};

export const EmergencyServicesPage: React.FC = () => {
  const [selectedUpazila, setSelectedUpazila] = useState<EmergencyCategoryId | 'all'>('all');
  const [selectedServiceType, setSelectedServiceType] = useState<EmergencyServiceType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopyNumber = async (key: string, tel: string) => {
    const ok = await copyTextReliably(tel);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    }
  };

  const filteredContacts = useMemo(() => {
    return EMERGENCY_CONTACTS_DATA.filter((item) => {
      if (selectedUpazila !== 'all' && item.category !== selectedUpazila) return false;
      if (selectedServiceType !== 'all' && item.serviceType !== selectedServiceType) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const catMeta = EMERGENCY_CATEGORIES.find((c) => c.id === item.category);
        const phonesText = item.phones
          .map((p) => `${p.displayBn} ${p.tel} ${p.label || ''}`)
          .join(' ');
        const hay = `${item.titleBn} ${item.note || ''} ${catMeta?.titleBn || ''} ${phonesText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [selectedUpazila, selectedServiceType, searchQuery]);

  const groupedSections = useMemo(() => {
    return EMERGENCY_CATEGORIES.map((cat) => ({
      category: cat,
      items: filteredContacts.filter((item) => item.category === cat.id),
    })).filter((section) => section.items.length > 0);
  }, [filteredContacts]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Hero Banner */}
      <div className="bg-gradient-to-br from-emerald-950 via-stone-900 to-emerald-950 rounded-3xl p-6 sm:p-10 text-white shadow-xl border border-emerald-800/60">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-300 uppercase tracking-wider">
              <PhoneCall className="w-4 h-4 animate-pulse" />
              <span>৮ উপজেলা ও জেলা কেন্দ্রীয় ডিরেক্টরি</span>
              <span>·</span>
              <span>Chandpur Emergency</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-serif font-bold text-white tracking-tight leading-tight">
              চাঁদপুর জরুরী সেবা ও হেল্পলাইন নম্বর
            </h1>
            <p className="text-sm sm:text-base text-amber-200/95 leading-[1.48] text-justify">
              চাঁদপুর জেলার ৮টি উপজেলার প্রশাসন, পুলিশ, ফায়ার সার্ভিস, হাসপাতাল, পল্লী বিদ্যুৎ এবং কেন্দ্রীয় ব্লাড ব্যাংক ও পরিবহনের সকল জরুরি নম্বর।
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
            <a
              href="tel:999"
              className="px-6 py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm sm:text-base shadow-lg shadow-rose-950/40 flex items-center justify-center gap-2.5 transition-all active:scale-98"
            >
              <PhoneCall className="w-5 h-5 animate-bounce" />
              <span>জাতীয় জরুরি সেবা ৯৯৯-এ কল করুন</span>
            </a>

            <ShareLinkButton
              url={buildFullShareUrl('emergency')}
              title="চাঁদপুর জরুরী সেবা • ফ্রেম অব চাঁদপুর"
              text="চাঁদপুরের ৮টি উপজেলার সকল জরুরী মোবাইল নম্বর ও হেল্পলাইন"
              variant="compact"
              label="জরুরী সেবার লিংক শেয়ার"
              className="justify-center"
            />
          </div>
        </div>
      </div>

      {/* Search, Upazila Filter & Service Type Filter */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200/80 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="উপজেলা, থানা, ফায়ার সার্ভিস, হাসপাতাল, বিদ্যুৎ, লঞ্চ/বাস বা নম্বর খুঁজুন..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-[#FAF8F5] border border-stone-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-emerald-700"
            />
          </div>

          <div className="text-xs font-semibold text-stone-600 shrink-0">
            মোট পাওয়া গেছে:{' '}
            <span className="text-emerald-900 font-bold">{filteredContacts.length}টি সেবা</span>
          </div>
        </div>

        {/* Upazila Filter Tabs */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold text-stone-500 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-emerald-800" />
            <span>উপজেলা ও কেন্দ্র অনুযায়ী বাছাই করুন:</span>
          </p>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <button
              type="button"
              onClick={() => setSelectedUpazila('all')}
              className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-colors cursor-pointer ${
                selectedUpazila === 'all'
                  ? 'bg-emerald-900 text-amber-300 shadow-xs'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              সকল উপজেলা ({EMERGENCY_CONTACTS_DATA.length})
            </button>

            {EMERGENCY_CATEGORIES.map((cat) => {
              const isActive = selectedUpazila === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedUpazila(cat.id)}
                  className={`px-3 py-1.5 rounded-xl font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-emerald-900 text-amber-300 shadow-xs'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  {cat.shortTitleBn}
                </button>
              );
            })}
          </div>
        </div>

        {/* Service Type Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-stone-100 text-xs">
          <button
            type="button"
            onClick={() => setSelectedServiceType('all')}
            className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              selectedServiceType === 'all'
                ? 'bg-emerald-100 text-emerald-950 font-bold border border-emerald-300'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            সব ধরনের সেবা
          </button>

          {(Object.keys(SERVICE_TYPE_META) as EmergencyServiceType[]).map((typeKey) => {
            const meta = SERVICE_TYPE_META[typeKey];
            const Icon = meta.icon;
            const isActive = selectedServiceType === typeKey;
            return (
              <button
                key={typeKey}
                type="button"
                onClick={() => setSelectedServiceType(typeKey)}
                className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
                  isActive
                    ? 'bg-emerald-100 text-emerald-950 font-bold border border-emerald-300'
                    : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{meta.labelBn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Grouped Upazila Contact Lists */}
      {groupedSections.length === 0 ? (
        <div className="bg-white rounded-3xl border border-stone-200 p-12 text-center space-y-3">
          <Phone className="w-10 h-10 text-stone-300 mx-auto" />
          <h3 className="font-serif font-bold text-lg text-stone-900">কোনো নম্বর পাওয়া যায়নি</h3>
          <p className="text-xs sm:text-sm text-stone-500">
            সার্চ শব্দ পরিবর্তন করুন অথবা &ldquo;সকল উপজেলা&rdquo; ও &ldquo;সব ধরনের সেবা&rdquo; নির্বাচন করুন।
          </p>
        </div>
      ) : (
        <div className="space-y-10">
          {groupedSections.map(({ category, items }) => (
            <section key={category.id} className="space-y-4">
              {/* Upazila Heading */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-stone-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-900 text-amber-300 flex items-center justify-center shadow-xs shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-serif font-bold text-xl sm:text-2xl text-stone-900">
                      {category.titleBn}
                    </h2>
                    <p className="text-xs text-stone-500">{category.subtitleBn}</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-emerald-900 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full self-start sm:self-auto">
                  {items.length}টি জরুরি সেবা
                </span>
              </div>

              {/* Contact Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((item: EmergencyServiceItem) => {
                  const typeMeta = SERVICE_TYPE_META[item.serviceType];
                  const TypeIcon = typeMeta.icon;

                  return (
                    <div
                      key={item.id}
                      className={`bg-white rounded-2xl p-4 sm:p-5 border shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4 ${
                        item.highlight ? 'border-emerald-700/60 ring-1 ring-emerald-500/20' : 'border-stone-200/90'
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${typeMeta.badgeClass}`}
                          >
                            <TypeIcon className="w-3 h-3" />
                            <span>{typeMeta.labelBn}</span>
                          </span>
                        </div>

                        <h3 className="font-serif font-bold text-base sm:text-lg text-stone-900 leading-snug">
                          {item.titleBn}
                        </h3>

                        {item.note && (
                          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200/80 text-[11px] sm:text-xs text-amber-950 flex items-start gap-1.5 leading-relaxed">
                            <Info className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                            <span>{item.note}</span>
                          </div>
                        )}
                      </div>

                      {/* Phone Numbers with One-Tap Call + Label + Copy */}
                      <div className="space-y-2 pt-2 border-t border-stone-100">
                        {item.phones.map((phone, idx) => {
                          const key = `${item.id}-${idx}`;
                          const isCopied = copiedKey === key;
                          return (
                            <div
                              key={key}
                              className="flex items-center justify-between gap-2 bg-[#FAF8F5] p-2.5 rounded-xl border border-stone-200/80"
                            >
                              <div className="min-w-0 pl-0.5">
                                {phone.label && (
                                  <span className="inline-block text-[10px] font-bold text-emerald-900 bg-emerald-100/80 px-2 py-0.5 rounded mb-0.5">
                                    {phone.label}
                                  </span>
                                )}
                                <p className="font-bold text-sm sm:text-base text-stone-900 tracking-wide">
                                  {phone.displayBn}
                                </p>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleCopyNumber(key, phone.tel)}
                                  title="নম্বর কপি করুন"
                                  className={`p-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                                    isCopied
                                      ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                      : 'bg-white hover:bg-stone-100 text-stone-600 border-stone-200'
                                  }`}
                                >
                                  {isCopied ? (
                                    <Check className="w-4 h-4 text-emerald-800" />
                                  ) : (
                                    <Copy className="w-4 h-4" />
                                  )}
                                </button>

                                <a
                                  href={`tel:${phone.tel}`}
                                  className="px-3.5 py-2 rounded-xl bg-emerald-900 hover:bg-emerald-800 active:scale-95 text-amber-300 font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow-xs transition-all"
                                  title={`${phone.displayBn} নম্বরে কল করুন`}
                                >
                                  <PhoneCall className="w-4 h-4 fill-amber-300/20" />
                                  <span>কল করুন</span>
                                </a>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* 999 Emergency Notice Footer Box */}
      <div className="bg-amber-50 border border-amber-300 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
            <Info className="w-5 h-5" />
          </div>
          <p className="text-xs sm:text-sm text-stone-800 leading-relaxed font-medium">
            <strong>বিঃদ্রঃ</strong> যেকোনো জরুরি পরিস্থিতিতে নম্বরগুলোতে সংযোগ পেতে সমস্যা হলে সরাসরি{' '}
            <strong className="text-rose-700">৯৯৯</strong> নম্বরে কল করলে আপনাকে চাঁদপুরের সংশ্লিষ্ট উপজেলার থানা, ফায়ার সার্ভিস বা অ্যাম্বুলেন্সের সাথে যুক্ত করে দেওয়া হবে।
          </p>
        </div>

        <a
          href="tel:999"
          className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shrink-0 shadow"
        >
          <PhoneCall className="w-4 h-4" />
          <span>৯৯৯ কল করুন</span>
        </a>
      </div>
    </div>
  );
};
