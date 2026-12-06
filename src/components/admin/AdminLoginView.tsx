import React, { useState } from 'react';
import {
  ShieldCheck,
  ArrowLeft,
  AlertCircle,
  Lock,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
} from 'lucide-react';
import {
  setAdminAuthenticatedSession,
  verifyAdminPassword,
} from '../../utils/adminAuth';

interface AdminLoginViewProps {
  onLoginSuccess: () => void;
  onBackToSite: () => void;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({
  onLoginSuccess,
  onBackToSite,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError('অনুগ্রহ করে অ্যাডমিন পাসওয়ার্ড লিখুন।');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const valid = await verifyAdminPassword(password.trim());
      if (valid) {
        setAdminAuthenticatedSession(true);
        onLoginSuccess();
      } else {
        setError('ভুল পাসওয়ার্ড! অনুগ্রহ করে সঠিক অ্যাডমিন পাসওয়ার্ড দিন।');
      }
    } catch {
      setError('পাসওয়ার্ড যাচাইকরণে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12 bg-gradient-to-b from-[#FAF8F5] via-[#F4EFE6] to-[#FAF8F5]">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-stone-200/90 overflow-hidden">
        {/* Top Header Card */}
        <div className="bg-stone-900 text-white p-6 text-center relative overflow-hidden">
          <div className="relative z-10 flex flex-col items-center">
            <div className="w-14 h-14 rounded-2xl bg-emerald-900 border border-emerald-700/50 flex items-center justify-center text-amber-300 shadow-md mb-3">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-serif font-bold text-white tracking-tight">
              Admin LogIn • অ্যাডমিন প্যানেল
            </h2>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 space-y-5">
          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-start gap-2.5 animate-in fade-in leading-relaxed">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-login-password"
                className="text-xs font-bold text-stone-800 flex items-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5 text-emerald-800" />
                <span>অ্যাডমিন পাসওয়ার্ড</span>
              </label>
              <div className="relative">
                <input
                  id="admin-login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="পাসওয়ার্ড লিখুন..."
                  autoComplete="current-password"
                  className="w-full pl-4 pr-11 py-3 bg-[#FAF8F5] border border-stone-200 rounded-2xl text-sm text-stone-900 focus:outline-none focus:border-emerald-800 focus:ring-2 focus:ring-emerald-900/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-stone-400 hover:text-stone-700 cursor-pointer"
                  aria-label={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 bg-emerald-900 hover:bg-emerald-950 text-white font-bold text-xs sm:text-sm rounded-2xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <LogIn className="w-4 h-4 text-amber-300" />
              <span>{loading ? 'যাচাই করা হচ্ছে...' : 'লগ ইন করুন (Admin LogIn)'}</span>
            </button>
          </form>

          <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={onBackToSite}
              className="text-stone-500 hover:text-stone-800 flex items-center gap-1 cursor-pointer font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>ওয়েবসাইটে ফিরে যান</span>
            </button>
            <span className="text-[11px] text-stone-400 flex items-center gap-1">
              <Lock className="w-3 h-3" />
              সুরক্ষিত অ্যাডমিন প্যানেল
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
