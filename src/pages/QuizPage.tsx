import React, { useState, useEffect, useRef } from 'react';
import { PageId, QuizConfig, QuizQuestion, QuizSubmission } from '../types';
import { ShareLinkButton } from '../components/common/ShareLinkButton';
import { buildFullShareUrl } from '../utils/router';
import {
  CHANDPUR_QUIZ_QUESTIONS,
  DEFAULT_QUIZ_CONFIG,
  QUIZ_OPTION_LABELS,
  QUIZ_PROFESSIONS,
  findDuplicateSubmission,
  formatTimeBn,
  normalizeMobile,
  normalizeQuizConfigDefaults,
  toBnDigits,
} from '../data/quizData';
import { compressImage } from '../utils/imageCompressor';
import { checkQuizDuplicateCloud, getQuizResultCardCloud } from '../utils/cloudStore';
import { generateQuizCardJpg } from '../utils/quizCardGenerator';
import {
  collectSilentQuizDeviceSignals,
  type SilentDeviceSignals,
} from '../utils/deviceSignal';
import {
  Award,
  Camera,
  CheckCircle2,
  Clock,
  Download,
  FileImage,
  FileText,
  Gift,
  Mail,
  Phone,
  Play,
  Send,
  Sparkles,
  User,
  Briefcase,
  AlertCircle,
  Trash2,
  ArrowLeft,
  Trophy,
  ShieldAlert,
  XCircle,
} from 'lucide-react';

type QuizSubmitOutcome = boolean | { success: boolean; message?: string } | void;

interface QuizPageProps {
  questions?: QuizQuestion[];
  quizConfig?: QuizConfig;
  existingSubmissions?: QuizSubmission[];
  resultSubmissionId?: string;
  onClearResultRoute?: () => void;
  onSubmitQuiz: (submission: QuizSubmission) => QuizSubmitOutcome | Promise<QuizSubmitOutcome>;
  onNavigate: (page: PageId) => void;
}

type QuizStage = 'register' | 'quiz' | 'submitted';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_STORED_PHOTO_CHARS = 380_000;

const BangladeshFlagIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-4' }) => (
  <svg
    viewBox="0 0 30 18"
    className={`${className} rounded-[3px] shadow-xs ring-1 ring-white/25 shrink-0`}
    role="img"
    aria-label="বাংলাদেশের জাতীয় পতাকা"
  >
    <rect width="30" height="18" fill="#006A4E" />
    <circle cx="13.5" cy="9" r="5.5" fill="#F42A41" />
  </svg>
);

