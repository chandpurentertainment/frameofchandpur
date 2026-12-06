import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  QuizConfig,
  QuizLotteryDrawRecord,
  QuizLotteryState,
  QuizLotteryWinner,
  QuizQuestion,
  QuizSubmission,
} from '../../types';
import {
  CHANDPUR_QUIZ_QUESTIONS,
  DEFAULT_QUIZ_CONFIG,
  QUIZ_OPTION_LABELS,
  formatTimeBn,
  toBnDigits,
} from '../../data/quizData';
import { generateQuizCardJpg } from '../../utils/quizCardGenerator';
import {
  Award,
  CheckCircle2,
  Download,
  Edit,
  Eye,
  EyeOff,
  FileImage,
  Gift,
  Mail,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Trophy,
  User,
  Briefcase,
  Clock,
  X,
  XCircle,
  ExternalLink,
  AlertTriangle,
  FileText,
  Sliders,
  Sparkles,
  Copy,
  Check,
  Radio,
  Zap,
  History,
  Smartphone,
  Wifi,
  Ban,
  Undo2,
  ShieldAlert,
  FileSpreadsheet,
  Link2,
} from 'lucide-react';
import { analyzeQuizDeviceDuplicates } from '../../utils/deviceSignal';
import { publishQuizResultCardsBatchCloud } from '../../utils/cloudStore';
import { buildQuizResultCardUrl, exportQuizSubmissionsToExcel } from '../../utils/excelExport';
import { copyTextReliably } from '../../utils/router';

interface QuizAdminPanelProps {
  quizMenuEnabled: boolean;
  onToggleQuizMenu: (enabled: boolean) => void;
  submissions: QuizSubmission[];
  onDeleteSubmission: (id: string) => void;
  questions: QuizQuestion[];
  onSaveQuestions: (questions: QuizQuestion[]) => void;
  quizConfig: QuizConfig;
  onSaveQuizConfig: (config: QuizConfig) => void;
  quizLotteryState?: QuizLotteryState | null;
  onSaveQuizLottery?: (state: QuizLotteryState) => void;
  onToggleLotteryExclusion?: (id: string, excluded: boolean) => void;
  onPreviewQuizPage?: () => void;
}

const MAX_LOTTERY_DRAWS_PER_DAY = 5;
const LOTTERY_PICK_COUNT = 3;

function getLocalDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function cryptoShuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    let randIdx = Math.floor(Math.random() * (i + 1));
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      randIdx = buf[0] % (i + 1);
    }
    const tmp = copy[i];
    copy[i] = copy[randIdx];
    copy[randIdx] = tmp;
  }
  return copy;
}

