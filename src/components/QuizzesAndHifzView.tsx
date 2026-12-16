import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Layers,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { QUIZ_CATEGORIES, QUIZ_QUESTIONS, QuizCategoryId } from '../data/quizQuestions';
import { getQuranFontClass } from '../data/reciters';
import { normalizeArabic, toArabicIndic } from '../hooks/useQuranData';
import type {
  QuranFontFamily,
  QuranSurah,
  SettingsSectionId,
  UserProgress,
} from '../types/ayat';

interface QuizzesAndHifzViewProps {
  surahs: QuranSurah[] | null;
  progress: UserProgress;
  quranFont: QuranFontFamily;
  onPlayAyah: (surah: number, ayah: number, surahName: string, followAlong?: boolean) => void;
  onAwardQuizPoints: (points: number, label: string, isHifz: boolean) => void;
  onOpenSettings: (section: SettingsSectionId) => void;
}

type ArenaMode = 'hifz' | 'quiz';
type HifzScope = 'surah' | 'juz' | 'page';
type HifzLevel = 'beginner' | 'medium' | 'hafiz';

interface WordDiffItem {
  expected: string;
  matched: boolean;
  spokenMatch?: string;
}

function getToneIconClass(tone: 'emerald' | 'gold' | 'crimson' | 'sapphire'): string {
  if (tone === 'gold') return 'icon-3d-gold';
  if (tone === 'crimson') return 'icon-3d-crimson';
  if (tone === 'sapphire') return 'icon-3d-sapphire';
  return 'icon-3d-emerald';
}

function cleanBasmalahIfLeading(surahNum: number, ayahNum: number, text: string): string {
  if (
    ayahNum === 1 &&
    surahNum !== 1 &&
    surahNum !== 9 &&
    text.startsWith('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ')
  ) {
    return text.replace('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ', '').trim();
  }
  return text;
}

