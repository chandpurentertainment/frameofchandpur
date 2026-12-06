import React, { useState } from 'react';
import { X, Upload, CheckCircle2 } from 'lucide-react';

interface SubmitPhotoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SubmitPhotoModal: React.FC<SubmitPhotoModalProps> = ({ isOpen, onClose }) => {
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    location: '',
    camera: '',
    story: '',
    category: 'river'
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const handleReset = () => {
    setSubmitted(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/70 backdrop-blur-sm animate-in fade-in">
      <div className="bg-[#FAF8F5] w-full max-w-lg rounded-2xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 bg-white border-b border-stone-200 flex items-center justify-between">
          <div>
            <h3 className="font-serif font-bold text-lg text-stone-900">ছবি জমা দিন</h3>
            <p className="text-xs text-stone-500">আপনার তোলা চাঁদপুরের ছবি ফ্রেম অব চাঁদপুর ফিচারে যুক্ত করুন</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto">
          {submitted ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-12 h-12 bg-emerald-100 text-emerald-800 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-base text-stone-900">আপনার সাবমিশন সফল হয়েছে!</h4>
              <p className="text-xs text-stone-600 max-w-xs mx-auto">
                আমাদের কিউরেটর প্যানেল আপনার ছবিটি রিভিউ করে ‘ফ্রেম অব চাঁদপুর’ সোশ্যাল মিডিয়া ও প্ল্যাটফর্ম গ্যালারিতে ক্রেডিটসহ ফিচার করবে।
              </p>
              <button
                onClick={handleReset}
                className="mt-4 px-4 py-2 bg-emerald-900 text-white text-xs font-semibold rounded-lg"
              >
                ঠিক আছে
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-stone-700 mb-1">আপনার নাম / আলোকচিত্রী *</label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: তানভীর আহমেদ"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-emerald-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">মোবাইল নম্বর / হোয়াটসঅ্যাপ *</label>
                  <input
                    type="tel"
                    required
                    placeholder="০১৭xxxxxxxx"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-emerald-700"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">ক্যাটাগরি</label>
                  <select
                    value={formData.category}
                    onChange={e => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-emerald-700"
                  >
                    <option value="river">নদী ও জীবন (River)</option>
                    <option value="sunset">সূর্যাস্ত (Sunset)</option>
                    <option value="culture">ঐতিহ্য ও সংস্কৃতি (Culture)</option>
                    <option value="streets">শহর ও মানুষ (Streets)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">ছবি তোলার স্থান *</label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন: বড় স্টেশন মোলহেড"
                    value={formData.location}
                    onChange={e => setFormData({ ...formData, location: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-emerald-700"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">ক্যামেরা / মোবাইল মডেল</label>
                  <input
                    type="text"
                    placeholder="যেমন: Sony A7 IV / iPhone"
                    value={formData.camera}
                    onChange={e => setFormData({ ...formData, camera: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-emerald-700"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-stone-700 mb-1">ছবির পেছনের গল্প বা ক্যাপশন</label>
                <textarea
                  rows={2}
                  placeholder="ছবির বিশেষ মুহূর্ত বা বর্ণনা লিখুন..."
                  value={formData.story}
                  onChange={e => setFormData({ ...formData, story: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-emerald-700"
                />
              </div>

              {/* Upload Box Preview */}
              <div className="border-2 border-dashed border-stone-300 rounded-xl p-4 text-center bg-stone-50 hover:bg-stone-100 transition-colors cursor-pointer">
                <Upload className="w-6 h-6 text-emerald-800 mx-auto mb-1" />
                <p className="font-medium text-stone-800">ছবি সিলেক্ট করুন বা ড্রপ করুন</p>
                <p className="text-[10px] text-stone-500">JPG, PNG বা RAW ফাইল (সর্বোচ্চ ২৫MB)</p>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-2.5 bg-emerald-900 hover:bg-emerald-950 text-white font-semibold rounded-xl transition-colors shadow"
                >
                  সাবমিট করুন
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