export const QuizAdminPanel: React.FC<QuizAdminPanelProps> = ({
  quizMenuEnabled,
  onToggleQuizMenu,
  submissions,
  onDeleteSubmission,
  questions,
  onSaveQuestions,
  quizConfig,
  onSaveQuizConfig,
  quizLotteryState,
  onSaveQuizLottery,
  onToggleLotteryExclusion,
  onPreviewQuizPage,
}) => {
  const [subTab, setSubTab] = useState<'submissions' | 'winners' | 'editor'>('submissions');

  // Submissions View State
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'latest' | 'score'>('latest');
  const [deviceFilter, setDeviceFilter] = useState<'all' | 'flagged' | 'excluded'>('all');
  const [selectedSubmission, setSelectedSubmission] = useState<QuizSubmission | null>(null);
  const [hideMobileOnCard, setHideMobileOnCard] = useState<boolean>(false);
  const [cardPreviewUrl, setCardPreviewUrl] = useState<string | null>(null);
  const [cardGenerating, setCardGenerating] = useState<boolean>(false);
  const [modalViewMode, setModalViewMode] = useState<'card' | 'details'>('card');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);

  // Top & Fastest Leaderboard + Live Auto-Lottery State
  const [poolScope, setPoolScope] = useState<'max-all' | 'top-10' | 'top-5'>('top-10');
  const [isDrawingLive, setIsDrawingLive] = useState(false);
  const [drawCountdown, setDrawCountdown] = useState(0);
  const [rollingSlots, setRollingSlots] = useState<QuizSubmission[]>([]);
  const [copiedWinners, setCopiedWinners] = useState(false);
  const lotteryIntervalRef = useRef<number | null>(null);
  const lotteryTimeoutRef = useRef<number | null>(null);

  // Quiz Config Editor State
  const [configTitle, setConfigTitle] = useState(quizConfig.title);
  const [configSubtitle, setConfigSubtitle] = useState(quizConfig.subtitle);
  const [configDuration, setConfigDuration] = useState(String(quizConfig.durationMinutes));
  const [configSavedMsg, setConfigSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    setConfigTitle(quizConfig.title);
    setConfigSubtitle(quizConfig.subtitle);
    setConfigDuration(String(quizConfig.durationMinutes));
  }, [quizConfig]);

  useEffect(() => {
    return () => {
      if (lotteryIntervalRef.current) window.clearInterval(lotteryIntervalRef.current);
      if (lotteryTimeoutRef.current) window.clearTimeout(lotteryTimeoutRef.current);
    };
  }, []);

  // Question Modal Editor State
  const [editingQuestion, setEditingQuestion] = useState<QuizQuestion | null>(null);
  const [isNewQuestion, setIsNewQuestion] = useState(false);
  const [qText, setQText] = useState('');
  const [qOpt0, setQOpt0] = useState('');
  const [qOpt1, setQOpt1] = useState('');
  const [qOpt2, setQOpt2] = useState('');
  const [qOpt3, setQOpt3] = useState('');
  const [qCorrect, setQCorrect] = useState<number>(0);
  const [deleteQuestionId, setDeleteQuestionId] = useState<number | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const duplicateSignals = useMemo(() => analyzeQuizDeviceDuplicates(submissions), [submissions]);
  const flaggedCount = useMemo(
    () => submissions.filter((s) => duplicateSignals[s.id]?.isFlagged).length,
    [submissions, duplicateSignals]
  );
  const excludedCount = useMemo(
    () => submissions.filter((s) => Boolean(s.lotteryExcluded)).length,
    [submissions]
  );

  const filteredSubmissions = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = submissions.filter((s) => {
      if (deviceFilter === 'flagged' && !duplicateSignals[s.id]?.isFlagged) return false;
      if (deviceFilter === 'excluded' && !s.lotteryExcluded) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.profession.toLowerCase().includes(q) ||
        s.mobile.toLowerCase().includes(q) ||
        (s.email && s.email.toLowerCase().includes(q)) ||
        (s.networkIp && s.networkIp.toLowerCase().includes(q)) ||
        (s.deviceSummary && s.deviceSummary.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'score') {
        if (b.score !== a.score) return b.score - a.score;
        return a.timeTakenSeconds - b.timeTakenSeconds;
      }
      return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
    });
  }, [submissions, searchTerm, sortBy, deviceFilter, duplicateSignals]);

  // Generate live 4:5 JPG preview whenever selectedSubmission or hideMobileOnCard changes
  useEffect(() => {
    let active = true;
    if (!selectedSubmission) {
      setCardPreviewUrl(null);
      return;
    }

    setCardGenerating(true);
    generateQuizCardJpg({
      submission: selectedSubmission,
      hideMobile: hideMobileOnCard,
      questions,
    })
      .then((url) => {
        if (active) {
          setCardPreviewUrl(url);
          setCardGenerating(false);
        }
      })
      .catch((err) => {
        console.error('Failed to generate quiz card:', err);
        if (active) setCardGenerating(false);
      });

    return () => {
      active = false;
    };
  }, [selectedSubmission, hideMobileOnCard, questions]);

  const handleDownloadJpg = async () => {
    if (!selectedSubmission) return;
    const url =
      cardPreviewUrl ||
      (await generateQuizCardJpg({
        submission: selectedSubmission,
        hideMobile: hideMobileOnCard,
        questions,
      }));
    const link = document.createElement('a');
    const safeName = selectedSubmission.fullName
      .trim()
      .replace(/[^\w\u0980-\u09FF-]+/g, '_')
      .slice(0, 32);
    link.href = url;
    link.download = `quiz-card-${safeName || 'participant'}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportAllToExcel = async () => {
    if (submissions.length === 0 || isExportingExcel) return;
    setIsExportingExcel(true);
    setExportNotice(null);
    try {
      const pubRes = await publishQuizResultCardsBatchCloud(submissions);
      exportQuizSubmissionsToExcel(submissions, duplicateSignals);
      if (pubRes.authRequired) {
        setExportNotice(
          `${toBnDigits(submissions.length)} জনের Excel ডাউনলোড হয়েছে। মেসেজে পাঠানো রেজাল্ট লিংক সবার ফোনে চালু রাখতে ক্লাউড সিঙ্ক (Google লগইন) সংযুক্ত করুন।`
        );
      } else {
        setExportNotice(
          `${toBnDigits(submissions.length)} জন অংশগ্রহণকারীর তথ্য ও সক্রিয় রেজাল্ট কার্ড লিংকসহ Excel (.xlsx) ডাউনলোড সম্পন্ন হয়েছে!`
        );
      }
      window.setTimeout(() => setExportNotice(null), 6500);
    } finally {
      setIsExportingExcel(false);
    }
  };

  const handleCopyParticipantResultLink = async (sub: QuizSubmission) => {
    const url = buildQuizResultCardUrl(sub.id);
    const copied = await copyTextReliably(url);
    if (copied) {
      setCopiedLinkId(sub.id);
      window.setTimeout(() => {
        setCopiedLinkId((prev) => (prev === sub.id ? null : prev));
      }, 2500);
    }
    void publishQuizResultCardsBatchCloud([sub]);
  };

  const handleSaveConfigSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Math.max(1, Math.min(120, parseInt(configDuration, 10) || 10));
    onSaveQuizConfig({
      title: configTitle.trim() || DEFAULT_QUIZ_CONFIG.title,
      subtitle: configSubtitle.trim() || DEFAULT_QUIZ_CONFIG.subtitle,
      durationMinutes: mins,
    });
    setConfigSavedMsg('কুইজ শিরোনাম ও সময়সীমা সফলভাবে আপডেট হয়েছে!');
    setTimeout(() => setConfigSavedMsg(null), 3500);
  };

  const openEditQuestion = (q: QuizQuestion) => {
    setIsNewQuestion(false);
    setEditingQuestion(q);
    setQText(q.question);
    setQOpt0(q.options[0]);
    setQOpt1(q.options[1]);
    setQOpt2(q.options[2]);
    setQOpt3(q.options[3]);
    setQCorrect(q.correctIndex);
  };

  const openNewQuestion = () => {
    const maxId = questions.reduce((max, item) => Math.max(max, item.id), 0);
    setIsNewQuestion(true);
    setEditingQuestion({
      id: maxId + 1,
      question: '',
      options: ['', '', '', ''],
      correctIndex: 0,
    });
    setQText('');
    setQOpt0('');
    setQOpt1('');
    setQOpt2('');
    setQOpt3('');
    setQCorrect(0);
  };

  const handleSaveQuestionModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion || !qText.trim() || !qOpt0.trim() || !qOpt1.trim() || !qOpt2.trim() || !qOpt3.trim()) {
      return;
    }

    const updatedItem: QuizQuestion = {
      id: editingQuestion.id,
      question: qText.trim(),
      options: [qOpt0.trim(), qOpt1.trim(), qOpt2.trim(), qOpt3.trim()],
      correctIndex: qCorrect,
    };

    if (isNewQuestion) {
      onSaveQuestions([...questions, updatedItem]);
    } else {
      onSaveQuestions(questions.map((q) => (q.id === updatedItem.id ? updatedItem : q)));
    }
    setEditingQuestion(null);
  };

  const perfectCount = submissions.filter((s) => s.score === s.totalQuestions).length;
  const avgScore =
    submissions.length > 0
      ? (submissions.reduce((acc, s) => acc + s.score, 0) / submissions.length).toFixed(1)
      : '0';

  // Ranked Leaderboard: Highest Score DESC -> Fastest Time ASC -> Earliest Submitted ASC
  const rankedSubmissions = useMemo(() => {
    return [...submissions].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.timeTakenSeconds !== b.timeTakenSeconds) return a.timeTakenSeconds - b.timeTakenSeconds;
      return new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime();
    });
  }, [submissions]);

  // Only non-excluded participants can enter the auto-lottery pool
  const nonExcludedRanked = useMemo(
    () => rankedSubmissions.filter((s) => !s.lotteryExcluded),
    [rankedSubmissions]
  );

  const maxAchievedScore = nonExcludedRanked.length > 0 ? nonExcludedRanked[0].score : 0;

  // Eligible Pool strictly from the non-excluded fastest & highest-scoring respondents
  const { eligiblePool, poolScopeLabel } = useMemo(() => {
    if (nonExcludedRanked.length === 0) {
      return { eligiblePool: [] as QuizSubmission[], poolScopeLabel: 'সর্বোচ্চ ও দ্রুততম উত্তরদাতা' };
    }

    const topScorers = nonExcludedRanked.filter((s) => s.score === maxAchievedScore);

    if (poolScope === 'top-5') {
      const cap = Math.min(5, nonExcludedRanked.length);
      return {
        eligiblePool: nonExcludedRanked.slice(0, cap),
        poolScopeLabel: `সর্বোচ্চ স্কোর ও সবচেয়ে কম সময়ে সেরা ${toBnDigits(cap)} জন`,
      };
    }

    if (poolScope === 'max-all') {
      const pool =
        topScorers.length >= LOTTERY_PICK_COUNT || nonExcludedRanked.length < LOTTERY_PICK_COUNT
          ? topScorers
          : nonExcludedRanked.slice(0, LOTTERY_PICK_COUNT);
      return {
        eligiblePool: pool,
        poolScopeLabel: `সকল সর্বোচ্চ স্কোরার ও দ্রুততম (${toBnDigits(pool.length)} জন)`,
      };
    }

    // Default 'top-10': top scorers up to fastest 10 (and at least 3 if total >= 3)
    const cap = Math.min(10, nonExcludedRanked.length);
    const fastestTopScorers =
      topScorers.length >= LOTTERY_PICK_COUNT
        ? topScorers.slice(0, cap)
        : nonExcludedRanked.slice(0, Math.min(cap, Math.max(LOTTERY_PICK_COUNT, topScorers.length)));
    return {
      eligiblePool: fastestTopScorers,
      poolScopeLabel: `সর্বোচ্চ স্কোর ও দ্রুততম সেরা ${toBnDigits(fastestTopScorers.length)} জন`,
    };
  }, [nonExcludedRanked, maxAchievedScore, poolScope]);

  const eligibleIds = useMemo(() => new Set(eligiblePool.map((s) => s.id)), [eligiblePool]);

  const todayDateStr = getLocalDateStr();
  const drawsUsedToday =
    quizLotteryState && quizLotteryState.todayDate === todayDateStr
      ? Math.max(0, Math.min(MAX_LOTTERY_DRAWS_PER_DAY, quizLotteryState.todayDrawCount || 0))
      : 0;
  const drawsRemainingToday = Math.max(0, MAX_LOTTERY_DRAWS_PER_DAY - drawsUsedToday);

  const handleRunLiveLottery = () => {
    if (isDrawingLive || drawsRemainingToday <= 0 || eligiblePool.length < LOTTERY_PICK_COUNT) {
      return;
    }

    if (lotteryIntervalRef.current) window.clearInterval(lotteryIntervalRef.current);
    if (lotteryTimeoutRef.current) window.clearTimeout(lotteryTimeoutRef.current);

    setIsDrawingLive(true);
    setDrawCountdown(3);
    setRollingSlots(cryptoShuffle(eligiblePool).slice(0, LOTTERY_PICK_COUNT));

    const startTime = Date.now();
    const durationMs = 3200;

    lotteryIntervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const secsLeft = Math.max(1, Math.ceil((durationMs - elapsed) / 1000));
      setDrawCountdown(secsLeft);
      setRollingSlots(cryptoShuffle(eligiblePool).slice(0, LOTTERY_PICK_COUNT));
    }, 110);

    lotteryTimeoutRef.current = window.setTimeout(() => {
      if (lotteryIntervalRef.current) {
        window.clearInterval(lotteryIntervalRef.current);
        lotteryIntervalRef.current = null;
      }

      const selectedSubs = cryptoShuffle(eligiblePool).slice(0, LOTTERY_PICK_COUNT);
      const winners: QuizLotteryWinner[] = selectedSubs.map((sub) => {
        const rankIdx = rankedSubmissions.findIndex((r) => r.id === sub.id);
        return {
          submissionId: sub.id,
          fullName: sub.fullName,
          profession: sub.profession,
          score: sub.score,
          totalQuestions: sub.totalQuestions,
          timeTakenSeconds: sub.timeTakenSeconds,
          rank: rankIdx >= 0 ? rankIdx + 1 : 1,
        };
      });

      const currentToday = getLocalDateStr();
      const prevCountToday =
        quizLotteryState && quizLotteryState.todayDate === currentToday
          ? quizLotteryState.todayDrawCount
          : 0;
      const nextDrawNum = Math.min(MAX_LOTTERY_DRAWS_PER_DAY, prevCountToday + 1);
      const nowIso = new Date().toISOString();

      const drawRecord: QuizLotteryDrawRecord = {
        id: `draw-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        drawnAt: nowIso,
        drawNumberToday: nextDrawNum,
        eligiblePoolCount: eligiblePool.length,
        poolScopeLabel,
        winners,
      };

      const prevHistory = Array.isArray(quizLotteryState?.history) ? quizLotteryState.history : [];
      const nextState: QuizLotteryState = {
        todayDate: currentToday,
        todayDrawCount: nextDrawNum,
        latestDraw: drawRecord,
        history: [drawRecord, ...prevHistory].slice(0, 15),
        updatedAt: nowIso,
      };

      onSaveQuizLottery?.(nextState);
      setIsDrawingLive(false);
      setDrawCountdown(0);
    }, durationMs);
  };

  const handleCopyWinnersSummary = () => {
    const latest = quizLotteryState?.latestDraw;
    if (!latest || !latest.winners.length) return;
    const lines = [
      '🏆 মহান বিজয় দিবস চাঁদপুর কুইজ — অটো লটারি বিজয়ী তালিকা (৩ জন)',
      `ড্র সময়: ${new Date(latest.drawnAt).toLocaleString('bn-BD')}`,
      '',
      ...latest.winners.map((w, i) => {
        const fullSub = submissions.find((s) => s.id === w.submissionId);
        return `${toBnDigits(i + 1)}. ${w.fullName} (${w.profession}) — স্কোর: ${toBnDigits(w.score)}/${toBnDigits(w.totalQuestions)}, সময়: ${formatTimeBn(w.timeTakenSeconds)}${fullSub?.mobile ? `, মোবাইল: ${fullSub.mobile}` : ''}`;
      }),
    ];
    navigator.clipboard?.writeText(lines.join('\n')).then(() => {
      setCopiedWinners(true);
      setTimeout(() => setCopiedWinners(false), 2500);
    }).catch(() => {});
  };

  const modalQuestions =
    selectedSubmission?.questionsSnapshot && selectedSubmission.questionsSnapshot.length > 0
      ? selectedSubmission.questionsSnapshot
      : questions;

  return (
    <div className="space-y-6">
      {/* 1. MENU VISIBILITY SWITCH CARD */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
              quizMenuEnabled
                ? 'bg-emerald-900 text-amber-300 shadow-md'
                : 'bg-stone-100 text-stone-500 border border-stone-200'
            }`}
          >
            <Gift className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-serif font-bold text-lg text-stone-900">
                "কুইজ" মেনু চালু / বন্ধ করুন (Menu Switch ON/OFF)
              </h2>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                  quizMenuEnabled
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-stone-100 text-stone-600 border-stone-200'
                }`}
              >
                {quizMenuEnabled ? '● মেনুতে চালু আছে (ON)' : '○ মেনুতে বন্ধ আছে (OFF)'}
              </span>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              সুইচটি অন করলে ওয়েবসাইটের মূল নেভিগেশন মেনুতে <strong>"কুইজ"</strong> মেনু যুক্ত হবে এবং ভিজিটররা কুইজে অংশগ্রহণ করতে পারবে। বন্ধ করলে মূল মেনু থেকে সরে যাবে।
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start md:self-auto shrink-0">
          {quizMenuEnabled && onPreviewQuizPage && (
            <button
              type="button"
              onClick={onPreviewQuizPage}
              className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>কুইজ পেজ দেখুন</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Toggle Switch Button */}
          <button
            type="button"
            role="switch"
            aria-checked={quizMenuEnabled}
            onClick={() => onToggleQuizMenu(!quizMenuEnabled)}
            className={`relative inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer shadow-sm ${
              quizMenuEnabled
                ? 'bg-emerald-800 hover:bg-emerald-900 text-white'
                : 'bg-stone-800 hover:bg-stone-900 text-white'
            }`}
          >
            <div
              className={`w-10 h-5 rounded-full relative transition-colors ${
                quizMenuEnabled ? 'bg-emerald-400' : 'bg-stone-600'
              }`}
            >
              <span
                className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                  quizMenuEnabled ? 'left-5.5' : 'left-0.5'
                }`}
              />
            </div>
            <span>{quizMenuEnabled ? 'সুইচ অন (ON)' : 'সুইচ অফ (OFF)'}</span>
          </button>
        </div>
      </div>

      {/* SUB-TABS: SUBMISSIONS vs FASTEST LEADERBOARD & LOTTERY vs EDIT QUIZ */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-2xl border border-stone-200 shadow-2xs w-fit">
        <button
          type="button"
          onClick={() => setSubTab('submissions')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer ${
            subTab === 'submissions'
              ? 'bg-emerald-900 text-white shadow-xs'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>জমাকৃত উত্তরপত্র ও প্রোফাইল ({toBnDigits(submissions.length)})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('winners')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer ${
            subTab === 'winners'
              ? 'bg-gradient-to-r from-emerald-900 to-teal-800 text-amber-300 shadow-xs'
              : 'text-stone-700 hover:bg-amber-50 hover:text-emerald-900'
          }`}
        >
          <Trophy className="w-4 h-4" />
          <span>সর্বোচ্চ ও দ্রুততম উত্তরদাতা এবং লাইভ লটারি</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
              subTab === 'winners'
                ? 'bg-amber-400 text-stone-950'
                : 'bg-emerald-100 text-emerald-900'
            }`}
          >
            {toBnDigits(eligiblePool.length)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('editor')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer ${
            subTab === 'editor'
              ? 'bg-emerald-900 text-white shadow-xs'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>কুইজ ও প্রশ্ন এডিট করুন ({toBnDigits(questions.length)}টি প্রশ্ন)</span>
        </button>
      </div>

      {/* SUB-TAB 1: SUBMISSIONS & CARDS */}
      {subTab === 'submissions' && (
        <>
          {/* QUIZ STATS */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
              <p className="text-xs text-stone-500 font-medium">মোট অংশগ্রহণকারী</p>
              <div className="flex items-baseline justify-between mt-1.5">
                <h3 className="text-2xl font-bold text-stone-900">{toBnDigits(submissions.length)} জন</h3>
                <span className="text-[11px] text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full font-semibold">
                  জমাকৃত উত্তরপত্র
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
              <p className="text-xs text-stone-500 font-medium">পূর্ণ নম্বর প্রাপ্ত</p>
              <div className="flex items-baseline justify-between mt-1.5">
                <h3 className="text-2xl font-bold text-emerald-900">{toBnDigits(perfectCount)} জন</h3>
                <span className="text-[11px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                  <Trophy className="w-3 h-3" />
                  <span>গিফট বিজয়ী যোগ্য</span>
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
              <p className="text-xs text-stone-500 font-medium">গড় প্রাপ্ত নম্বর</p>
              <div className="flex items-baseline justify-between mt-1.5">
                <h3 className="text-2xl font-bold text-stone-900">
                  {toBnDigits(avgScore)} / {toBnDigits(questions.length)}
                </h3>
                <span className="text-[11px] text-stone-600 bg-stone-100 px-2 py-0.5 rounded-full">
                  মোট প্রশ্নের মধ্যে
                </span>
              </div>
            </div>
          </div>

          {/* SUBMISSIONS LIST & FILTERS */}
          <div className="bg-white rounded-3xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-stone-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h3 className="font-serif font-bold text-base sm:text-lg text-stone-900">
                  জমাকৃত উত্তরপত্র ও অংশগ্রহণকারীর প্রোফাইল
                </h3>
                <p className="text-xs text-stone-500">
                  প্রত্যেক অংশগ্রহণকারীর প্রোফাইল, ডিভাইস/IP সতর্কতা দেখুন এবং ৪:৫ উত্তরপত্র কার্ড JPG ডাউনলোড করুন
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="নাম, মোবাইল বা IP খুঁজুন..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8 pr-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs focus:outline-none focus:border-emerald-700 w-48 sm:w-52"
                  />
                </div>

                <select
                  value={deviceFilter}
                  onChange={(e) => setDeviceFilter(e.target.value as 'all' | 'flagged' | 'excluded')}
                  className="px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs font-medium text-stone-800 cursor-pointer"
                >
                  <option value="all">সকল উত্তরপত্র ({toBnDigits(submissions.length)})</option>
                  <option value="flagged">একই ডিভাইস/IP ({toBnDigits(flaggedCount)})</option>
                  <option value="excluded">লটারি থেকে বাদ ({toBnDigits(excludedCount)})</option>
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'latest' | 'score')}
                  className="px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs font-medium text-stone-800 cursor-pointer"
                >
                  <option value="latest">সর্বশেষ জমা অনুযায়ী</option>
                  <option value="score">সর্বোচ্চ নম্বর অনুযায়ী</option>
                </select>

                <button
                  type="button"
                  onClick={handleExportAllToExcel}
                  disabled={submissions.length === 0 || isExportingExcel}
                  className="px-3.5 py-2 bg-gradient-to-r from-emerald-800 to-teal-700 hover:from-emerald-900 hover:to-teal-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  title="সকল অংশগ্রহণকারীর তথ্য ও রেজাল্ট কার্ড লিংকসহ Excel ফাইল ডাউনলোড করুন"
                >
                  <FileSpreadsheet className="w-4 h-4 text-amber-300" />
                  <span>{isExportingExcel ? 'এক্সপোর্ট হচ্ছে...' : `Excel এক্সপোর্ট (${toBnDigits(submissions.length)})`}</span>
                </button>
              </div>
            </div>

            {exportNotice && (
              <div className="px-4 sm:px-5 py-3 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between gap-2 text-xs text-emerald-900">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{exportNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setExportNotice(null)}
                  className="p-1 text-emerald-700 hover:bg-emerald-100 rounded-lg cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {flaggedCount > 0 && (
              <div className="px-4 sm:px-5 py-3 bg-amber-50/90 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>
                    সতর্কতা: <strong>{toBnDigits(flaggedCount)}টি</strong> উত্তরপত্রে একই ডিভাইস বা একই IP থেকে একাধিক অংশগ্রহণ শনাক্ত হয়েছে। চাইলে যাচাই করে লটারি থেকে বাদ দিতে পারবেন।
                  </span>
                </div>
                {deviceFilter !== 'flagged' && (
                  <button
                    type="button"
                    onClick={() => setDeviceFilter('flagged')}
                    className="px-2.5 py-1 bg-amber-200/80 hover:bg-amber-300 text-amber-950 rounded-lg font-bold cursor-pointer"
                  >
                    শুধু এগুলো দেখুন
                  </button>
                )}
              </div>
            )}

            {filteredSubmissions.length === 0 ? (
              <div className="p-12 text-center space-y-2 text-stone-500">
                <Award className="w-10 h-10 text-stone-300 mx-auto" />
                <p className="font-bold text-stone-800 text-base">
                  {submissions.length === 0
                    ? 'এখনো কোনো কুইজ উত্তরপত্র জমা হয়নি'
                    : 'অনুসন্ধানের সাথে মিলে এমন কোনো প্রোফাইল পাওয়া যায়নি'}
                </p>
                <p className="text-xs text-stone-500 max-w-md mx-auto">
                  ভিজিটররা কুইজ মেনুতে গিয়ে অংশগ্রহণ করলে তাদের প্রোফাইল, স্কোর এবং উত্তরপত্র কার্ড এখানে স্বয়ংক্রিয়ভাবে জমা হবে।
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#F8F6F0] text-stone-700 font-semibold border-b border-stone-200">
                    <tr>
                      <th className="py-3 px-4">অংশগ্রহণকারী</th>
                      <th className="py-3 px-4">মোবাইল ও ই-মেইল</th>
                      <th className="py-3 px-4">ডিভাইস ও IP শনাক্তকরণ</th>
                      <th className="py-3 px-4 text-center">নম্বর ও সময়</th>
                      <th className="py-3 px-4 text-right">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {filteredSubmissions.map((sub) => {
                      const sig = duplicateSignals[sub.id];
                      const isExcluded = Boolean(sub.lotteryExcluded);
                      return (
                        <tr
                          key={sub.id}
                          className={`transition-colors ${
                            isExcluded
                              ? 'bg-rose-50/40 hover:bg-rose-50/70'
                              : sig?.isFlagged
                              ? 'bg-amber-50/35 hover:bg-amber-50/70'
                              : 'hover:bg-stone-50/80'
                          }`}
                        >
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-emerald-900 text-amber-300 font-bold flex items-center justify-center overflow-hidden shrink-0 border border-stone-200">
                                {sub.photoUrl ? (
                                  <img
                                    src={sub.photoUrl}
                                    alt={sub.fullName}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <span>{sub.fullName.charAt(0)}</span>
                                )}
                              </div>
                              <div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <p className="font-bold text-stone-900 text-sm">{sub.fullName}</p>
                                  {isExcluded && (
                                    <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 text-[10px] font-bold">
                                      লটারি বাদ
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-stone-500">
                                  {sub.profession} • {new Date(sub.submittedAt).toLocaleString('bn-BD')}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-stone-800">{sub.mobile}</p>
                            {sub.email && <p className="text-[11px] text-stone-500">{sub.email}</p>}
                          </td>
                          <td className="py-3 px-4 space-y-1">
                            {sig?.isFlagged ? (
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                  sig.hasSameDeviceId || sig.hasSameFingerprint
                                    ? 'bg-rose-100 text-rose-800 border-rose-200'
                                    : 'bg-amber-100 text-amber-900 border-amber-200'
                                }`}
                                title={
                                  sig.matchedNames.length > 0
                                    ? `মিলেছে: ${sig.matchedNames.join(', ')}`
                                    : undefined
                                }
                              >
                                <ShieldAlert className="w-3 h-3" />
                                <span>{sig.badgeLabel}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-semibold">
                                একক ডিভাইস
                              </span>
                            )}
                            <div className="text-[11px] text-stone-500 space-y-0.5">
                              {sub.deviceSummary && (
                                <p className="flex items-center gap-1">
                                  <Smartphone className="w-3 h-3 text-stone-400 shrink-0" />
                                  <span>{sub.deviceSummary}</span>
                                </p>
                              )}
                              {sub.networkIp && (
                                <p className="flex items-center gap-1 font-mono text-[10px]">
                                  <Wifi className="w-3 h-3 text-stone-400 shrink-0" />
                                  <span>{sub.networkIp}</span>
                                </p>
                              )}
                              {sig?.isFlagged && sig.matchedNames.length > 0 && (
                                <p className="text-[10px] text-rose-700 font-medium truncate max-w-[200px]">
                                  সাথে মিলেছে: {sig.matchedNames.slice(0, 2).join(', ')}
                                  {sig.matchedNames.length > 2 ? '...' : ''}
                                </p>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center space-y-1">
                            <div>
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold ${
                                  sub.score >= Math.ceil(sub.totalQuestions * 0.8)
                                    ? 'bg-emerald-100 text-emerald-900'
                                    : sub.score >= Math.ceil(sub.totalQuestions * 0.5)
                                    ? 'bg-amber-100 text-amber-900'
                                    : 'bg-rose-100 text-rose-900'
                                }`}
                              >
                                {toBnDigits(sub.score)} / {toBnDigits(sub.totalQuestions)}
                              </span>
                            </div>
                            <p className="text-[11px] text-stone-600 font-medium">
                              {formatTimeBn(sub.timeTakenSeconds)}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              {onToggleLotteryExclusion && (
                                <button
                                  type="button"
                                  onClick={() => onToggleLotteryExclusion(sub.id, !isExcluded)}
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer border ${
                                    isExcluded
                                      ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                                      : 'bg-amber-50 hover:bg-rose-50 text-amber-900 hover:text-rose-800 border-amber-200 hover:border-rose-200'
                                  }`}
                                  title={isExcluded ? 'পুনরায় লটারিতে যুক্ত করুন' : 'লটারি থেকে বাদ দিন'}
                                >
                                  {isExcluded ? (
                                    <>
                                      <Undo2 className="w-3.5 h-3.5" />
                                      <span>লটারিতে রাখুন</span>
                                    </>
                                  ) : (
                                    <>
                                      <Ban className="w-3.5 h-3.5" />
                                      <span>লটারি বাদ</span>
                                    </>
                                  )}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleCopyParticipantResultLink(sub)}
                                className="px-2.5 py-1.5 bg-stone-100 hover:bg-emerald-50 text-stone-800 hover:text-emerald-900 border border-stone-200 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                                title="অংশগ্রহণকারীকে মেসেজে পাঠানোর জন্য রেজাল্ট কার্ড লিংক কপি করুন"
                              >
                                {copiedLinkId === sub.id ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                                    <span className="text-emerald-800">কপি হয়েছে</span>
                                  </>
                                ) : (
                                  <>
                                    <Link2 className="w-3.5 h-3.5 text-emerald-700" />
                                    <span>লিংক</span>
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedSubmission(sub);
                                  setModalViewMode('card');
                                }}
                                className="px-3 py-1.5 bg-emerald-900 hover:bg-emerald-950 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <FileImage className="w-3.5 h-3.5 text-amber-300" />
                                <span>কার্ড</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteConfirmId(sub.id)}
                                className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                title="উত্তরপত্র মুছে ফেলুন"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* SUB-TAB 2: FASTEST & HIGHEST-SCORING LEADERBOARD + LIVE AUTO-LOTTERY */}
      {subTab === 'winners' && (
        <div className="space-y-6">
          {/* LIVE AUTO-LOTTERY CONSOLE */}
          <div className="bg-gradient-to-br from-emerald-950 via-teal-900 to-emerald-950 rounded-3xl p-5 sm:p-7 text-white shadow-xl border border-emerald-800/70 space-y-6 relative overflow-hidden">
            <div className="absolute -top-20 -right-20 w-64 h-64 bg-amber-400/15 rounded-full blur-3xl pointer-events-none" />

            {/* Header Row */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/15 pb-5 relative z-10">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold tracking-wide border ${
                      isDrawingLive
                        ? 'bg-rose-500 text-white border-rose-300 animate-pulse'
                        : 'bg-rose-500/20 text-rose-200 border-rose-400/40'
                    }`}
                  >
                    <Radio className="w-3.5 h-3.5" />
                    <span>{isDrawingLive ? '● LIVE লটারি ড্র চলছে...' : '● অ্যাডমিন প্যানেল লাইভ লটারি'}</span>
                  </span>

                  <span className="px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[11px] font-bold">
                    আজকের সুযোগ বাকি: {toBnDigits(drawsRemainingToday)} / {toBnDigits(MAX_LOTTERY_DRAWS_PER_DAY)} বার
                  </span>
                </div>

                <h3 className="font-serif font-bold text-xl sm:text-2xl text-white flex items-center gap-2">
                  <Gift className="w-6 h-6 text-amber-300 shrink-0" />
                  <span>অটো লটারি — ৩ জন গিফট বিজয়ী বাছাই</span>
                </h3>
                <p className="text-xs sm:text-sm text-emerald-100/90 max-w-2xl">
                  শুধুমাত্র <strong>সবচেয়ে কম সময়ে ও সর্বোচ্চ সঠিক উত্তরদাতাদের</strong> তালিকা থেকেই অটো লটারি কার্যকর হবে।
                </p>
              </div>

              {/* Pool Scope & Lottery Switch Button */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <div className="space-y-1">
                  <label className="block text-[11px] text-amber-200 font-semibold">
                    যোগ্য প্রার্থীর তালিকা (লটারি পুল)
                  </label>
                  <select
                    value={poolScope}
                    disabled={isDrawingLive}
                    onChange={(e) => setPoolScope(e.target.value as 'max-all' | 'top-10' | 'top-5')}
                    className="px-3 py-2.5 bg-emerald-900/80 border border-emerald-700 rounded-xl text-xs font-semibold text-white focus:outline-none focus:border-amber-400 cursor-pointer disabled:opacity-60"
                  >
                    <option value="top-10">সর্বোচ্চ ও দ্রুততম সেরা ১০ জন</option>
                    <option value="top-5">সর্বোচ্চ ও দ্রুততম সেরা ৫ জন</option>
                    <option value="max-all">সকল সর্বোচ্চ স্কোরার ({toBnDigits(maxAchievedScore)} নম্বর)</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleRunLiveLottery}
                  disabled={
                    isDrawingLive ||
                    drawsRemainingToday <= 0 ||
                    eligiblePool.length < LOTTERY_PICK_COUNT
                  }
                  className="px-6 py-3.5 bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 hover:from-amber-300 hover:to-amber-200 text-stone-950 font-extrabold text-sm rounded-2xl shadow-lg flex items-center justify-center gap-2 transition-all hover:scale-[1.02] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 self-end sm:self-auto"
                >
                  {isDrawingLive ? (
                    <>
                      <Sparkles className="w-5 h-5 animate-spin" />
                      <span>লাইভ ড্র চলছে ({toBnDigits(drawCountdown)})...</span>
                    </>
                  ) : drawsRemainingToday <= 0 ? (
                    <>
                      <Clock className="w-5 h-5" />
                      <span>আজকের ৫ বার শেষ হয়েছে</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-5 h-5 fill-stone-950" />
                      <span>লটারি সুইচ (৩ জন বাছাই)</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Validation Notice if < 3 eligible or 5/5 used */}
            {eligiblePool.length < LOTTERY_PICK_COUNT && (
              <div className="p-3.5 rounded-2xl bg-amber-400/15 border border-amber-300/35 text-amber-100 text-xs flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
                <span>
                  অটো লটারিতে ৩ জন বিজয়ী বাছাই করতে কমপক্ষে ৩টি কুইজ উত্তরপত্র প্রয়োজন (বর্তমানে জমা আছে {toBnDigits(submissions.length)}টি)।
                </span>
              </div>
            )}

            {drawsRemainingToday <= 0 && eligiblePool.length >= LOTTERY_PICK_COUNT && (
              <div className="p-3.5 rounded-2xl bg-rose-500/20 border border-rose-300/40 text-rose-100 text-xs flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0" />
                <span>
                  আজকের ({todayDateStr}) সর্বোচ্চ <strong>৫ বার</strong> লটারি পরিচালনা সম্পন্ন হয়েছে। আগামীকাল পুনরায় লটারি সুইচ সক্রিয় হবে।
                </span>
              </div>
            )}

            {/* LIVE ANIMATION OR LATEST 3 WINNERS SHOWCASE */}
            {isDrawingLive ? (
              <div className="space-y-3 relative z-10">
                <div className="flex items-center justify-between text-xs text-amber-200 font-bold">
                  <span>যোগ্য {toBnDigits(eligiblePool.length)} জনের মধ্য থেকে লাইভ অটো বাছাই চলছে...</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-500 text-white">
                    ফলাফল প্রকাশ: {toBnDigits(drawCountdown)} সেকেন্ড
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[0, 1, 2].map((slotIdx) => {
                    const rolling = rollingSlots[slotIdx] || eligiblePool[slotIdx % eligiblePool.length];
                    return (
                      <div
                        key={slotIdx}
                        className="p-5 rounded-2xl bg-white/10 border-2 border-amber-300/70 backdrop-blur-sm text-center space-y-2 animate-pulse"
                      >
                        <span className="inline-block px-3 py-0.5 rounded-full bg-amber-400 text-stone-950 text-[11px] font-extrabold">
                          বিজয়ী স্লট #{toBnDigits(slotIdx + 1)}
                        </span>
                        <h4 className="font-serif font-bold text-lg text-white truncate">
                          {rolling?.fullName || '...'}
                        </h4>
                        <p className="text-xs text-amber-200">
                          {rolling?.profession || ''} • স্কোর {toBnDigits(rolling?.score || 0)}/{toBnDigits(rolling?.totalQuestions || 20)}
                        </p>
                        <p className="text-xs text-emerald-200 font-semibold">
                          সময়: {formatTimeBn(rolling?.timeTakenSeconds || 0)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : quizLotteryState?.latestDraw && quizLotteryState.latestDraw.winners.length > 0 ? (
              <div className="space-y-4 relative z-10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-emerald-100 flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-800/80 border border-emerald-600 font-bold text-amber-300">
                      সর্বশেষ লাইভ ড্র #{toBnDigits(quizLotteryState.latestDraw.drawNumberToday)}
                    </span>
                    <span>
                      {new Date(quizLotteryState.latestDraw.drawnAt).toLocaleString('bn-BD')} ·{' '}
                      {quizLotteryState.latestDraw.poolScopeLabel}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyWinnersSummary}
                    className="px-3.5 py-1.5 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copiedWinners ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-300" />
                        <span>কপি হয়েছে!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-amber-300" />
                        <span>বিজয়ী তালিকা কপি করুন</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {quizLotteryState.latestDraw.winners.map((winner, wIdx) => {
                    const matchedSub = submissions.find((s) => s.id === winner.submissionId);
                    return (
                      <div
                        key={winner.submissionId + wIdx}
                        className="p-4 sm:p-5 rounded-2xl bg-white text-stone-900 border-2 border-amber-300 shadow-lg flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-500 to-amber-400 text-stone-950 text-[11px] font-extrabold flex items-center gap-1">
                              <Trophy className="w-3 h-3" />
                              <span>বিজয়ী #{toBnDigits(wIdx + 1)}</span>
                            </span>
                            <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                              মেধাক্রম #{toBnDigits(winner.rank)}
                            </span>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-emerald-900 text-amber-300 font-bold text-lg flex items-center justify-center overflow-hidden shrink-0 border border-stone-200">
                              {matchedSub?.photoUrl ? (
                                <img
                                  src={matchedSub.photoUrl}
                                  alt={winner.fullName}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span>{winner.fullName.charAt(0)}</span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <h4 className="font-serif font-bold text-base text-stone-900 truncate">
                                {winner.fullName}
                              </h4>
                              <p className="text-xs text-stone-600 truncate">{winner.profession}</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="bg-emerald-50 rounded-xl p-2 text-center border border-emerald-200/70">
                              <p className="text-[10px] text-stone-500">প্রাপ্ত নম্বর</p>
                              <p className="font-extrabold text-emerald-900">
                                {toBnDigits(winner.score)} / {toBnDigits(winner.totalQuestions)}
                              </p>
                            </div>
                            <div className="bg-amber-50 rounded-xl p-2 text-center border border-amber-200/70">
                              <p className="text-[10px] text-stone-500">ব্যয়িত সময়</p>
                              <p className="font-extrabold text-amber-900">
                                {formatTimeBn(winner.timeTakenSeconds)}
                              </p>
                            </div>
                          </div>

                          {matchedSub && (
                            <div className="text-xs space-y-1 pt-1 border-t border-stone-100 text-stone-700">
                              <p className="flex items-center gap-1.5 font-semibold">
                                <Phone className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                <span>{matchedSub.mobile}</span>
                              </p>
                              {matchedSub.email && (
                                <p className="flex items-center gap-1.5 text-[11px] text-stone-500 truncate">
                                  <Mail className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                                  <span className="truncate">{matchedSub.email}</span>
                                </p>
                              )}
                            </div>
                          )}
                        </div>

                        {matchedSub && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopyParticipantResultLink(matchedSub)}
                              className="py-2 px-3 bg-stone-100 hover:bg-emerald-50 text-stone-800 border border-stone-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer shrink-0"
                              title="রেজাল্ট কার্ড লিংক কপি করুন"
                            >
                              {copiedLinkId === matchedSub.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-700" />
                              ) : (
                                <Link2 className="w-3.5 h-3.5 text-emerald-700" />
                              )}
                              <span>{copiedLinkId === matchedSub.id ? 'কপি' : 'লিংক'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedSubmission(matchedSub);
                                setModalViewMode('card');
                              }}
                              className="flex-1 py-2 px-3 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <FileImage className="w-3.5 h-3.5 text-amber-300" />
                              <span>৪:৫ কার্ড দেখুন</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-2xl bg-white/5 border border-white/15 text-center space-y-1.5 text-emerald-100 relative z-10">
                <Sparkles className="w-7 h-7 text-amber-300 mx-auto" />
                <p className="font-bold text-sm text-white">এখনো কোনো লাইভ অটো লটারি চালানো হয়নি</p>
                <p className="text-xs text-emerald-100/80">
                  উপরের <strong>"লটারি সুইচ"</strong> বাটনে চাপ দিলে সবচেয়ে কম সময়ে ও সর্বোচ্চ স্কোরারদের মধ্য থেকে স্বয়ংক্রিয়ভাবে ৩ জন বিজয়ী নির্বাচিত হবে।
                </p>
              </div>
            )}

            {/* Draw History Log */}
            {quizLotteryState?.history && quizLotteryState.history.length > 0 && (
              <div className="pt-4 border-t border-white/15 space-y-2.5 relative z-10">
                <p className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5" />
                  <span>সাম্প্রতিক লটারি ইতিহাস (সর্বশেষ {toBnDigits(Math.min(5, quizLotteryState.history.length))}টি ড্র)</span>
                </p>
                <div className="space-y-1.5">
                  {quizLotteryState.history.slice(0, 5).map((item) => (
                    <div
                      key={item.id}
                      className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/10 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-amber-300">
                          ড্র #{toBnDigits(item.drawNumberToday)}
                        </span>
                        <span className="text-emerald-100/80">
                          ({new Date(item.drawnAt).toLocaleString('bn-BD')})
                        </span>
                      </div>
                      <div className="text-white font-semibold truncate">
                        বিজয়ী: {item.winners.map((w) => w.fullName).join(' • ')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* FASTEST & HIGHEST-SCORING RANKED LEADERBOARD TABLE */}
          <div className="bg-white rounded-3xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-serif font-bold text-base sm:text-lg text-stone-900 flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-500" />
                  <span>সবচেয়ে কম সময়ে ও সর্বোচ্চ উত্তরদাতাদের তালিকা (মেধাক্রম)</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  সর্বোচ্চ সঠিক উত্তর এবং সবচেয়ে কম সময় ব্যয়ের ভিত্তিতে র‍্যাংকিং · একই ডিভাইস/IP শনাক্ত হলে চাইলে লটারি থেকে বাদ দিতে পারবেন
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
                <button
                  type="button"
                  onClick={handleExportAllToExcel}
                  disabled={submissions.length === 0 || isExportingExcel}
                  className="px-3.5 py-1.5 bg-gradient-to-r from-emerald-800 to-teal-700 hover:from-emerald-900 hover:to-teal-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-amber-300" />
                  <span>{isExportingExcel ? 'এক্সপোর্ট হচ্ছে...' : 'Excel এক্সপোর্ট'}</span>
                </button>
                {excludedCount > 0 && (
                  <span className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
                    বাদ দেওয়া: {toBnDigits(excludedCount)} জন
                  </span>
                )}
                <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold">
                  লটারির যোগ্য: {toBnDigits(eligiblePool.length)} জন (সর্বোচ্চ নম্বর: {toBnDigits(maxAchievedScore)})
                </span>
              </div>
            </div>

            {rankedSubmissions.length === 0 ? (
              <div className="p-12 text-center space-y-2 text-stone-500">
                <Trophy className="w-10 h-10 text-stone-300 mx-auto" />
                <p className="font-bold text-stone-800 text-base">
                  এখনো কোনো কুইজ অংশগ্রহণকারী জমা দেয়নি
                </p>
                <p className="text-xs text-stone-500 max-w-md mx-auto">
                  প্রতিযোগীরা কুইজ জমা দেওয়ার সাথে সাথে সর্বোচ্চ ও দ্রুততম উত্তরদাতাদের তালিকা এখানে সাজানো হয়ে যাবে।
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#F8F6F0] text-stone-700 font-semibold border-b border-stone-200">
                    <tr>
                      <th className="py-3 px-4">র‍্যাংক</th>
                      <th className="py-3 px-4">অংশগ্রহণকারী</th>
                      <th className="py-3 px-4 text-center">সঠিক উত্তর ও সময়</th>
                      <th className="py-3 px-4">যোগাযোগ ও ডিভাইস/IP</th>
                      <th className="py-3 px-4 text-center">লটারি অবস্থা</th>
                      <th className="py-3 px-4 text-right">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {rankedSubmissions.map((sub, idx) => {
                      const rank = idx + 1;
                      const isExcluded = Boolean(sub.lotteryExcluded);
                      const isEligible = !isExcluded && eligibleIds.has(sub.id);
                      const sig = duplicateSignals[sub.id];
                      return (
                        <tr
                          key={sub.id}
                          className={`transition-colors ${
                            isExcluded
                              ? 'bg-rose-50/45 hover:bg-rose-50/75 opacity-80'
                              : isEligible
                              ? 'bg-emerald-50/30 hover:bg-emerald-50/70'
                              : 'hover:bg-stone-50/80'
                          }`}
                        >
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center justify-center w-8 h-8 rounded-xl font-extrabold text-xs ${
                                isExcluded
                                  ? 'bg-rose-100 text-rose-700 border border-rose-200'
                                  : rank === 1
                                  ? 'bg-amber-400 text-stone-950 shadow-xs'
                                  : rank === 2
                                  ? 'bg-stone-300 text-stone-900'
                                  : rank === 3
                                  ? 'bg-amber-700 text-white'
                                  : 'bg-stone-100 text-stone-700 border border-stone-200'
                              }`}
                            >
                              #{toBnDigits(rank)}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-emerald-900 text-amber-300 font-bold flex items-center justify-center overflow-hidden shrink-0 border border-stone-200">
                                {sub.photoUrl ? (
                                  <img
                                    src={sub.photoUrl}
                                    alt={sub.fullName}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <span>{sub.fullName.charAt(0)}</span>
                                )}
                              </div>
                              <div>
                                <p className="font-bold text-stone-900 text-sm">{sub.fullName}</p>
                                <p className="text-[11px] text-stone-500">{sub.profession}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center space-y-1">
                            <div>
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-extrabold">
                                {toBnDigits(sub.score)} / {toBnDigits(sub.totalQuestions)}
                              </span>
                            </div>
                            <div>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-bold text-[11px]">
                                <Clock className="w-3 h-3 text-amber-600" />
                                {formatTimeBn(sub.timeTakenSeconds)}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 space-y-1">
                            <p className="font-semibold text-stone-800">{sub.mobile}</p>
                            {sub.email && <p className="text-[11px] text-stone-500">{sub.email}</p>}
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              {sig?.isFlagged && (
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                    sig.hasSameDeviceId || sig.hasSameFingerprint
                                      ? 'bg-rose-100 text-rose-800 border-rose-200'
                                      : 'bg-amber-100 text-amber-900 border-amber-200'
                                  }`}
                                  title={
                                    sig.matchedNames.length > 0
                                      ? `মিলেছে: ${sig.matchedNames.join(', ')}`
                                      : undefined
                                  }
                                >
                                  <ShieldAlert className="w-3 h-3" />
                                  <span>{sig.badgeLabel}</span>
                                </span>
                              )}
                              {sub.networkIp && (
                                <span className="text-[10px] font-mono text-stone-500">
                                  IP: {sub.networkIp}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center">
                            {isExcluded ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 border border-rose-200 text-[11px] font-bold">
                                <Ban className="w-3 h-3" />
                                বাদ দেওয়া হয়েছে
                              </span>
                            ) : isEligible ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-800 text-amber-300 text-[11px] font-bold">
                                <CheckCircle2 className="w-3 h-3" />
                                লটারি যোগ্য
                              </span>
                            ) : (
                              <span className="text-[11px] text-stone-400">—</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              {onToggleLotteryExclusion && (
                                <button
                                  type="button"
                                  onClick={() => onToggleLotteryExclusion(sub.id, !isExcluded)}
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer border ${
                                    isExcluded
                                      ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                                      : 'bg-amber-50 hover:bg-rose-50 text-amber-900 hover:text-rose-800 border-amber-200 hover:border-rose-200'
                                  }`}
                                >
                                  {isExcluded ? (
                                    <>
                                      <Undo2 className="w-3.5 h-3.5" />
                                      <span>পুনরায় যোগ করুন</span>
                                    </>
                                  ) : (
                                    <>
                                      <Ban className="w-3.5 h-3.5" />
                                      <span>লটারি থেকে বাদ</span>
                                    </>
                                  )}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleCopyParticipantResultLink(sub)}
                                className="px-2.5 py-1.5 bg-stone-100 hover:bg-emerald-50 text-stone-800 hover:text-emerald-900 border border-stone-200 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                                title="রেজাল্ট কার্ড লিংক কপি করুন"
                              >
                                {copiedLinkId === sub.id ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                                    <span className="text-emerald-800">কপি হয়েছে</span>
                                  </>
                                ) : (
                                  <>
                                    <Link2 className="w-3.5 h-3.5 text-emerald-700" />
                                    <span>লিংক</span>
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedSubmission(sub);
                                  setModalViewMode('card');
                                }}
                                className="px-3 py-1.5 bg-emerald-900 hover:bg-emerald-950 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <FileImage className="w-3.5 h-3.5 text-amber-300" />
                                <span>৪:৫ কার্ড</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: EDIT QUIZ SETTINGS & QUESTIONS */}
      {subTab === 'editor' && (
        <div className="space-y-6">
          {/* Quiz Title, Subtitle & Timer Config */}
          <form
            onSubmit={handleSaveConfigSubmit}
            className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200 shadow-xs space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
              <div>
                <h3 className="font-serif font-bold text-base sm:text-lg text-stone-900">
                  কুইজ শিরোনাম, নির্দেশনা ও সময়সীমা এডিট করুন
                </h3>
                <p className="text-xs text-stone-500">
                  কুইজ পেজের উপরের শিরোনাম, সাবটাইটেল এবং সময়সীমা (মিনিটে) এখান থেকে পরিবর্তন করতে পারবেন
                </p>
              </div>
              {configSavedMsg && (
                <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  {configSavedMsg}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
              <div className="md:col-span-3 space-y-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">কুইজ ব্যানার শিরোনাম</label>
                  <input
                    type="text"
                    required
                    value={configTitle}
                    onChange={(e) => setConfigTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs focus:outline-none focus:border-emerald-700"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">নির্দেশনা / সাবটাইটেল</label>
                  <textarea
                    rows={2}
                    required
                    value={configSubtitle}
                    onChange={(e) => setConfigSubtitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs focus:outline-none focus:border-emerald-700"
                  />
                </div>
              </div>

              <div className="space-y-3 flex flex-col justify-between">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">সর্বোচ্চ সময় (মিনিট)</label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    required
                    value={configDuration}
                    onChange={(e) => setConfigDuration(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs focus:outline-none focus:border-emerald-700"
                  />
                  <p className="text-[11px] text-stone-500 mt-1">ডিফল্ট: ১০ মিনিট</p>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Save className="w-4 h-4 text-amber-300" />
                  <span>সেটিংস সেভ করুন</span>
                </button>
              </div>
            </div>
          </form>

          {/* Questions List Header */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
              <div>
                <h3 className="font-serif font-bold text-base sm:text-lg text-stone-900">
                  কুইজের প্রশ্ন ও উত্তরমালা তালিকা ({toBnDigits(questions.length)}টি প্রশ্ন)
                </h3>
                <p className="text-xs text-stone-500">
                  যেকোনো প্রশ্ন, অপশন বা সঠিক উত্তর এডিট করতে পারবেন অথবা নতুন প্রশ্ন যুক্ত করতে পারবেন
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(true)}
                  className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>ডিফল্ট ২০টি প্রশ্নে রিসেট</span>
                </button>

                <button
                  type="button"
                  onClick={openNewQuestion}
                  className="px-4 py-2 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>নতুন প্রশ্ন যোগ করুন</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="p-4 rounded-2xl border border-stone-200 bg-[#FAF8F5] space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold text-sm text-stone-900 leading-snug">
                        <span className="inline-block px-2 py-0.5 bg-emerald-900 text-white rounded-md text-xs mr-1.5">
                          {toBnDigits(idx + 1)}
                        </span>
                        {q.question}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 text-xs">
                      {q.options.map((opt, optIdx) => {
                        const isRight = q.correctIndex === optIdx;
                        return (
                          <div
                            key={optIdx}
                            className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 ${
                              isRight
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold'
                                : 'bg-white border-stone-200 text-stone-700'
                            }`}
                          >
                            <span className="font-bold">{QUIZ_OPTION_LABELS[optIdx]})</span>
                            <span className="truncate">{opt}</span>
                            {isRight && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 ml-auto" />}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-200/70">
                    <button
                      type="button"
                      onClick={() => openEditQuestion(q)}
                      className="px-3 py-1.5 bg-white hover:bg-emerald-900 hover:text-white text-stone-800 border border-stone-300 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>এডিট করুন</span>
                    </button>
                    {questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setDeleteQuestionId(q.id)}
                        className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="প্রশ্নটি মুছে ফেলুন"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. PROFILE & 4:5 JPG ANSWER SHEET MODAL */}
      {selectedSubmission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-[#FAF8F5] w-full max-w-5xl rounded-3xl shadow-2xl border border-stone-300 overflow-hidden flex flex-col max-h-[94vh]">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-white border-b border-stone-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-emerald-900 text-amber-300 font-bold flex items-center justify-center overflow-hidden border border-stone-200">
                  {selectedSubmission.photoUrl ? (
                    <img
                      src={selectedSubmission.photoUrl}
                      alt={selectedSubmission.fullName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{selectedSubmission.fullName.charAt(0)}</span>
                  )}
                </div>
                <div>
                  <h3 className="font-serif font-bold text-base sm:text-lg text-stone-900">
                    {selectedSubmission.fullName} — প্রোফাইল ও উত্তরপত্র
                  </h3>
                  <p className="text-xs text-stone-500">
                    {selectedSubmission.profession} • স্কোর: {toBnDigits(selectedSubmission.score)}/
                    {toBnDigits(selectedSubmission.totalQuestions)} • সময়:{' '}
                    {formatTimeBn(selectedSubmission.timeTakenSeconds)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModalViewMode('card')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    modalViewMode === 'card'
                      ? 'bg-emerald-900 text-white'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  ৪:৫ কার্ড (JPG)
                </button>
                <button
                  type="button"
                  onClick={() => setModalViewMode('details')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    modalViewMode === 'details'
                      ? 'bg-emerald-900 text-white'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  বিস্তারিত উত্তরপত্র
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedSubmission(null)}
                  className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-full transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
              {/* Participant Info + Hide Mobile Control Bar */}
              <div className="bg-white p-4 rounded-2xl border border-stone-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs">
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <span className="flex items-center gap-1.5 text-stone-800 font-semibold">
                    <User className="w-4 h-4 text-emerald-700" />
                    {selectedSubmission.fullName}
                  </span>
                  <span className="flex items-center gap-1.5 text-stone-700">
                    <Briefcase className="w-4 h-4 text-amber-700" />
                    {selectedSubmission.profession}
                  </span>
                  <span className="flex items-center gap-1.5 text-stone-800 font-semibold">
                    <Phone className="w-4 h-4 text-emerald-700" />
                    {hideMobileOnCard ? '••••••••••• (গোপন)' : selectedSubmission.mobile}
                  </span>
                  {selectedSubmission.email && (
                    <span className="flex items-center gap-1.5 text-stone-700">
                      <Mail className="w-4 h-4 text-stone-500" />
                      {selectedSubmission.email}
                    </span>
                  )}
                  <span className="flex items-center gap-1.5 text-stone-600">
                    <Clock className="w-4 h-4 text-stone-400" />
                    {formatTimeBn(selectedSubmission.timeTakenSeconds)}
                  </span>
                  {selectedSubmission.deviceSummary && (
                    <span className="flex items-center gap-1.5 text-stone-600">
                      <Smartphone className="w-4 h-4 text-stone-400" />
                      {selectedSubmission.deviceSummary}
                    </span>
                  )}
                  {selectedSubmission.networkIp && (
                    <span className="flex items-center gap-1.5 text-stone-600 font-mono text-[11px]">
                      <Wifi className="w-4 h-4 text-stone-400" />
                      {selectedSubmission.networkIp}
                    </span>
                  )}
                  {duplicateSignals[selectedSubmission.id]?.isFlagged && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 font-bold text-[11px]">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>
                        {duplicateSignals[selectedSubmission.id].badgeLabel}
                        {duplicateSignals[selectedSubmission.id].matchedNames.length > 0
                          ? ` (${duplicateSignals[selectedSubmission.id].matchedNames.slice(0, 2).join(', ')})`
                          : ''}
                      </span>
                    </span>
                  )}
                  {onToggleLotteryExclusion && (() => {
                    const liveItem = submissions.find((s) => s.id === selectedSubmission.id) || selectedSubmission;
                    const excludedNow = Boolean(liveItem.lotteryExcluded);
                    return (
                      <button
                        type="button"
                        onClick={() => onToggleLotteryExclusion(selectedSubmission.id, !excludedNow)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border cursor-pointer ${
                          excludedNow
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-rose-50 text-rose-800 border-rose-200'
                        }`}
                      >
                        {excludedNow ? (
                          <>
                            <Undo2 className="w-3.5 h-3.5" />
                            <span>পুনরায় লটারিতে যোগ</span>
                          </>
                        ) : (
                          <>
                            <Ban className="w-3.5 h-3.5" />
                            <span>লটারি থেকে বাদ দিন</span>
                          </>
                        )}
                      </button>
                    );
                  })()}
                </div>

                {/* Hide Mobile Toggle + Download JPG CTA */}
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200/80 border border-stone-200 cursor-pointer text-xs font-semibold text-stone-800 select-none">
                    <input
                      type="checkbox"
                      checked={hideMobileOnCard}
                      onChange={(e) => setHideMobileOnCard(e.target.checked)}
                      className="w-4 h-4 accent-emerald-800 rounded cursor-pointer"
                    />
                    {hideMobileOnCard ? (
                      <EyeOff className="w-4 h-4 text-rose-600" />
                    ) : (
                      <Eye className="w-4 h-4 text-emerald-700" />
                    )}
                    <span>মোবাইল নম্বর Hide করুন</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => handleCopyParticipantResultLink(selectedSubmission)}
                    className="px-3.5 py-2.5 bg-stone-100 hover:bg-emerald-50 text-stone-800 hover:text-emerald-900 border border-stone-200 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="রেজাল্ট কার্ডের শেয়ারযোগ্য লিংক কপি করুন"
                  >
                    {copiedLinkId === selectedSubmission.id ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-700" />
                        <span className="text-emerald-800">লিংক কপি হয়েছে!</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="w-4 h-4 text-emerald-700" />
                        <span>রেজাল্ট কার্ড লিংক কপি</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadJpg}
                    disabled={cardGenerating}
                    className="px-4 py-2.5 bg-gradient-to-r from-emerald-800 to-teal-700 hover:from-emerald-900 hover:to-teal-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-4 h-4 text-amber-300" />
                    <span>উত্তরপত্র কার্ড ডাউনলোড করুন (JPG 4:5)</span>
                  </button>
                </div>
              </div>

              {modalViewMode === 'card' ? (
                /* Live 4:5 Aspect Ratio JPG Preview */
                <div className="flex flex-col items-center space-y-3">
                  <div className="text-xs text-stone-600 font-medium">
                    ৪:৫ সাইজের উত্তরপত্র কার্ড প্রিভিউ (১৪০০ × ১৭৫০ পিক্সেল · JPG)
                  </div>
                  <div className="w-full max-w-xl aspect-[4/5] bg-white rounded-2xl border border-stone-300 shadow-lg overflow-hidden flex items-center justify-center">
                    {cardGenerating || !cardPreviewUrl ? (
                      <div className="text-center space-y-2 p-8 text-stone-500 text-xs">
                        <div className="w-8 h-8 border-3 border-emerald-700 border-t-transparent rounded-full animate-spin mx-auto" />
                        <p>৪:৫ উত্তরপত্র কার্ড তৈরি হচ্ছে...</p>
                      </div>
                    ) : (
                      <img
                        src={cardPreviewUrl}
                        alt={`${selectedSubmission.fullName} Answer Sheet Card`}
                        className="w-full h-full object-contain"
                      />
                    )}
                  </div>
                </div>
              ) : (
                /* Interactive Q&A Detail List */
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {modalQuestions.map((q, idx) => {
                    const userIdx = selectedSubmission.answers[q.id];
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
                          <p className="text-emerald-800 font-semibold">
                            ✓ উত্তর: {QUIZ_OPTION_LABELS[q.correctIndex]}) {q.options[q.correctIndex]} (সঠিক)
                          </p>
                        ) : (
                          <div className="space-y-1">
                            <p className="text-rose-700 font-semibold">
                              ✗ প্রদত্ত উত্তর:{' '}
                              {isAnswered
                                ? `${QUIZ_OPTION_LABELS[userIdx]}) ${q.options[userIdx]}`
                                : 'উত্তর দেওয়া হয়নি'}
                            </p>
                            <p className="text-emerald-800 font-bold">
                              ✓ সঠিক উত্তর হতো: {QUIZ_OPTION_LABELS[q.correctIndex]}){' '}
                              {q.options[q.correctIndex]}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT QUESTION MODAL */}
      {editingQuestion && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-[#FAF8F5] w-full max-w-xl rounded-3xl shadow-2xl border border-stone-300 overflow-hidden p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h3 className="font-serif font-bold text-base sm:text-lg text-stone-900">
                {isNewQuestion ? 'নতুন প্রশ্ন যোগ করুন' : `প্রশ্ন #${toBnDigits(editingQuestion.id)} এডিট করুন`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingQuestion(null)}
                className="p-1.5 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveQuestionModal} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-stone-800 mb-1">প্রশ্নের বিবরণ *</label>
                <textarea
                  rows={2}
                  required
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  placeholder="প্রশ্নটি এখানে লিখুন..."
                  className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-xs focus:outline-none focus:border-emerald-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-800 mb-1">অপশন ক *</label>
                  <input
                    type="text"
                    required
                    value={qOpt0}
                    onChange={(e) => setQOpt0(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs focus:outline-none focus:border-emerald-700"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-800 mb-1">অপশন খ *</label>
                  <input
                    type="text"
                    required
                    value={qOpt1}
                    onChange={(e) => setQOpt1(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs focus:outline-none focus:border-emerald-700"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-800 mb-1">অপশন গ *</label>
                  <input
                    type="text"
                    required
                    value={qOpt2}
                    onChange={(e) => setQOpt2(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs focus:outline-none focus:border-emerald-700"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-800 mb-1">অপশন ঘ *</label>
                  <input
                    type="text"
                    required
                    value={qOpt3}
                    onChange={(e) => setQOpt3(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs focus:outline-none focus:border-emerald-700"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-stone-800 mb-1.5">সঠিক উত্তর নির্বাচন করুন *</label>
                <div className="grid grid-cols-4 gap-2">
                  {QUIZ_OPTION_LABELS.map((lbl, idx) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setQCorrect(idx)}
                      className={`py-2 px-3 rounded-xl border font-bold text-xs cursor-pointer transition-colors ${
                        qCorrect === idx
                          ? 'bg-emerald-900 text-white border-emerald-950 shadow-xs'
                          : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-100'
                      }`}
                    >
                      সঠিক: {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setEditingQuestion(null)}
                  className="px-4 py-2 bg-stone-200 hover:bg-stone-300 text-stone-800 rounded-xl font-semibold cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5 text-amber-300" />
                  <span>সংরক্ষণ করুন</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Submission Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl border border-stone-200 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="font-serif font-bold text-lg text-stone-900">
                উত্তরপত্র মুছে ফেলতে চান?
              </h4>
              <p className="text-xs text-stone-600">
                এই অংশগ্রহণকারীর কুইজ প্রোফাইল ও উত্তরপত্র স্থায়ীভাবে মুছে যাবে।
              </p>
            </div>
            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-semibold cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteSubmission(deleteConfirmId);
                  if (selectedSubmission?.id === deleteConfirmId) {
                    setSelectedSubmission(null);
                  }
                  setDeleteConfirmId(null);
                }}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                হ্যাঁ, মুছে ফেলুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Question Confirmation Modal */}
      {deleteQuestionId !== null && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl border border-stone-200 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="font-serif font-bold text-lg text-stone-900">
                প্রশ্নটি মুছে ফেলতে চান?
              </h4>
              <p className="text-xs text-stone-600">
                এই প্রশ্নটি কুইজ থেকে বাদ দেওয়া হবে।
              </p>
            </div>
            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setDeleteQuestionId(null)}
                className="flex-1 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-semibold cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveQuestions(questions.filter((q) => q.id !== deleteQuestionId));
                  setDeleteQuestionId(null);
                }}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                হ্যাঁ, মুছে ফেলুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Default Questions Confirmation Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl border border-stone-200 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="font-serif font-bold text-lg text-stone-900">
                ডিফল্ট ২০টি প্রশ্নে রিসেট করবেন?
              </h4>
              <p className="text-xs text-stone-600">
                আপনার করা প্রশ্ন এডিটগুলো মুছে গিয়ে মূল ২০টি প্রশ্ন ও সেটিংস ফিরে আসবে।
              </p>
            </div>
            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-semibold cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveQuestions(CHANDPUR_QUIZ_QUESTIONS);
                  onSaveQuizConfig(DEFAULT_QUIZ_CONFIG);
                  setShowResetConfirm(false);
                }}
                className="flex-1 py-2.5 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                হ্যাঁ, রিসেট করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