export const QuizzesAndHifzView: React.FC<QuizzesAndHifzViewProps> = ({
  surahs,
  progress,
  quranFont,
  onPlayAyah,
  onAwardQuizPoints,
  onOpenSettings,
}) => {
  const [arenaMode, setArenaMode] = useState<ArenaMode>('hifz');

  // --- VOICE HIFZ STATE ---
  const [hifzScope, setHifzScope] = useState<HifzScope>('surah');
  const [selectedSurahNum, setSelectedSurahNum] = useState<number>(74); // Al-Muddaththir default or Al-Mulk / Al-Kahf
  const [selectedJuz, setSelectedJuz] = useState<number>(30);
  const [selectedPage, setSelectedPage] = useState<number>(575);
  const [hifzLevel, setHifzLevel] = useState<HifzLevel>('medium');
  const [ayahCursor, setAyahCursor] = useState<number>(0);

  const [spokenText, setSpokenText] = useState<string>('');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [speechStatus, setSpeechStatus] = useState<string | null>(null);
  const [revealedHintCount, setRevealedHintCount] = useState<number>(0);
  const [evaluation, setEvaluation] = useState<{
    accuracy: number;
    words: WordDiffItem[];
    passed: boolean;
    xpEarned: number;
  } | null>(null);

  // --- KNOWLEDGE QUIZ STATE ---
  const [selectedCategory, setSelectedCategory] = useState<QuizCategoryId | null>(null);
  const [qIndex, setQIndex] = useState<number>(0);
  const [chosenOption, setChosenOption] = useState<number | null>(null);
  const [quizSessionXp, setQuizSessionXp] = useState<number>(0);
  const [quizCorrectCount, setQuizCorrectCount] = useState<number>(0);
  const [quizFinished, setQuizFinished] = useState<boolean>(false);

  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const fontCls = getQuranFontClass(quranFont);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  // Build Ayah list for selected scope
  const scopeAyahs = useMemo(() => {
    if (!surahs) return [];
    const list: Array<{
      surahNumber: number;
      surahName: string;
      ayahNumber: number;
      page: number;
      juz: number;
      text: string;
    }> = [];

    if (hifzScope === 'surah') {
      const s = surahs.find((x) => x.n === selectedSurahNum) || surahs[0];
      for (const a of s.ayahs) {
        list.push({
          surahNumber: s.n,
          surahName: s.name,
          ayahNumber: a.n,
          page: a.p,
          juz: a.j,
          text: cleanBasmalahIfLeading(s.n, a.n, a.t),
        });
      }
      return list;
    }

    for (const s of surahs) {
      for (const a of s.ayahs) {
        if (
          (hifzScope === 'juz' && a.j === selectedJuz) ||
          (hifzScope === 'page' && a.p === selectedPage)
        ) {
          list.push({
            surahNumber: s.n,
            surahName: s.name,
            ayahNumber: a.n,
            page: a.p,
            juz: a.j,
            text: cleanBasmalahIfLeading(s.n, a.n, a.t),
          });
        }
      }
    }
    return list;
  }, [surahs, hifzScope, selectedSurahNum, selectedJuz, selectedPage]);

  const currentTestAyah = scopeAyahs[ayahCursor] || scopeAyahs[0] || null;

  const expectedWords = useMemo(() => {
    if (!currentTestAyah) return [];
    return currentTestAyah.text
      .split(/\s+/)
      .map((w) => w.trim())
      .filter((w) => w.length > 0 && !/^[\u06DD\u06DE\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]+$/.test(w));
  }, [currentTestAyah]);

  // Visible vs hidden words based on difficulty (Beginner -> hides 1-2; Medium -> hides half; Hafiz -> shows only 2 words!)
  const visibleCount = useMemo(() => {
    const total = expectedWords.length;
    if (total === 0) return 0;
    let base = 2;
    if (hifzLevel === 'beginner') {
      base = Math.max(1, total - (total >= 6 ? 2 : 1));
    } else if (hifzLevel === 'medium') {
      base = Math.max(2, Math.ceil(total / 2));
    } else {
      base = Math.min(2, total);
    }
    return Math.min(total, base + revealedHintCount);
  }, [expectedWords.length, hifzLevel, revealedHintCount]);

  const resetCurrentAyahAttempt = () => {
    setSpokenText('');
    setEvaluation(null);
    setRevealedHintCount(0);
    setSpeechStatus(null);
  };

  const evaluateRecitation = (inputText: string) => {
    const cleaned = inputText.trim();
    if (!cleaned || expectedWords.length === 0) return;

    const spokenNormWords = normalizeArabic(cleaned)
      .split(/\s+/)
      .filter(Boolean);

    let matchedCount = 0;
    const diff: WordDiffItem[] = expectedWords.map((word, idx) => {
      const targetNorm = normalizeArabic(word);
      const exactPosMatch = spokenNormWords[idx] && spokenNormWords[idx] === targetNorm;
      const nearbyMatch = spokenNormWords
        .slice(Math.max(0, idx - 2), idx + 3)
        .find((sw) => sw === targetNorm || (targetNorm.length > 3 && sw.includes(targetNorm.slice(0, 3))));

      const ok = Boolean(exactPosMatch || nearbyMatch);
      if (ok) matchedCount += 1;
      return {
        expected: word,
        matched: ok,
        spokenMatch: spokenNormWords[idx],
      };
    });

    const accuracy = Math.round((matchedCount / expectedWords.length) * 100);
    const passed = accuracy >= 75;
    const xpEarned = passed ? (hifzLevel === 'hafiz' ? 35 : hifzLevel === 'medium' ? 25 : 15) : 5;

    setEvaluation({ accuracy, words: diff, passed, xpEarned });

    if (currentTestAyah) {
      onAwardQuizPoints(
        xpEarned,
        `تسميع ${currentTestAyah.surahName} آية ${toArabicIndic(currentTestAyah.ayahNumber)} (${toArabicIndic(accuracy)}%)`,
        passed
      );
    }
  };

  const toggleVoiceRecording = () => {
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      if (spokenText.trim()) {
        evaluateRecitation(spokenText);
      }
      return;
    }

    const SpeechRec =
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setSpeechStatus(
        'متصفحك الحالي لا يدعم الميكروفون الصوتي المباشر؛ يمكنك كتابة أو لصق التلاوة في الصندوق أدناه للتصحيح الفوري كلمة بكلمة.'
      );
      return;
    }

    try {
      const RecognitionCtor = SpeechRec as new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
        onerror: (ev: { error?: string }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      const rec = new RecognitionCtor();
      rec.lang = 'ar-SA';
      rec.continuous = true;
      rec.interimResults = true;

      let latestTranscript = '';

      rec.onresult = (event) => {
        const parts: string[] = [];
        for (let i = 0; i < event.results.length; i++) {
          parts.push(event.results[i][0].transcript);
        }
        latestTranscript = parts.join(' ').trim();
        setSpokenText(latestTranscript);
      };

      rec.onerror = (ev) => {
        setIsListening(false);
        setSpeechStatus(
          ev.error === 'not-allowed'
            ? 'يرجى السماح بصلاحية الميكروفون من المتصفح، أو استخدام الكتابة للتصحيح الفوري.'
            : 'توقف التسجيل الصوتي — يمكنك مراجعة النص والضغط على تصحيح التلاوة.'
        );
      };

      rec.onend = () => {
        setIsListening(false);
        if (latestTranscript.trim()) {
          evaluateRecitation(latestTranscript);
        }
      };

      recognitionRef.current = rec;
      setSpokenText('');
      setEvaluation(null);
      setSpeechStatus('تحدّث الآن بصوت واضح لتسميع الآية...');
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
      setSpeechStatus('تعذر تشغيل الميكروفون تلقائياً؛ استخدم حقل التصحيح المباشر أدناه.');
    }
  };

  // --- QUIZ FLOW HANDLERS ---
  const activeQuizQuestions = useMemo(() => {
    if (!selectedCategory) return [];
    return QUIZ_QUESTIONS.filter((q) => q.category === selectedCategory);
  }, [selectedCategory]);

  const currentQuestion = activeQuizQuestions[qIndex] || null;

  const handleSelectOption = (idx: number) => {
    if (chosenOption !== null || !currentQuestion) return;
    setChosenOption(idx);
    const isCorrect = idx === currentQuestion.correctIndex;
    if (isCorrect) {
      setQuizCorrectCount((c) => c + 1);
      setQuizSessionXp((x) => x + currentQuestion.xpReward);
      onAwardQuizPoints(currentQuestion.xpReward, `إجابة صحيحة: ${currentQuestion.question.slice(0, 32)}...`, false);
    }
  };

  const handleNextQuestion = () => {
    if (qIndex + 1 < activeQuizQuestions.length) {
      setQIndex((i) => i + 1);
      setChosenOption(null);
    } else {
      setQuizFinished(true);
    }
  };

  const currentLevel = Math.floor(progress.points / 150) + 1;
  const xpIntoLevel = progress.points % 150;
  const levelPct = Math.round((xpIntoLevel / 150) * 100);

  return (
    <div className="space-y-6">
      {/* Top Arena Banner + Settings Trigger */}
      <section className="card-3d-elevated rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="icon-3d-gold w-12 h-12 rounded-2xl flex items-center justify-center shrink-0">
              {arenaMode === 'hifz' ? <Mic className="w-6 h-6" /> : <Trophy className="w-6 h-6" />}
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold">
                التسميع الصوتي وتصحيح الحفظ والاختبارات
              </h1>
              <p className="text-xs sm:text-sm text-[var(--muted)]">
                سمّع الآيات بصوتك مع تصحيح فوري كلمة بكلمة، أو اختبر معلوماتك في القرآن والسنة واكسب نقاط XP.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setArenaMode('hifz')}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer ${
                arenaMode === 'hifz' ? 'btn-3d-accent' : 'btn-3d-surface'
              }`}
            >
              <Mic className="w-4 h-4" />
              <span>التسميع الصوتي والحفظ</span>
            </button>

            <button
              type="button"
              onClick={() => setArenaMode('quiz')}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer ${
                arenaMode === 'quiz' ? 'btn-3d-brand' : 'btn-3d-surface'
              }`}
            >
              <HelpCircle className="w-4 h-4" />
              <span>اختبارات المعرفة (+XP)</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenSettings('audio')}
              title="إعدادات الصوت والقارئ والتسميع"
              className="btn-3d-surface min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Settings className="w-4 h-4 text-[var(--brand)] dark:text-[var(--accent)]" />
              <span>الإعدادات</span>
            </button>
          </div>
        </div>

        {/* XP Level Bar (Inspired by Screenshots 6 & 8) */}
        <div className="rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-tone)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="icon-3d-emerald w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm tabular-nums">
              {toArabicIndic(currentLevel)}
            </div>
            <div>
              <div className="text-xs font-bold">
                المستوى {toArabicIndic(currentLevel)} · رصيدك {progress.points.toLocaleString('ar-EG')} نقطة XP
              </div>
              <div className="text-[11px] text-[var(--muted)]">
                اجتزت {toArabicIndic(progress.hifzTestsPassed)} اختبار حفظ و{toArabicIndic(progress.quizzesCompleted)} سؤالاً معرفياً
              </div>
            </div>
          </div>

          <div className="flex-1 max-w-md space-y-1">
            <div className="flex items-center justify-between text-[11px] text-[var(--muted)] tabular-nums">
              <span>التقدم للمستوى {toArabicIndic(currentLevel + 1)}</span>
              <span>{toArabicIndic(xpIntoLevel)} / ١٥٠ XP</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-l from-amber-500 to-emerald-600 transition-all duration-300"
                style={{ width: `${levelPct}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ==================== TAB 1: VOICE HIFZ TEST & CORRECTION ==================== */}
      {arenaMode === 'hifz' && (
        <div className="space-y-6">
          {/* Scope & Difficulty Bar */}
          <section className="card-3d-elevated rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
              {/* Scope Selector: Surah / Juz / Page with 3D golden icons */}
              <div className="lg:col-span-5 space-y-2.5">
                <div className="text-xs font-bold text-[var(--muted)]">١. اختر نطاق اختبار الحفظ</div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'surah', label: 'السورة', icon: <BookOpen className="w-4 h-4" /> },
                      { id: 'juz', label: 'الجزء', icon: <Layers className="w-4 h-4" /> },
                      { id: 'page', label: 'الصفحة', icon: <Sparkles className="w-4 h-4" /> },
                    ] as Array<{ id: HifzScope; label: string; icon: React.ReactNode }>
                  ).map((item) => {
                    const active = hifzScope === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setHifzScope(item.id);
                          setAyahCursor(0);
                          resetCurrentAyahAttempt();
                        }}
                        className={`p-3 rounded-2xl flex flex-col items-center gap-1.5 cursor-pointer ${
                          active ? 'btn-3d-brand' : 'btn-3d-surface'
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${active ? 'bg-white/20 text-white' : 'icon-3d-gold'}`}>
                          {item.icon}
                        </div>
                        <span className="text-xs font-bold">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Target Picker */}
              <div className="lg:col-span-3 space-y-2">
                <label className="text-xs font-bold text-[var(--muted)] block">
                  {hifzScope === 'surah'
                    ? 'اختر السورة'
                    : hifzScope === 'juz'
                      ? 'رقم الجزء (١ – ٣٠)'
                      : 'رقم الصفحة (١ – ٦٠٤)'}
                </label>

                {hifzScope === 'surah' && (
                  <select
                    value={selectedSurahNum}
                    onChange={(e) => {
                      setSelectedSurahNum(Number(e.target.value));
                      setAyahCursor(0);
                      resetCurrentAyahAttempt();
                    }}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--surface-alt)] border border-[var(--border-tone)] text-xs font-bold"
                  >
                    {(surahs || []).map((s) => (
                      <option key={s.n} value={s.n}>
                        {toArabicIndic(s.n)}. {s.name} ({toArabicIndic(s.ayahs.length)} آية)
                      </option>
                    ))}
                  </select>
                )}

                {hifzScope === 'juz' && (
                  <select
                    value={selectedJuz}
                    onChange={(e) => {
                      setSelectedJuz(Number(e.target.value));
                      setAyahCursor(0);
                      resetCurrentAyahAttempt();
                    }}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--surface-alt)] border border-[var(--border-tone)] text-xs font-bold"
                  >
                    {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => (
                      <option key={j} value={j}>
                        الجزء {toArabicIndic(j)}
                      </option>
                    ))}
                  </select>
                )}

                {hifzScope === 'page' && (
                  <input
                    type="number"
                    min={1}
                    max={604}
                    value={selectedPage}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (v >= 1 && v <= 604) {
                        setSelectedPage(v);
                        setAyahCursor(0);
                        resetCurrentAyahAttempt();
                      }
                    }}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--surface-alt)] border border-[var(--border-tone)] text-xs font-mono font-bold text-center"
                  />
                )}
              </div>

              {/* Difficulty Level (Beginner -> Hafiz like Screenshot 1) */}
              <div className="lg:col-span-4 space-y-2.5">
                <div className="text-xs font-bold text-[var(--muted)]">٢. مستوى الصعوبة</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'beginner', label: 'مبتدئ', desc: 'تُخفى كلمة' },
                      { id: 'medium', label: 'متوسط', desc: 'تُخفى النصف' },
                      { id: 'hafiz', label: 'حافظ متقن', desc: 'كلمتان فقط' },
                    ] as Array<{ id: HifzLevel; label: string; desc: string }>
                  ).map((lvl) => {
                    const active = hifzLevel === lvl.id;
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => {
                          setHifzLevel(lvl.id);
                          resetCurrentAyahAttempt();
                        }}
                        className={`px-2.5 py-2 rounded-xl text-center cursor-pointer ${
                          active ? 'btn-3d-crimson' : 'btn-3d-surface'
                        }`}
                      >
                        <div className="text-xs font-bold">{lvl.label}</div>
                        <div className={`text-[10px] ${active ? 'text-white/80' : 'text-[var(--muted)]'}`}>
                          {lvl.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Interactive White Mushaf Test Card */}
          {currentTestAyah && (
            <section className="rounded-3xl bg-white text-[#0f172a] border-2 border-amber-400/50 shadow-xl p-5 sm:p-8 space-y-6">
              {/* Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <div className="text-xs font-bold text-amber-700">
                    اختبار {currentTestAyah.surahName} · الجزء {toArabicIndic(currentTestAyah.juz)} · صفحة{' '}
                    {toArabicIndic(currentTestAyah.page)}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    الآية {toArabicIndic(ayahCursor + 1)} من {toArabicIndic(scopeAyahs.length)} (رقم{' '}
                    {toArabicIndic(currentTestAyah.ayahNumber)})
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onPlayAyah(
                        currentTestAyah.surahNumber,
                        currentTestAyah.ayahNumber,
                        currentTestAyah.surahName,
                        false
                      )
                    }
                    className="btn-3d-brand px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>سماع الآية</span>
                  </button>

                  <button
                    type="button"
                    disabled={visibleCount >= expectedWords.length}
                    onClick={() => setRevealedHintCount((c) => c + 1)}
                    className="btn-3d-surface px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-45 text-slate-800 bg-white"
                  >
                    كشف كلمة (+١)
                  </button>

                  <button
                    type="button"
                    disabled={ayahCursor <= 0}
                    onClick={() => {
                      setAyahCursor((i) => Math.max(0, i - 1));
                      resetCurrentAyahAttempt();
                    }}
                    className="btn-3d-surface w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer disabled:opacity-40 text-slate-800 bg-white"
                    aria-label="الآية السابقة"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    disabled={ayahCursor >= scopeAyahs.length - 1}
                    onClick={() => {
                      setAyahCursor((i) => Math.min(scopeAyahs.length - 1, i + 1));
                      resetCurrentAyahAttempt();
                    }}
                    className="btn-3d-surface w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer disabled:opacity-40 text-slate-800 bg-white"
                    aria-label="الآية التالية"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Visual Masked Ayah Display (White Mushaf Style with Dashed Blanks) */}
              <div
                className={`${fontCls} text-2xl sm:text-4xl leading-[2.5] text-center py-6 px-3 sm:px-8 rounded-2xl bg-[#FFFDFB] border border-amber-200/80`}
              >
                {expectedWords.map((word, idx) => {
                  const isVisible = idx < visibleCount || Boolean(evaluation);
                  return (
                    <span key={idx} className="inline-block mx-1.5">
                      {isVisible ? (
                        <span
                          className={
                            evaluation
                              ? evaluation.words[idx]?.matched
                                ? 'text-emerald-700 font-bold'
                                : 'text-rose-700 underline decoration-rose-400'
                              : 'text-[#111827]'
                          }
                        >
                          {word}
                        </span>
                      ) : (
                        <span className="inline-block min-w-[68px] border-b-2 border-dashed border-amber-500 text-amber-500/70 text-lg select-none">
                          •••••
                        </span>
                      )}
                    </span>
                  );
                })}
                <span className="inline-block mx-2 text-amber-700 font-bold text-[0.75em]">
                  ﴿{toArabicIndic(currentTestAyah.ayahNumber)}﴾
                </span>
              </div>

              {/* Big 3D Golden Microphone Trigger + Live Transcript */}
              <div className="flex flex-col items-center gap-4">
                <button
                  type="button"
                  onClick={toggleVoiceRecording}
                  className={`min-h-[68px] px-8 py-4 rounded-3xl font-bold text-sm sm:text-base inline-flex items-center gap-3 cursor-pointer ${
                    isListening ? 'btn-3d-crimson animate-pulse' : 'btn-3d-accent'
                  }`}
                >
                  {isListening ? (
                    <MicOff className="w-6 h-6" />
                  ) : (
                    <Mic className="w-6 h-6" />
                  )}
                  <span>
                    {isListening
                      ? 'اضغط هنا لإنهاء التسميع والتصحيح'
                      : 'اضغط للتسميع بالصوت وتصحيح حفظك'}
                  </span>
                </button>

                {speechStatus && (
                  <p className="text-xs font-semibold text-slate-600 text-center max-w-lg">
                    {speechStatus}
                  </p>
                )}

                {/* Editable Input Box (Displays Spoken Text OR Manual Typing Fallback) */}
                <div className="w-full max-w-2xl space-y-2">
                  <label className="text-xs font-bold text-slate-600 block">
                    ما تم تسجيله من صوتك (ويمكنك الكتابة أو التعديل للتصحيح الفوري):
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <textarea
                      rows={2}
                      value={spokenText}
                      onChange={(e) => setSpokenText(e.target.value)}
                      placeholder="اتلُ الآية بالميكروفون أو اكتبها هنا واضغط «تصحيح التلاوة»..."
                      className="flex-1 px-4 py-3 rounded-2xl bg-slate-50 border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                    />
                    <button
                      type="button"
                      disabled={!spokenText.trim()}
                      onClick={() => evaluateRecitation(spokenText)}
                      className="btn-3d-brand min-h-[48px] px-6 py-3 rounded-2xl text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-45 shrink-0"
                    >
                      تصحيح التلاوة
                    </button>
                  </div>
                </div>
              </div>

              {/* Word-by-Word Auto-Correction Report */}
              {evaluation && (
                <div
                  className={`rounded-2xl p-5 sm:p-6 border-2 space-y-4 ${
                    evaluation.passed
                      ? 'bg-emerald-50/70 border-emerald-300'
                      : 'bg-rose-50/70 border-rose-300'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      {evaluation.passed ? (
                        <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                      ) : (
                        <XCircle className="w-6 h-6 text-rose-600" />
                      )}
                      <div>
                        <div className="text-sm sm:text-base font-bold text-slate-900">
                          {evaluation.passed
                            ? `أحسنت! حفظ متقن بنسبة ${toArabicIndic(evaluation.accuracy)}%`
                            : `نسبة التطابق ${toArabicIndic(evaluation.accuracy)}% — راجع الكلمات الحمراء ثم أعد التسميع`}
                        </div>
                        <div className="text-xs text-slate-600">
                          مكافأة المحاولة: +{toArabicIndic(evaluation.xpEarned)} نقطة XP
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={resetCurrentAyahAttempt}
                        className="btn-3d-surface px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer text-slate-800 bg-white"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>إعادة</span>
                      </button>
                      {ayahCursor < scopeAyahs.length - 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            setAyahCursor((i) => i + 1);
                            resetCurrentAyahAttempt();
                          }}
                          className="btn-3d-brand px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                        >
                          الآية التالية ←
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Word Badges */}
                  <div className="flex flex-wrap gap-2">
                    {evaluation.words.map((w, idx) => (
                      <div
                        key={idx}
                        className={`px-3 py-1.5 rounded-xl border text-sm font-semibold flex items-center gap-1.5 ${
                          w.matched
                            ? 'bg-white border-emerald-300 text-emerald-800'
                            : 'bg-white border-rose-300 text-rose-800'
                        }`}
                      >
                        {w.matched ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        )}
                        <span className={fontCls}>{w.expected}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* ==================== TAB 2: INTERACTIVE KNOWLEDGE QUIZZES ==================== */}
      {arenaMode === 'quiz' && (
        <div className="space-y-6">
          {!selectedCategory ? (
            /* 7 Category Cards with 3D Glossy Icons (Inspired by Screenshot 8) */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {QUIZ_CATEGORIES.map((cat) => {
                const count = QUIZ_QUESTIONS.filter((q) => q.category === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      setQIndex(0);
                      setChosenOption(null);
                      setQuizSessionXp(0);
                      setQuizCorrectCount(0);
                      setQuizFinished(false);
                    }}
                    className="card-3d-elevated rounded-3xl p-5 text-right flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div
                        className={`${getToneIconClass(cat.tone)} w-12 h-12 rounded-2xl flex items-center justify-center shrink-0`}
                      >
                        <Award className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm sm:text-base font-bold truncate">{cat.title}</div>
                        <div className="text-xs text-[var(--muted)] truncate mt-0.5">
                          {cat.subtitle}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-xl bg-[var(--surface-alt)] border border-[var(--border-tone)] text-xs font-bold tabular-nums">
                        {toArabicIndic(count)}
                      </span>
                      <ChevronLeft className="w-4 h-4 text-[var(--muted)]" />
                    </div>
                  </button>
                );
              })}
            </div>
          ) : quizFinished ? (
            /* Quiz Result Summary */
            <section className="card-3d-elevated rounded-3xl p-8 text-center space-y-5 max-w-2xl mx-auto">
              <div className="icon-3d-gold w-16 h-16 rounded-3xl mx-auto flex items-center justify-center">
                <Trophy className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h2 className="text-2xl font-bold">بارك الله في علمك!</h2>
                <p className="text-sm text-[var(--muted)]">
                  أجبت إجابة صحيحة على {toArabicIndic(quizCorrectCount)} من أصل{' '}
                  {toArabicIndic(activeQuizQuestions.length)} أسئلة وحصدت +{toArabicIndic(quizSessionXp)} نقطة XP.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setQIndex(0);
                    setChosenOption(null);
                    setQuizSessionXp(0);
                    setQuizCorrectCount(0);
                    setQuizFinished(false);
                  }}
                  className="btn-3d-brand px-6 py-3 rounded-2xl text-xs font-bold cursor-pointer"
                >
                  إعادة الاختبار
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className="btn-3d-surface px-6 py-3 rounded-2xl text-xs font-bold cursor-pointer"
                >
                  اختيار مجال آخر
                </button>
              </div>
            </section>
          ) : currentQuestion ? (
            /* Active Quiz Card */
            <section className="card-3d-elevated rounded-3xl p-6 sm:p-8 space-y-6 max-w-3xl mx-auto">
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className="btn-3d-surface px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  ← جميع المجالات
                </button>
                <span className="text-xs font-bold text-[var(--muted)] tabular-nums">
                  السؤال {toArabicIndic(qIndex + 1)} / {toArabicIndic(activeQuizQuestions.length)} · +{toArabicIndic(currentQuestion.xpReward)} XP
                </span>
              </div>

              <h2 className="text-lg sm:text-xl font-bold leading-relaxed">
                {currentQuestion.question}
              </h2>

              <div className="space-y-3">
                {currentQuestion.options.map((opt, idx) => {
                  const isChosen = chosenOption === idx;
                  const isRight = idx === currentQuestion.correctIndex;
                  const reveal = chosenOption !== null;

                  let btnClass = 'btn-3d-surface text-right';
                  if (reveal && isRight) {
                    btnClass =
                      'bg-emerald-600 text-white border-2 border-emerald-800 shadow-md text-right';
                  } else if (reveal && isChosen && !isRight) {
                    btnClass =
                      'bg-rose-600 text-white border-2 border-rose-800 shadow-md text-right';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={reveal}
                      onClick={() => handleSelectOption(idx)}
                      className={`w-full min-h-[52px] px-5 py-3.5 rounded-2xl text-sm font-bold flex items-center justify-between gap-3 cursor-pointer ${btnClass}`}
                    >
                      <span>{opt}</span>
                      {reveal && isRight && <CheckCircle2 className="w-5 h-5 shrink-0" />}
                      {reveal && isChosen && !isRight && <XCircle className="w-5 h-5 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {chosenOption !== null && (
                <div className="rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-tone)] p-5 space-y-3">
                  <div className="text-xs font-bold text-[var(--brand)] dark:text-[var(--accent)]">
                    التوضيح والدليل الشرعي
                  </div>
                  <p className="text-sm leading-relaxed">{currentQuestion.explanation}</p>
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="btn-3d-brand min-h-[44px] px-6 py-2 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    {qIndex + 1 < activeQuizQuestions.length ? 'السؤال التالي ←' : 'عرض النتيجة'}
                  </button>
                </div>
              )}
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
};