export const QuizPage: React.FC<QuizPageProps> = ({
  questions,
  quizConfig,
  existingSubmissions = [],
  resultSubmissionId,
  onClearResultRoute,
  onSubmitQuiz,
  onNavigate,
}) => {
  const activeQuestions = questions && questions.length > 0 ? questions : CHANDPUR_QUIZ_QUESTIONS;
  const activeConfig = normalizeQuizConfigDefaults(quizConfig || DEFAULT_QUIZ_CONFIG);
  const totalDurationSeconds = Math.max(60, (activeConfig.durationMinutes || 10) * 60);

  const [stage, setStage] = useState<QuizStage>('register');

  // Public Shared Result Card View State (/quiz/result/<id>)
  const [resultRecord, setResultRecord] = useState<QuizSubmission | null>(null);
  const [resultLoading, setResultLoading] = useState<boolean>(false);
  const [resultCardJpgUrl, setResultCardJpgUrl] = useState<string | null>(null);
  const [resultCardGenerating, setResultCardGenerating] = useState<boolean>(false);
  const [resultViewTab, setResultViewTab] = useState<'card' | 'details'>('card');

  // Self-submitted confirmation card JPG download state
  const [submittedCardDownloading, setSubmittedCardDownloading] = useState<boolean>(false);

  // Registration Form State
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [photoName, setPhotoName] = useState<string>('');
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoUploading, setPhotoUploading] = useState(false);

  const [fullName, setFullName] = useState('');
  const [profession, setProfession] = useState<string>('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);

  // Quiz Execution State
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [timeLeft, setTimeLeft] = useState<number>(totalDurationSeconds);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [showUnansweredHighlight, setShowUnansweredHighlight] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<QuizSubmission | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const questionRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const submittingRef = useRef(false);
  const deviceSignalsRef = useRef<SilentDeviceSignals | null>(null);

  // Silently gather device & network signals in background (no user prompt)
  useEffect(() => {
    let active = true;
    void collectSilentQuizDeviceSignals()
      .then((signals) => {
        if (active) deviceSignalsRef.current = signals;
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Load shared result card record when visiting /quiz/result/<id>
  useEffect(() => {
    let active = true;
    if (!resultSubmissionId) {
      setResultRecord(null);
      setResultLoading(false);
      setResultCardJpgUrl(null);
      return;
    }

    const localMatch = existingSubmissions.find((s) => s.id === resultSubmissionId);
    if (localMatch) {
      setResultRecord(localMatch);
      setResultLoading(false);
      return;
    }

    setResultLoading(true);
    setResultRecord(null);
    void getQuizResultCardCloud(resultSubmissionId)
      .then((fetched) => {
        if (active) {
          setResultRecord(fetched);
          setResultLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setResultRecord(null);
          setResultLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [resultSubmissionId, existingSubmissions]);

  // Render high-res 4:5 JPG preview for shared result card
  useEffect(() => {
    let active = true;
    if (!resultRecord) {
      setResultCardJpgUrl(null);
      return;
    }
    setResultCardGenerating(true);
    generateQuizCardJpg({
      submission: resultRecord,
      hideMobile: true,
      questions: activeQuestions,
    })
      .then((url) => {
        if (active) {
          setResultCardJpgUrl(url);
          setResultCardGenerating(false);
        }
      })
      .catch(() => {
        if (active) setResultCardGenerating(false);
      });

    return () => {
      active = false;
    };
  }, [resultRecord, activeQuestions]);

  // Countdown Timer Effect
  useEffect(() => {
    if (stage !== 'quiz') return;

    if (timeLeft <= 0) {
      finalizeQuiz(true);
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, timeLeft]);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setPhotoError('দয়া করে একটি বৈধ ছবি ফাইল (JPG, PNG বা WebP) নির্বাচন করুন।');
      return;
    }

    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError('ছবির আকার সর্বোচ্চ ৫ এমবি (5 MB) হতে পারবে। অনুগ্রহ করে ছোট আকারের ছবি দিন।');
      e.target.value = '';
      return;
    }

    setPhotoUploading(true);
    try {
      let { dataUrl } = await compressImage(file, 480, 480, 0.72);
      if (dataUrl.length > MAX_STORED_PHOTO_CHARS) {
        const compact = await compressImage(file, 320, 320, 0.58);
        dataUrl = compact.dataUrl;
      }
      if (dataUrl.length > MAX_STORED_PHOTO_CHARS) {
        setPhotoError('ছবিটি অনেক বড় হওয়ায় আপলোড করা যায়নি। অনুগ্রহ করে কম রেজোলিউশনের ছবি দিন।');
        return;
      }
      setPhotoUrl(dataUrl);
      setPhotoName(file.name);
    } catch {
      setPhotoError('ছবি প্রসেস করতে সমস্যা হয়েছে। অনুগ্রহ করে অন্য একটি JPG বা PNG ছবি দিন।');
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleStartQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isStarting) return;
    setFormError(null);

    if (!fullName.trim()) {
      setFormError('অনুগ্রহ করে আপনার পুরো নাম লিখুন।');
      return;
    }
    if (!profession) {
      setFormError('অনুগ্রহ করে ড্রপডাউন থেকে আপনার বর্তমান পেশা নির্বাচন করুন।');
      return;
    }
    const cleanMobile = mobile.trim();
    const normDigits = normalizeMobile(cleanMobile);
    if (!cleanMobile || normDigits.length < 10) {
      setFormError('অনুগ্রহ করে একটি সঠিক মোবাইল নম্বর দিন।');
      return;
    }

    // Duplicate check: same mobile number or same email ID cannot participate twice
    const duplicate = findDuplicateSubmission(existingSubmissions, cleanMobile, email);
    if (duplicate.duplicateType) {
      setFormError(duplicate.message);
      return;
    }

    setIsStarting(true);
    try {
      const cloudDuplicate = await checkQuizDuplicateCloud(cleanMobile, email);
      if (cloudDuplicate.duplicateType) {
        setFormError(cloudDuplicate.message || 'এই মোবাইল নম্বর বা ই-মেইল দিয়ে ইতিপূর্বে কুইজে অংশগ্রহণ করা হয়েছে।');
        return;
      }

      setAnswers({});
      setTimeLeft(totalDurationSeconds);
      setQuizError(null);
      setShowUnansweredHighlight(false);
      submittingRef.current = false;
      setIsSubmitting(false);
      setStage('quiz');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      // Allow starting gracefully if pre-check fails offline; atomic guard runs at submit
      setAnswers({});
      setTimeLeft(totalDurationSeconds);
      setQuizError(null);
      setShowUnansweredHighlight(false);
      submittingRef.current = false;
      setIsSubmitting(false);
      setStage('quiz');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsStarting(false);
    }
  };

  const handleSelectOption = (questionId: number, optionIdx: number) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionIdx,
    }));
    if (quizError) setQuizError(null);
  };

  const finalizeQuiz = async (autoSubmitted = false) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setQuizError(null);

    try {
      const duplicate = findDuplicateSubmission(existingSubmissions, mobile, email);
      if (duplicate.duplicateType) {
        setStage('register');
        setFormError(duplicate.message);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      let score = 0;
      activeQuestions.forEach((q) => {
        if (answers[q.id] === q.correctIndex) {
          score += 1;
        }
      });

      const timeTakenSeconds = Math.max(1, Math.round(totalDurationSeconds - timeLeft));
      const cleanAnswers: Record<number, number> = {};
      Object.entries(answers).forEach(([k, v]) => {
        const keyNum = Number(k);
        const valNum = Number(v);
        if (Number.isFinite(keyNum) && Number.isFinite(valNum)) {
          cleanAnswers[keyNum] = valNum;
        }
      });

      let signals = deviceSignalsRef.current;
      if (!signals || !signals.networkIp) {
        try {
          signals = await collectSilentQuizDeviceSignals();
          deviceSignalsRef.current = signals;
        } catch {
          // non-blocking fallback
        }
      }

      const record: QuizSubmission = {
        id: `quiz-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        fullName: fullName.trim(),
        profession,
        mobile: mobile.trim(),
        email: email.trim() || undefined,
        photoUrl: photoUrl && photoUrl.length <= 450_000 ? photoUrl : undefined,
        answers: cleanAnswers,
        questionsSnapshot: activeQuestions,
        score,
        totalQuestions: activeQuestions.length,
        timeTakenSeconds,
        submittedAt: new Date().toISOString(),
        autoSubmitted,
        deviceId: signals?.deviceId,
        deviceFingerprint: signals?.deviceFingerprint,
        networkIp: signals?.networkIp,
        deviceSummary: signals?.deviceSummary,
        lotteryExcluded: false,
      };

      const outcome = await onSubmitQuiz(record);
      const isRejected =
        outcome === false ||
        (typeof outcome === 'object' && outcome !== null && outcome.success === false);

      if (isRejected) {
        const rejectMsg =
          (typeof outcome === 'object' && outcome !== null && outcome.message) ||
          'এই মোবাইল নম্বর বা ই-মেইল দিয়ে ইতিপূর্বে কুইজে অংশগ্রহণ করা হয়েছে।';
        setStage('register');
        setFormError(rejectMsg);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      setSubmittedRecord(record);
      setStage('submitted');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setQuizError('উত্তরপত্র জমা দিতে সমস্যা হয়েছে। অনুগ্রহ করে ইন্টারনেট সংযোগ যাচাই করে আবার "উত্তর জমা করুন" বাটনে ক্লিক করুন।');
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || isSubmitting) return;

    const unanswered = activeQuestions.filter((q) => answers[q.id] === undefined);

    if (unanswered.length > 0) {
      const missingNums = unanswered
        .slice(0, 6)
        .map((q) => toBnDigits(activeQuestions.findIndex((item) => item.id === q.id) + 1))
        .join(', ');
      setShowUnansweredHighlight(true);
      setQuizError(
        `সকল ${toBnDigits(activeQuestions.length)}টি প্রশ্নের উত্তর দেওয়া আবশ্যক! এখনও ${toBnDigits(unanswered.length)}টি প্রশ্নের উত্তর বাকি আছে (প্রশ্ন: ${missingNums}${unanswered.length > 6 ? '...' : ''})।`
      );
      const firstEl = questionRefs.current[unanswered[0].id];
      if (firstEl) {
        firstEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    await finalizeQuiz(false);
  };

  const answeredCount = activeQuestions.filter((q) => answers[q.id] !== undefined).length;
  const progressPercent = Math.round((answeredCount / Math.max(1, activeQuestions.length)) * 100);
  const isLowTime = timeLeft <= 120; // last 2 minutes warning

  return (
    <div className="min-h-screen bg-[#FAF8F5] pb-20">
      {/* Top Hero Banner */}
      <section className="bg-gradient-to-br from-emerald-950 via-teal-900 to-emerald-950 text-white py-12 sm:py-16 px-4 sm:px-6 lg:px-8 relative overflow-hidden border-b border-emerald-800/50">
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-amber-400/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-emerald-400/15 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-4xl mx-auto text-center space-y-4 relative z-10">
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 text-xs sm:text-sm font-bold shadow-xs">
            <BangladeshFlagIcon className="w-6 h-4" />
            <span>মহান বিজয় দিবস বিশেষ কুইজ · ফ্রেম অব চাঁদপুর</span>
            <Gift className="w-4 h-4 text-amber-300 shrink-0" />
          </div>

          <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-serif font-bold text-white leading-tight tracking-tight flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            <BangladeshFlagIcon className="w-8 h-5 sm:w-10 sm:h-6 inline-block" />
            <span>{activeConfig.title}</span>
            <span className="inline-flex items-center justify-center w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-amber-400/20 border border-amber-300/40 text-amber-300 shrink-0">
              <Gift className="w-5 h-5 sm:w-6 sm:h-6" />
            </span>
          </h1>

          <p className="text-base sm:text-lg text-amber-300 font-medium max-w-2xl mx-auto leading-relaxed">
            {activeConfig.subtitle}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-xs sm:text-sm">
            <span className="px-3.5 py-1.5 rounded-xl bg-white/10 border border-amber-300/30 flex items-center gap-1.5 text-amber-200 font-medium">
              <Award className="w-4 h-4 text-amber-300" />
              <span>মোট প্রশ্ন: {toBnDigits(activeQuestions.length)}টি (MCQ)</span>
            </span>
            <span className="px-3.5 py-1.5 rounded-xl bg-white/10 border border-amber-300/30 flex items-center gap-1.5 text-amber-200 font-medium">
              <Clock className="w-4 h-4 text-amber-300" />
              <span>সর্বোচ্চ সময়: {toBnDigits(activeConfig.durationMinutes)} মিনিট</span>
            </span>
            <span className="px-3.5 py-1.5 rounded-xl bg-white/10 border border-amber-300/30 flex items-center gap-1.5 text-amber-200 font-medium">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>প্রতিটি প্রশ্নের উত্তর দেওয়া আবশ্যক</span>
            </span>
            <ShareLinkButton
              url={buildFullShareUrl('quiz')}
              title={`${activeConfig.title} • ফ্রেম অব চাঁদপুর`}
              label="কুইজ লিংক শেয়ার"
              variant="compact"
            />
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-20">
        {/* PUBLIC SHAREABLE RESULT CARD VIEW (/quiz/result/<id>) */}
        {resultSubmissionId ? (
          resultLoading ? (
            <div className="bg-white rounded-3xl shadow-xl border border-stone-200 p-10 text-center space-y-4">
              <div className="w-12 h-12 border-4 border-emerald-800 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-base font-bold text-stone-900">আপনার কুইজ রেজাল্ট কার্ড লোড হচ্ছে...</p>
              <p className="text-xs text-stone-500">অনুগ্রহ করে কয়েক সেকেন্ড অপেক্ষা করুন</p>
            </div>
          ) : !resultRecord ? (
            <div className="bg-white rounded-3xl shadow-xl border border-stone-200 p-8 sm:p-12 text-center space-y-5">
              <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
                <AlertCircle className="w-8 h-8" />
              </div>
              <div className="space-y-2 max-w-md mx-auto">
                <h2 className="text-xl sm:text-2xl font-serif font-bold text-stone-900">
                  রেজাল্ট কার্ডটি খুঁজে পাওয়া যায়নি
                </h2>
                <p className="text-sm text-stone-600 leading-relaxed">
                  লিংকটি ভুল হতে পারে অথবা অ্যাডমিন কর্তৃক উত্তরপত্রটি সরানো হয়েছে।
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onClearResultRoute?.()}
                  className="px-6 py-3 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Trophy className="w-4 h-4 text-amber-300" />
                  <span>কুইজ পেজে যান</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="px-6 py-3 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>হোম পেজ</span>
                </button>
              </div>
            </div>
          ) : (() => {
            const resultQuestions =
              resultRecord.questionsSnapshot && resultRecord.questionsSnapshot.length > 0
                ? resultRecord.questionsSnapshot
                : activeQuestions;
            const handleDownloadResultCard = async () => {
              const url =
                resultCardJpgUrl ||
                (await generateQuizCardJpg({
                  submission: resultRecord,
                  hideMobile: true,
                  questions: resultQuestions,
                }));
              const link = document.createElement('a');
              const safeName = resultRecord.fullName
                .trim()
                .replace(/[^\w\u0980-\u09FF-]+/g, '_')
                .slice(0, 32);
              link.href = url;
              link.download = `chandpur-quiz-result-${safeName || 'card'}.jpg`;
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
            };
            const wrongCount = Math.max(0, resultRecord.totalQuestions - resultRecord.score);
            return (
              <div className="bg-white rounded-3xl shadow-xl border border-stone-200 p-5 sm:p-8 space-y-6">
                {/* Participant Summary Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-stone-200 pb-5">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-emerald-900 text-amber-300 font-bold text-2xl flex items-center justify-center overflow-hidden shrink-0 border-2 border-emerald-200 shadow-xs">
                      {resultRecord.photoUrl ? (
                        <img
                          src={resultRecord.photoUrl}
                          alt={resultRecord.fullName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{resultRecord.fullName.charAt(0)}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold mb-1">
                        <Award className="w-3.5 h-3.5 text-emerald-700" />
                        <span>কুইজ রেজাল্ট কার্ড ও উত্তরপত্র</span>
                      </span>
                      <h2 className="text-xl sm:text-2xl font-serif font-bold text-stone-900 truncate">
                        {resultRecord.fullName}
                      </h2>
                      <p className="text-xs sm:text-sm text-stone-600">
                        {resultRecord.profession} • {new Date(resultRecord.submittedAt).toLocaleDateString('bn-BD', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <ShareLinkButton
                      url={buildFullShareUrl('quiz', resultRecord.id)}
                      title={`${resultRecord.fullName} — চাঁদপুর কুইজ রেজাল্ট কার্ড`}
                      label="লিংক শেয়ার করুন"
                      variant="compact"
                    />
                    <button
                      type="button"
                      onClick={handleDownloadResultCard}
                      disabled={resultCardGenerating}
                      className="px-4 py-2.5 bg-gradient-to-r from-emerald-800 to-teal-700 hover:from-emerald-900 hover:to-teal-800 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-60"
                    >
                      <Download className="w-4 h-4 text-amber-300" />
                      <span>কার্ড ডাউনলোড (JPG 4:5)</span>
                    </button>
                  </div>
                </div>

                {/* Score KPI Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="bg-emerald-50/70 p-3.5 rounded-2xl border border-emerald-200">
                    <p className="text-[11px] text-stone-600 font-medium">প্রাপ্ত নম্বর</p>
                    <p className="text-xl font-extrabold text-emerald-900 mt-0.5">
                      {toBnDigits(resultRecord.score)} / {toBnDigits(resultRecord.totalQuestions)}
                    </p>
                  </div>
                  <div className="bg-teal-50/60 p-3.5 rounded-2xl border border-teal-200">
                    <p className="text-[11px] text-stone-600 font-medium">সঠিক উত্তর</p>
                    <p className="text-xl font-extrabold text-teal-800 mt-0.5">
                      {toBnDigits(resultRecord.score)} টি
                    </p>
                  </div>
                  <div className="bg-rose-50/60 p-3.5 rounded-2xl border border-rose-200">
                    <p className="text-[11px] text-stone-600 font-medium">ভুল / অনুত্তরিত</p>
                    <p className="text-xl font-extrabold text-rose-700 mt-0.5">
                      {toBnDigits(wrongCount)} টি
                    </p>
                  </div>
                  <div className="bg-amber-50/70 p-3.5 rounded-2xl border border-amber-200">
                    <p className="text-[11px] text-stone-600 font-medium">ব্যয়িত সময়</p>
                    <p className="text-lg sm:text-xl font-extrabold text-amber-900 mt-0.5">
                      {formatTimeBn(resultRecord.timeTakenSeconds)}
                    </p>
                  </div>
                </div>

                {/* View Mode Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-1.5 bg-stone-100 p-1.5 rounded-xl border border-stone-200">
                    <button
                      type="button"
                      onClick={() => setResultViewTab('card')}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                        resultViewTab === 'card'
                          ? 'bg-emerald-900 text-white shadow-xs'
                          : 'text-stone-700 hover:bg-stone-200/70'
                      }`}
                    >
                      <FileImage className="w-3.5 h-3.5" />
                      <span>৪:৫ রেজাল্ট কার্ড (JPG)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setResultViewTab('details')}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                        resultViewTab === 'details'
                          ? 'bg-emerald-900 text-white shadow-xs'
                          : 'text-stone-700 hover:bg-stone-200/70'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>বিস্তারিত উত্তরপত্র ({toBnDigits(resultQuestions.length)})</span>
                    </button>
                  </div>
                </div>

                {resultViewTab === 'card' ? (
                  <div className="flex flex-col items-center space-y-3">
                    <div className="w-full max-w-xl aspect-[4/5] bg-stone-50 rounded-2xl border border-stone-300 shadow-lg overflow-hidden flex items-center justify-center">
                      {resultCardGenerating || !resultCardJpgUrl ? (
                        <div className="text-center space-y-2 p-8 text-stone-500 text-xs">
                          <div className="w-8 h-8 border-3 border-emerald-700 border-t-transparent rounded-full animate-spin mx-auto" />
                          <p>৪:৫ রেজাল্ট কার্ড তৈরি হচ্ছে...</p>
                        </div>
                      ) : (
                        <img
                          src={resultCardJpgUrl}
                          alt={`${resultRecord.fullName} Quiz Result Card`}
                          className="w-full h-full object-contain"
                        />
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {resultQuestions.map((q, idx) => {
                      const userIdx = resultRecord.answers[q.id];
                      const isAnswered = userIdx !== undefined;
                      const isCorrect = isAnswered && userIdx === q.correctIndex;
                      return (
                        <div
                          key={q.id}
                          className={`p-4 rounded-2xl border text-xs space-y-2 ${
                            isCorrect
                              ? 'bg-emerald-50/70 border-emerald-200'
                              : 'bg-rose-50/70 border-rose-200'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-bold text-stone-900 text-sm leading-snug">
                              {toBnDigits(idx + 1)}. {q.question}
                            </p>
                            {isCorrect ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                            ) : (
                              <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                            )}
                          </div>
                          {isCorrect ? (
                            <p className="text-emerald-800 font-bold">
                              ✓ সঠিক উত্তর: {QUIZ_OPTION_LABELS[q.correctIndex]}) {q.options[q.correctIndex]}
                            </p>
                          ) : (
                            <div className="space-y-1">
                              <p className="text-rose-700 font-semibold">
                                ✗ আপনার উত্তর:{' '}
                                {isAnswered
                                  ? `${QUIZ_OPTION_LABELS[userIdx]}) ${q.options[userIdx]}`
                                  : 'উত্তর দেওয়া হয়নি'}
                              </p>
                              <p className="text-emerald-800 font-bold">
                                ✓ সঠিক উত্তর: {QUIZ_OPTION_LABELS[q.correctIndex]}) {q.options[q.correctIndex]}
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2 border-t border-stone-100">
                  <button
                    type="button"
                    onClick={() => onNavigate('home')}
                    className="px-6 py-3 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>হোম পেজে যান</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onClearResultRoute?.()}
                    className="px-6 py-3 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-sm font-semibold transition-colors cursor-pointer"
                  >
                    কুইজ মূল পাতা
                  </button>
                </div>
              </div>
            );
          })()
        ) : (
          <>
            {/* STAGE 1: REGISTRATION FORM */}
            {stage === 'register' && (
          <div className="bg-white rounded-3xl shadow-xl border border-stone-200/90 p-6 sm:p-10 space-y-6">
            <div className="border-b border-stone-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-xl sm:text-2xl font-serif font-bold text-stone-900">
                  অংশগ্রহণকারীর তথ্য পূরণ করুন
                </h2>
                <p className="text-sm text-stone-600 mt-1">
                  তথ্য পূরণ করে "কুইজ শুরু করুন" বাটনে চাপলেই ১০ মিনিটের টাইমার শুরু হয়ে যাবে।
                </p>
              </div>
              <span className="self-start sm:self-auto text-xs font-bold bg-emerald-50 text-emerald-800 px-3 py-1 rounded-full border border-emerald-200">
                ধাপ ১ / ২
              </span>
            </div>

            {formError && (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-2.5 text-rose-800 text-sm">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <span className="font-medium">{formError}</span>
              </div>
            )}

            <form onSubmit={handleStartQuiz} className="space-y-6">
              {/* Photo Upload (Max 5MB) */}
              <div className="p-5 bg-stone-50/80 rounded-2xl border border-stone-200/90 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="block text-sm font-bold text-stone-900">
                      অংশগ্রহণকারীর ছবি আপলোড করুন (ঐচ্ছিক / উত্তরপত্র কার্ডের জন্য)
                    </label>
                    <p className="text-xs text-stone-600 mt-0.5">
                      সর্বোচ্চ সাইজ: <strong>৫ এমবি (5 MB)</strong> · ফরম্যাট: JPG, PNG বা WebP
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pt-1">
                  <div className="w-24 h-24 rounded-2xl bg-white border-2 border-dashed border-stone-300 flex items-center justify-center overflow-hidden shrink-0 shadow-2xs">
                    {photoUrl ? (
                      <img src={photoUrl} alt="Participant" className="w-full h-full object-cover" />
                    ) : (
                      <div className="text-center text-stone-400 p-2">
                        <Camera className="w-6 h-6 mx-auto mb-1" />
                        <span className="text-[10px] block leading-tight">ছবি নেই</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 flex-1">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={photoUploading}
                        className="px-4 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors shadow-xs cursor-pointer disabled:opacity-60"
                      >
                        <Camera className="w-4 h-4" />
                        <span>{photoUploading ? 'প্রসেসিং হচ্ছে...' : photoUrl ? 'ছবি পরিবর্তন করুন' : 'ছবি নির্বাচন করুন (সর্বোচ্চ ৫ এমবি)'}</span>
                      </button>

                      {photoUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setPhotoUrl('');
                            setPhotoName('');
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                          className="px-3 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>ছবি সরান</span>
                        </button>
                      )}
                    </div>
                    {photoName && !photoError && (
                      <p className="text-xs text-emerald-700 font-medium flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>যুক্ত হয়েছে: {photoName}</span>
                      </p>
                    )}
                    {photoError && (
                      <p className="text-xs text-rose-600 font-semibold flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>{photoError}</span>
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Form Fields Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Full Name */}
                <div>
                  <label className="block text-sm font-bold text-stone-800 mb-1.5">
                    পুরো নাম <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="আপনার সম্পূর্ণ নাম লিখুন"
                      className="w-full pl-10 pr-4 py-3 bg-stone-50 border border-stone-300 rounded-xl text-sm sm:text-base text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700 focus:bg-white transition-all"
                    />
                  </div>
                </div>

                {/* Profession Dropdown */}
                <div>
                  <label className="block text-sm font-bold text-stone-800 mb-1.5">
                    বর্তমান পেশা <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <Briefcase className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      required
                      value={profession}
                      onChange={(e) => setProfession(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-stone-50 border border-stone-300 rounded-xl text-sm sm:text-base text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700 focus:bg-white transition-all cursor-pointer"
                    >
                      <option value="">পেশা নির্বাচন করুন...</option>
                      {QUIZ_PROFESSIONS.map((prof) => (
                        <option key={prof} value={prof}>
                          {prof}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Mobile Number */}
                <div>
                  <label className="block text-sm font-bold text-stone-800 mb-1.5">
                    মোবাইল নম্বর <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="tel"
                      required
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="যেমন: 017XXXXXXXX"
                      className="w-full pl-10 pr-4 py-3 bg-stone-50 border border-stone-300 rounded-xl text-sm sm:text-base text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700 focus:bg-white transition-all"
                    />
                  </div>
                </div>

                {/* Email ID */}
                <div>
                  <label className="block text-sm font-bold text-stone-800 mb-1.5">
                    E-mail ID <span className="text-stone-500 font-normal text-xs">(যদি থাকে)</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="example@gmail.com"
                      className="w-full pl-10 pr-4 py-3 bg-stone-50 border border-stone-300 rounded-xl text-sm sm:text-base text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700 focus:bg-white transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Start Quiz CTA */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-stone-100">
                <div className="space-y-1">
                  <p className="text-xs sm:text-sm text-stone-600 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>কুইজ শুরু করার পর {toBnDigits(activeConfig.durationMinutes)} মিনিটের মধ্যে {toBnDigits(activeQuestions.length)}টি প্রশ্নের উত্তর জমা দিতে হবে।</span>
                  </p>
                  <p className="text-xs text-rose-700 font-medium flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    <span>একই মোবাইল নম্বর বা ই-মেইল দিয়ে কেবল একবারই অংশগ্রহণ করা যাবে।</span>
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={isStarting}
                  className="w-full sm:w-auto px-8 py-3.5 bg-gradient-to-r from-emerald-800 to-teal-700 hover:from-emerald-900 hover:to-teal-800 text-white font-bold text-base rounded-2xl shadow-lg shadow-emerald-900/20 flex items-center justify-center gap-2 transition-all hover:scale-[1.01] cursor-pointer shrink-0 disabled:opacity-65"
                >
                  <Play className="w-5 h-5 fill-amber-300 text-amber-300" />
                  <span>{isStarting ? 'যাচাই হচ্ছে...' : 'কুইজ শুরু করুন'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* STAGE 2: ACTIVE 20 MCQ QUIZ WITH 10-MIN TIMER */}
        {stage === 'quiz' && (
          <div className="space-y-6">
            {/* Sticky Countdown Timer & Progress Header */}
            <div className="sticky top-20 z-30 bg-white/95 backdrop-blur-md rounded-2xl p-4 sm:p-5 border border-stone-200 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="w-11 h-11 rounded-xl bg-emerald-900 text-white font-bold flex items-center justify-center overflow-hidden shrink-0">
                  {photoUrl ? (
                    <img src={photoUrl} alt={fullName} className="w-full h-full object-cover" />
                  ) : (
                    <span>{fullName.charAt(0)}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-stone-900 text-sm sm:text-base truncate">{fullName}</p>
                  <div className="flex items-center gap-2 text-xs text-stone-600">
                    <span>{profession}</span>
                    <span>•</span>
                    <span className="font-semibold text-emerald-800">
                      উত্তর দিয়েছেন: {toBnDigits(answeredCount)} / {toBnDigits(activeQuestions.length)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Timer Box */}
              <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                <div className="flex-1 sm:w-36 h-2.5 bg-stone-100 rounded-full overflow-hidden border border-stone-200">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-600 to-teal-500 transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>

                <div
                  className={`px-4 py-2 rounded-xl border font-bold flex items-center gap-2 shadow-2xs shrink-0 transition-colors ${
                    isLowTime
                      ? 'bg-rose-50 border-rose-300 text-rose-700 animate-pulse'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <Clock className={`w-4 h-4 ${isLowTime ? 'text-rose-600' : 'text-amber-600'}`} />
                  <span className="text-base sm:text-lg tracking-wider">{formatTimeBn(timeLeft)}</span>
                </div>
              </div>
            </div>

            {quizError && (
              <div className="p-4 bg-rose-50 border border-rose-300 rounded-2xl flex items-start gap-2.5 text-rose-900 text-sm shadow-xs">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <span className="font-semibold">{quizError}</span>
              </div>
            )}

            {/* Questions List */}
            <form onSubmit={handleManualSubmit} className="space-y-5">
              {activeQuestions.map((q, qIdx) => {
                const selectedIdx = answers[q.id];
                const isAnswered = selectedIdx !== undefined;
                const needsAttention = showUnansweredHighlight && !isAnswered;

                return (
                  <div
                    key={q.id}
                    ref={(el) => {
                      questionRefs.current[q.id] = el;
                    }}
                    className={`bg-white rounded-2xl p-5 sm:p-7 border transition-all shadow-xs ${
                      isAnswered
                        ? 'border-emerald-300/90 ring-1 ring-emerald-500/10'
                        : needsAttention
                        ? 'border-rose-400 ring-2 ring-rose-400/25 bg-rose-50/20'
                        : 'border-stone-200/90'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="flex items-start gap-3">
                        <span
                          className={`w-8 h-8 rounded-xl font-bold text-sm flex items-center justify-center shrink-0 mt-0.5 ${
                            isAnswered
                              ? 'bg-emerald-800 text-white'
                              : needsAttention
                              ? 'bg-rose-600 text-white'
                              : 'bg-stone-100 text-stone-700 border border-stone-200'
                          }`}
                        >
                          {toBnDigits(qIdx + 1)}
                        </span>
                        <h3 className="text-base sm:text-lg font-bold text-stone-900 leading-snug">
                          {q.question}
                        </h3>
                      </div>
                      {needsAttention && (
                        <span className="text-[11px] font-bold text-rose-700 bg-rose-100 px-2.5 py-0.5 rounded-full shrink-0">
                          উত্তর বাকি
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-0 sm:pl-11">
                      {q.options.map((optionText, idx) => {
                        const isSelected = selectedIdx === idx;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleSelectOption(q.id, idx)}
                            className={`text-left p-3.5 rounded-xl border transition-all flex items-center gap-3 cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-900 text-white border-emerald-950 shadow-sm'
                                : 'bg-stone-50 hover:bg-emerald-50/60 text-stone-800 border-stone-200 hover:border-emerald-300'
                            }`}
                          >
                            <span
                              className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                                isSelected
                                  ? 'bg-amber-400 text-stone-950'
                                  : 'bg-white text-stone-700 border border-stone-300'
                              }`}
                            >
                              {QUIZ_OPTION_LABELS[idx]}
                            </span>
                            <span className="text-sm sm:text-base font-medium leading-snug">
                              {optionText}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {quizError && (
                <div className="p-4 bg-rose-50 border border-rose-300 rounded-2xl flex items-start gap-2.5 text-rose-900 text-sm shadow-xs">
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <span className="font-semibold">{quizError}</span>
                </div>
              )}

              {/* Submit Button Area */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-md flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="space-y-1 text-center sm:text-left">
                  <p className="font-bold text-stone-900 text-base">
                    সকল প্রশ্নের উত্তর দেওয়া হয়েছে: {toBnDigits(answeredCount)} / {toBnDigits(activeQuestions.length)} টি
                  </p>
                  <p className="text-xs sm:text-sm text-stone-600">
                    সবগুলো উত্তর যাচাই করে নিচের "উত্তর জমা করুন" বাটনে ক্লিক করুন।
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-stone-950 font-extrabold text-base rounded-2xl shadow-lg flex items-center justify-center gap-2 transition-all hover:scale-[1.02] cursor-pointer shrink-0 disabled:opacity-65 disabled:cursor-wait"
                >
                  {isSubmitting ? (
                    <>
                      <span className="w-5 h-5 border-2 border-stone-950 border-t-transparent rounded-full animate-spin" />
                      <span>উত্তরপত্র জমা হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5" />
                      <span>উত্তর জমা করুন</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* STAGE 3: THANK YOU & CONFIRMATION SCREEN */}
        {stage === 'submitted' && submittedRecord && (
          <div className="bg-white rounded-3xl shadow-xl border border-stone-200 p-6 sm:p-10 text-center space-y-6">
            <div className="w-20 h-20 rounded-3xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-inner">
              <Trophy className="w-10 h-10 text-amber-500" />
            </div>

            <div className="space-y-2 max-w-xl mx-auto">
              <span className="inline-block px-3.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                উত্তরপত্র সফলভাবে জমা হয়েছে
              </span>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900">
                অংশগ্রহণের জন্য আন্তরিক ধন্যবাদ, {submittedRecord.fullName}!
              </h2>
              <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
                {submittedRecord.autoSubmitted
                  ? `নির্ধারিত ${toBnDigits(activeConfig.durationMinutes)} মিনিট সময় শেষ হওয়ায় আপনার উত্তরপত্র স্বয়ংক্রিয়ভাবে জমা হয়েছে।`
                  : `আপনার ${toBnDigits(submittedRecord.totalQuestions)}টি প্রশ্নের উত্তর সফলভাবে ফ্রেম অব চাঁদপুর-এর কাছে সংরক্ষিত হয়েছে।`}
              </p>
            </div>

            {/* Participant Summary Card */}
            <div className="max-w-lg mx-auto bg-gradient-to-br from-[#FAF8F5] to-emerald-50/40 rounded-2xl p-5 sm:p-6 border border-stone-200 space-y-4 text-left">
              <div className="flex items-center gap-4 border-b border-stone-200/80 pb-4">
                <div className="w-16 h-16 rounded-2xl bg-emerald-900 text-white font-bold text-xl flex items-center justify-center overflow-hidden shrink-0 border-2 border-emerald-200">
                  {submittedRecord.photoUrl ? (
                    <img
                      src={submittedRecord.photoUrl}
                      alt={submittedRecord.fullName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{submittedRecord.fullName.charAt(0)}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-lg text-stone-900 truncate">{submittedRecord.fullName}</h3>
                  <p className="text-xs sm:text-sm text-stone-600">{submittedRecord.profession}</p>
                  <p className="text-xs text-stone-500 mt-0.5">মোবাইল: {submittedRecord.mobile}</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-white p-3 rounded-xl border border-stone-200/80">
                  <p className="text-[11px] text-stone-500">প্রাপ্ত নম্বর</p>
                  <p className="text-lg sm:text-xl font-extrabold text-emerald-800">
                    {toBnDigits(submittedRecord.score)} / {toBnDigits(submittedRecord.totalQuestions)}
                  </p>
                </div>
                <div className="bg-white p-3 rounded-xl border border-stone-200/80">
                  <p className="text-[11px] text-stone-500">সঠিক উত্তর</p>
                  <p className="text-lg sm:text-xl font-extrabold text-emerald-700">
                    {toBnDigits(submittedRecord.score)}টি
                  </p>
                </div>
                <div className="bg-white p-3 rounded-xl border border-stone-200/80">
                  <p className="text-[11px] text-stone-500">ব্যয়িত সময়</p>
                  <p className="text-lg sm:text-xl font-extrabold text-amber-800">
                    {formatTimeBn(submittedRecord.timeTakenSeconds)}
                  </p>
                </div>
              </div>

              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs sm:text-sm text-amber-950 leading-relaxed flex items-start gap-2.5">
                <Gift className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  সর্বোচ্চ ও সবচেয়ে কম সময়ে সঠিক উত্তরদাতাদের মধ্য থেকে ৩ জন বিজয়ীকে <strong>মোবাইল নম্বর</strong> অথবা <strong>ই-মেইল</strong> এর মাধ্যমে গিফট প্রদান সম্পর্কে জানিয়ে দেওয়া হবে।
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={submittedCardDownloading}
                onClick={async () => {
                  setSubmittedCardDownloading(true);
                  try {
                    const url = await generateQuizCardJpg({
                      submission: submittedRecord,
                      hideMobile: true,
                      questions: activeQuestions,
                    });
                    const link = document.createElement('a');
                    const safeName = submittedRecord.fullName
                      .trim()
                      .replace(/[^\w\u0980-\u09FF-]+/g, '_')
                      .slice(0, 32);
                    link.href = url;
                    link.download = `chandpur-quiz-result-${safeName || 'card'}.jpg`;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  } finally {
                    setSubmittedCardDownloading(false);
                  }
                }}
                className="px-6 py-3 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-stone-950 rounded-xl text-sm font-extrabold flex items-center gap-2 shadow-md transition-colors cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                <span>{submittedCardDownloading ? 'তৈরি হচ্ছে...' : '৪:৫ রেজাল্ট কার্ড ডাউনলোড'}</span>
              </button>
              <ShareLinkButton
                url={buildFullShareUrl('quiz', submittedRecord.id)}
                title={`${submittedRecord.fullName} — চাঁদপুর কুইজ রেজাল্ট কার্ড`}
                label="রেজাল্ট কার্ড লিংক"
              />
              <button
                onClick={() => onNavigate('home')}
                className="px-6 py-3 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>হোম পেজে ফিরে যান</span>
              </button>
              <button
                onClick={() => onNavigate('places')}
                className="px-6 py-3 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-sm font-semibold transition-colors cursor-pointer"
              >
                দর্শনীয় স্থান দেখুন
              </button>
            </div>
          </div>
        )}
          </>
        )}
      </div>
    </div>
  );
};
