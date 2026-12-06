import React, { useState } from 'react';
import { BUSINESS_PACKAGES } from '../data/mockData';
import { BusinessPackage, BusinessPromotionApplication } from '../types';
import { ShareLinkButton } from '../components/common/ShareLinkButton';
import { buildFullShareUrl } from '../utils/router';
import { Briefcase, CheckCircle2, Send, Phone, MessageSquare, Sparkles } from 'lucide-react';

const BUSINESS_TYPE_LABELS: Record<string, string> = {
  restaurant: 'রেস্তোরাঁ / ফুড শপ',
  hotel: 'হোটেল / রিসোর্ট',
  tourism: 'লঞ্চ / পর্যটন সেবা',
  retail: 'বুটিক / শপ / রিটেইল',
  other: 'অন্যান্য বাণিজ্যিক প্রতিষ্ঠান',
};

interface BusinessPromotionPageProps {
  packages?: BusinessPackage[];
  onSubmitApplication?: (application: BusinessPromotionApplication) => void;
}

export const BusinessPromotionPage: React.FC<BusinessPromotionPageProps> = ({
  packages: propPackages,
  onSubmitApplication,
}) => {
  const packages = propPackages && propPackages.length > 0 ? propPackages : BUSINESS_PACKAGES;
  const [selectedPackage, setSelectedPackage] = useState<string>(
    packages.find((p) => p.popular)?.id || packages[0]?.id || 'pkg-video-reels'
  );
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [submittedRef, setSubmittedRef] = useState<string>('');
  const [form, setForm] = useState({
    businessName: '',
    businessType: 'restaurant',
    ownerName: '',
    phone: '',
    location: '',
    message: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenPkg = packages.find((p) => p.id === selectedPackage) || packages[0];
    const refNo = `BP-${Math.floor(100000 + Math.random() * 900000)}`;

    const newApplication: BusinessPromotionApplication = {
      id: `biz-${Date.now()}`,
      referenceNo: refNo,
      packageId: chosenPkg?.id || selectedPackage,
      packageNameBn: chosenPkg?.nameBn || 'প্রোমোশন প্যাকেজ',
      businessName: form.businessName.trim(),
      businessType: form.businessType,
      businessTypeLabelBn: BUSINESS_TYPE_LABELS[form.businessType] || form.businessType,
      ownerName: form.ownerName.trim(),
      phone: form.phone.trim(),
      location: form.location.trim(),
      message: form.message.trim(),
      status: 'pending',
      submittedAt: new Date().toISOString(),
    };

    onSubmitApplication?.(newApplication);
    setSubmittedRef(refNo);
    setSubmitted(true);
    setForm({
      businessName: '',
      businessType: 'restaurant',
      ownerName: '',
      phone: '',
      location: '',
      message: '',
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-3 max-w-3xl">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800 uppercase tracking-wider">
            <Briefcase className="w-4 h-4" />
            <span>লোকাল মিডিয়া পার্টনারশিপ</span>
            <span>·</span>
            <span>Business Promotion & Media Kit</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-stone-900 tracking-tight leading-tight">
            চাঁদপুরের আপনার ব্যবসাকে <br />
            পৌঁছে দিন লাখো মানুষের কাছে
          </h1>
        </div>
        <ShareLinkButton
          url={buildFullShareUrl('business')}
          title="বিজনেস প্রোমোশন • ফ্রেম অব চাঁদপুর"
          label="পেজ লিংক শেয়ার"
          className="self-start md:self-auto shrink-0"
        />
      </div>

      {/* PROMOTION PACKAGES */}
      <div className="space-y-6">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900">
            প্রচার ও ব্র্যান্ডিং প্যাকেজসমূহ
          </h2>
          <p className="text-base text-stone-600">
            আপনার লক্ষ্য ও বাজেটের সাথে সামঞ্জস্য রেখে উপযুক্ত প্যাকেজ বেছে নিন
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {packages.map((pkg) => {
            const isSelected = selectedPackage === pkg.id;
            return (
              <div
                key={pkg.id}
                onClick={() => setSelectedPackage(pkg.id)}
                className={`bg-white rounded-3xl p-6 sm:p-8 border transition-all cursor-pointer flex flex-col justify-between relative ${
                  pkg.popular
                    ? 'border-emerald-700 shadow-lg ring-2 ring-emerald-600/30'
                    : 'border-stone-200/80 shadow-xs hover:border-emerald-600/40 hover:shadow-md'
                }`}
              >
                {pkg.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-amber-500 text-stone-950 font-bold text-xs px-3.5 py-1 rounded-full uppercase tracking-wider shadow flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>সবচেয়ে জনপ্রিয় প্যাকেজ</span>
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <h3 className="font-serif font-bold text-2xl text-stone-900">
                      {pkg.nameBn}
                    </h3>
                    <p className="text-xs text-stone-400 font-medium">{pkg.nameEn}</p>
                    <p className="text-base text-stone-700 mt-2 leading-[1.46] text-justify">{pkg.tagline}</p>
                  </div>

                  <div className="pt-3 border-t border-stone-100 space-y-2.5">
                    <p className="font-bold text-base text-stone-900">প্যাকেজে অন্তর্ভুক্ত বিষয়সমূহ:</p>
                    <ul className="space-y-2 text-base text-stone-700 leading-[1.46]">
                      {pkg.features.map((f, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-6 border-t border-stone-100 mt-6 space-y-3">
                  <div className="text-base">
                    <span className="text-stone-500">উপযুক্ত: </span>
                    <span className="font-semibold text-stone-800">{pkg.recommendedFor}</span>
                  </div>
                  <div className="text-sm font-semibold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-lg inline-block">
                    {pkg.priceNote}
                  </div>

                  <button
                    type="button"
                    className={`w-full py-3 rounded-xl font-bold text-base transition-colors ${
                      isSelected
                        ? 'bg-emerald-900 text-white shadow'
                        : 'bg-stone-100 text-stone-800 hover:bg-stone-200'
                    }`}
                  >
                    {isSelected ? 'প্যাকেজটি নির্বাচিত হয়েছে ✓' : 'এই প্যাকেজটি বেছে নিন'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* PROMOTION INQUIRY FORM */}
      <div className="bg-[#1b2b25] text-white rounded-3xl p-6 sm:p-12 shadow-xl border border-emerald-900/60">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-4">
            <span className="text-sm font-semibold text-amber-300 uppercase tracking-wider">
              সরাসরি যোগাযোগ ও বুকিং
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white leading-tight">
              আপনার ব্যবসার প্রমোশনের জন্য আবেদন করুন
            </h2>
            <p className="text-base text-amber-300 leading-[1.48] font-medium text-justify">
              ফর্মটি পূরণ করুন; আমাদের বিজনেস টিম দ্রুত আপনার সাথে যোগাযোগ করে কাস্টমাইজড প্ল্যান ও কোটেশন নিশ্চিত করবে।
            </p>

            <div className="pt-4 space-y-4 text-base text-amber-200 border-t border-emerald-900/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-800 text-amber-300 flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-amber-300/90">হটলাইন / সরাসরি কল</p>
                  <p className="font-bold text-white text-lg">+880 1711-000000</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-800 text-amber-300 flex items-center justify-center shrink-0">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-amber-300/90">অফিসিয়াল ইমেইল</p>
                  <a
                    href="mailto:info.frameofchandpur@gmail.com"
                    className="font-bold text-white hover:text-amber-300 text-base transition-colors"
                  >
                    info.frameofchandpur@gmail.com
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white text-stone-900 p-6 sm:p-8 rounded-2xl shadow-lg">
            {submitted ? (
              <div className="py-8 text-center space-y-3">
                <div className="w-12 h-12 bg-emerald-100 text-emerald-800 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                {submittedRef && (
                  <p className="text-xs font-mono font-bold text-emerald-900">
                    আবেদন রেফারেন্স: {submittedRef}
                  </p>
                )}
                <h3 className="font-serif font-bold text-2xl text-stone-900">
                  আবেদন সফলভাবে অ্যাডমিনের কাছে পাঠানো হয়েছে!
                </h3>
                <p className="text-base text-stone-600 max-w-sm mx-auto">
                  ধন্যবাদ! আমাদের বিজনেস মিডিয়া প্রতিনিধি শীঘ্রই আপনার নম্বরে যোগাযোগ করবেন।
                </p>
                <button
                  onClick={() => setSubmitted(false)}
                  className="mt-4 px-6 py-2.5 bg-emerald-900 text-white text-base font-semibold rounded-xl cursor-pointer"
                >
                  নতুন অনুসন্ধান পাঠান
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-base">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-stone-800 mb-1">প্রতিষ্ঠানের নাম *</label>
                    <input
                      type="text"
                      required
                      placeholder="যেমন: ক্যাফে মেঘনা ভিউ"
                      value={form.businessName}
                      onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-emerald-700 text-base"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-800 mb-1">ব্যবসার ধরন</label>
                    <select
                      value={form.businessType}
                      onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-emerald-700 text-base"
                    >
                      <option value="restaurant">রেস্তোরাঁ / ফুড শপ</option>
                      <option value="hotel">হোটেল / রিসোর্ট</option>
                      <option value="tourism">লঞ্চ / পর্যটন সেবা</option>
                      <option value="retail">বুটিক / শপ / রিটেইল</option>
                      <option value="other">অন্যান্য বাণিজ্যিক প্রতিষ্ঠান</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-stone-800 mb-1">যোগাযোগকারীর নাম *</label>
                    <input
                      type="text"
                      required
                      placeholder="আপনার নাম"
                      value={form.ownerName}
                      onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-emerald-700 text-base"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-800 mb-1">মোবাইল নম্বর *</label>
                    <input
                      type="tel"
                      required
                      placeholder="০১৭১১-XXXXXX"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-emerald-700 text-base"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-stone-800 mb-1">প্রতিষ্ঠানের ঠিকানা / অবস্থান</label>
                  <input
                    type="text"
                    placeholder="যেমন: বড় স্টেশন রোড, চাঁদপুর সদর"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-emerald-700 text-base"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-800 mb-1">আপনার বার্তা বা বিশেষ কোনো চাহিদা</label>
                  <textarea
                    rows={3}
                    placeholder="আপনি কোন ধরনের প্রচার চাচ্ছেন বা কোনো অফার থাকলে লিখুন..."
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-emerald-700 text-base"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 bg-emerald-900 hover:bg-emerald-950 text-white font-bold text-base rounded-xl transition-colors shadow flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-5 h-5 text-amber-300" />
                  <span>প্রমোশন আবেদন জমা দিন</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
