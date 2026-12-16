import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  Bell,
  BellOff,
  BookMarked,
  BookOpen,
  Calendar,
  Check,
  Clock,
  Flame,
  Medal,
  Minus,
  Plus,
  Send,
  Settings,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { toArabicIndic } from '../hooks/useQuranData';
import type { SettingsSectionId, UserProgress, WirdConfig } from '../types/ayat';

interface WirdPointsViewProps {
  config: WirdConfig;
  progress: UserProgress;
  onUpdateConfig: (patch: Partial<WirdConfig>) => void;
  onStartReading: (mode: 'wird' | 'free') => void;
  onTriggerSequentialWirdAyah: () => void;
  onOpenSettings: (section: SettingsSectionId) => void;
}

const WIRD_GOAL_PRESETS = [
  { pages: 1, title: 'صفحة واحدة', subtitle: '٥ دقائق يومياً' },
  { pages: 2, title: 'صفحتان', subtitle: '١٠ دقائق يومياً' },
  { pages: 4, title: '٤ صفحات', subtitle: 'ربع حزب يومياً' },
  { pages: 10, title: '١٠ صفحات', subtitle: 'نصف جزء يومياً' },
  { pages: 20, title: '٢٠ صفحة', subtitle: 'جزء كامل يومياً' },
];

const QUICK_TIMES = [
  { time: '05:30', label: 'بعد الفجر' },
  { time: '09:30', label: 'الضحى' },
  { time: '16:00', label: 'العصر' },
  { time: '21:30', label: 'قبل النوم' },
];

const ROTATING_MOTIVATIONS = [
  'أحبّ الأعمال إلى الله أدومها وإن قلّ — استمر على وردك يبارك الله في يومك.',
  'القرآن يغنيك عن هموم الغد؛ كل صفحة تقرأها تزرع في صدرك سكينةً ونوراً.',
  'حين تتجاوز هدفك اليومي في الورد، فإنك ترفع درجتك وتُضيء صحيفتك بفضلٍ زائد.',
  'الموضع الذي وقفت عنده ينتظرك الآن بعلامته ليكمل معك رحلة الختمة المباركة.',
];

function getRankTitle(level: number): string {
  if (level >= 15) return 'من أهل القرآن والمواظبين';
  if (level >= 8) return 'صاحب الورد الثابت';
  if (level >= 4) return 'المتدبر المثابر';
  if (level >= 2) return 'رفيق الآيات';
  return 'المبتدئ المبارك';
}

export const WirdPointsView: React.FC<WirdPointsViewProps> = ({
  config,
  progress,
  onUpdateConfig,
  onStartReading,
  onTriggerSequentialWirdAyah,
  onOpenSettings,
}) => {
  const [reminderSavedMsg, setReminderSavedMsg] = useState<string | null>(null);
  const [phraseIdx, setPhraseIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setPhraseIdx((prev) => (prev + 1) % ROTATING_MOTIVATIONS.length);
    }, 4800);
    return () => window.clearInterval(id);
  }, []);

  const wirdDone = progress.todayWirdPages.length;
  const wirdGoal = Math.max(1, config.dailyPagesGoal);
  const wirdRemaining = Math.max(0, wirdGoal - wirdDone);
  const wirdSurplus = Math.max(0, wirdDone - wirdGoal);
  const wirdRawPct = Math.round((wirdDone / wirdGoal) * 100);
  const wirdBarPct = Math.min(100, wirdRawPct);

  const khatmahPct = Math.min(100, Math.round(((progress.lastRead.page || 1) / 604) * 100));
  const khatmahRemainingPages = Math.max(0, 604 - (progress.lastRead.page || 1));

  const currentLevel = Math.floor(progress.points / 150) + 1;
  const xpIntoLevel = progress.points % 150;
  const xpNeeded = 150 - xpIntoLevel;
  const levelPct = Math.round((xpIntoLevel / 150) * 100);

  const handleEnableWirdReminder = async () => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
    const next = !config.wirdReminderEnabled;
    onUpdateConfig({ wirdReminderEnabled: next });
    setReminderSavedMsg(
      next
        ? `تم تفعيل التذكير اليومي بموعد الورد الساعة ${config.wirdReminderTime}`
        : 'تم إيقاف التذكير التلقائي بموعد الورد'
    );
    setTimeout(() => setReminderSavedMsg(null), 3000);
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header Row with Animated Motivational Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <motion.div
            initial={{ scale: 0.9, rotate: -6 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            className="icon-3d-emerald w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
          >
            <Award className="w-6 h-6" />
          </motion.div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold">الورد القرآني ولوحة الإنجاز</h1>
            <div className="h-6 relative overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.p
                  key={phraseIdx}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3 }}
                  className="text-xs sm:text-sm text-[var(--brand)] dark:text-[var(--accent)] font-medium truncate"
                >
                  {ROTATING_MOTIVATIONS[phraseIdx]}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenSettings('wird')}
          className="btn-3d-surface min-h-[42px] px-4 py-2 rounded-2xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          <Settings className="w-4 h-4 text-[var(--brand)] dark:text-[var(--accent)]" />
          <span>إعدادات الورد</span>
        </button>
      </div>

      {/* Top Luminous Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Clean Modern Khatmah / Wird Status Card With Animated Bookmark Flag & Over-Goal Support */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="relative overflow-hidden lg:col-span-6 card-3d-elevated rounded-3xl p-6 sm:p-7 space-y-5"
        >
          {/* Visual Bookmark Index Ribbon (علامة فهرس تفاعلية في أعلى البطاقة) */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="icon-3d-emerald w-11 h-11 rounded-2xl flex items-center justify-center shrink-0">
                <BookMarked className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm sm:text-base font-bold">ختمة ١ · وردك اليومي</div>
                <div className="text-xs text-[var(--muted)]">
                  هدف {toArabicIndic(wirdGoal)} {wirdGoal === 1 ? 'صفحة' : 'صفحات'} يومياً · الساعة {config.wirdReminderTime}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-amber-100/80 dark:bg-amber-950/60 border border-amber-300/60 text-xs font-bold text-amber-800 dark:text-amber-300 tabular-nums">
              <Flame className="w-4 h-4 text-orange-500" />
              <span>{toArabicIndic(progress.streakDays)} يوم</span>
            </div>
          </div>

          {/* Stopped Index Flag Box */}
          <div className="relative rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-tone)] p-4 text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--brand)] dark:text-[var(--accent)]">
              <BookMarked className="w-3.5 h-3.5" />
              <span>علامة الفهرس — موضع توقفك الحالي (يفتح المصحف عليه مباشرة)</span>
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-[var(--brand)] dark:text-[var(--accent)]">
              {progress.lastRead.surahName}
            </div>
            <div className="flex items-center justify-center gap-2 text-xs font-bold">
              <span className="px-3.5 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border-tone)] shadow-xs">
                صفحة {toArabicIndic(progress.lastRead.page)}
              </span>
              <span className="px-3.5 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border-tone)] shadow-xs">
                آية {toArabicIndic(progress.lastRead.ayah)}
              </span>
            </div>
          </div>

          {/* Today's Wird Status + Over-Goal Surplus Celebration */}
          <div
            className={`rounded-2xl border p-4 space-y-3 transition-colors ${
              wirdSurplus > 0
                ? 'bg-gradient-to-br from-amber-50/90 to-emerald-50/90 dark:from-amber-950/35 dark:to-emerald-950/35 border-amber-300 dark:border-amber-700'
                : 'bg-[var(--surface)] border-[var(--border-tone)]'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="icon-3d-gold w-9 h-9 rounded-xl flex items-center justify-center shrink-0">
                  {wirdSurplus > 0 ? <Sparkles className="w-4 h-4" /> : <Calendar className="w-4 h-4" />}
                </div>
                <div>
                  <div className="text-xs font-bold">
                    ورد اليوم ({toArabicIndic(wirdDone)} / {toArabicIndic(wirdGoal)} ص)
                  </div>
                  <div className="text-[11px] text-[var(--muted)]">
                    {wirdSurplus > 0
                      ? `تجاوزت هدفك اليومي بـ +${toArabicIndic(wirdSurplus)} ${wirdSurplus === 1 ? 'صفحة إضافية' : 'صفحات إضافية'}! بارك الله في همّتك`
                      : wirdRemaining === 0
                        ? 'ما شاء الله، أتممت ورد اليوم كاملاً ويمكنك الزيادة إن شئت!'
                        : `المتبقي لك اليوم: ${toArabicIndic(wirdRemaining)} صفحة`}
                  </div>
                </div>
              </div>

              <span
                className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 tabular-nums ${
                  wirdSurplus > 0
                    ? 'bg-amber-400/25 text-amber-900 dark:text-amber-200 border border-amber-400'
                    : wirdRemaining === 0
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                {wirdSurplus > 0
                  ? `+${toArabicIndic(wirdSurplus)} إضافية ✨`
                  : wirdRemaining === 0
                    ? 'مكتمل ✓'
                    : `${toArabicIndic(wirdBarPct)}%`}
              </span>
            </div>

            <div className="h-2.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${wirdBarPct}%` }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className={`h-full ${
                  wirdSurplus > 0
                    ? 'bg-gradient-to-l from-amber-500 via-emerald-500 to-amber-400'
                    : 'bg-gradient-to-l from-[var(--brand)] to-emerald-400'
                }`}
              />
            </div>
          </div>

          {/* Khatmah Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[var(--muted)]">
                التقدم الإجمالي في الختمة ({toArabicIndic(khatmahRemainingPages)} صفحة متبقية)
              </span>
              <span className="text-[var(--brand)] dark:text-[var(--accent)] tabular-nums">
                {toArabicIndic(khatmahPct)}%
              </span>
            </div>
            <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-l from-[var(--brand)] to-[var(--accent)] transition-all duration-300"
                style={{ width: `${khatmahPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => onStartReading('wird')}
              className="btn-3d-brand flex-1 min-h-[46px] px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <BookOpen className="w-4 h-4" />
              <span>افتح المصحف على علامة توقفك (ص {toArabicIndic(progress.lastRead.page)})</span>
            </button>
            <button
              type="button"
              onClick={() => onStartReading('free')}
              className="btn-3d-surface min-h-[46px] px-5 py-2.5 rounded-2xl text-xs font-bold cursor-pointer"
            >
              قراءة بلا ورد (+نقاط)
            </button>
          </div>
        </motion.section>

        {/* Level, XP & Quick Stats Card */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.05 }}
          className="lg:col-span-6 card-3d-elevated rounded-3xl p-6 sm:p-7 space-y-5"
        >
          <div
            className="rounded-2xl text-white p-5 space-y-4 shadow-md"
            style={{
              background:
                'linear-gradient(135deg, var(--hero-from) 0%, var(--hero-via) 65%, var(--hero-to) 100%)',
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="icon-3d-gold w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-bold tabular-nums">
                  {toArabicIndic(currentLevel)}
                </div>
                <div>
                  <div className="text-xs text-emerald-100">المستوى {toArabicIndic(currentLevel)}</div>
                  <div className="text-lg font-bold">{getRankTitle(currentLevel)}</div>
                </div>
              </div>

              <div className="text-left">
                <div className="text-2xl font-bold text-amber-300 tabular-nums">
                  {progress.points.toLocaleString('ar-EG')} XP
                </div>
                <div className="text-[11px] text-emerald-100 tabular-nums">
                  متبقٍ {toArabicIndic(xpNeeded)} للمستوى {toArabicIndic(currentLevel + 1)}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="h-2.5 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-l from-amber-300 to-amber-500 transition-all duration-300"
                  style={{ width: `${levelPct}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-emerald-100 tabular-nums">
                <span>{toArabicIndic(levelPct)}%</span>
                <span>{toArabicIndic(xpIntoLevel)} / ١٥٠</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-tone)] text-center space-y-1">
              <div className="icon-3d-emerald w-8 h-8 rounded-xl mx-auto flex items-center justify-center">
                <BookOpen className="w-4 h-4" />
              </div>
              <div className="text-lg font-bold tabular-nums">{toArabicIndic(progress.totalPagesRead)}</div>
              <div className="text-[11px] text-[var(--muted)]">صفحة مقروءة</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-tone)] text-center space-y-1">
              <div className="icon-3d-gold w-8 h-8 rounded-xl mx-auto flex items-center justify-center">
                <Trophy className="w-4 h-4" />
              </div>
              <div className="text-lg font-bold tabular-nums">{toArabicIndic(progress.hifzTestsPassed)}</div>
              <div className="text-[11px] text-[var(--muted)]">تسميع متقن</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-tone)] text-center space-y-1">
              <div className="icon-3d-sapphire w-8 h-8 rounded-xl mx-auto flex items-center justify-center">
                <Medal className="w-4 h-4" />
              </div>
              <div className="text-lg font-bold tabular-nums">{toArabicIndic(progress.quizzesCompleted)}</div>
              <div className="text-[11px] text-[var(--muted)]">إجابة معرفية</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-tone)] text-center space-y-1">
              <div className="icon-3d-crimson w-8 h-8 rounded-xl mx-auto flex items-center justify-center">
                <Flame className="w-4 h-4" />
              </div>
              <div className="text-lg font-bold tabular-nums">{toArabicIndic(progress.totalWirdCompletedDays)}</div>
              <div className="text-[11px] text-[var(--muted)]">أيام أتممت الورد</div>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[var(--border-tone)]">
            <h3 className="text-xs font-bold text-[var(--muted)]">سجل الإنجاز والنقاط الأخير</h3>
            {progress.pointsLog.length === 0 ? (
              <p className="text-xs text-[var(--muted)]">
                ابدأ بقراءة صفحة في المصحف أو اختبار التسميع الصوتي ليظهر سجل نقاطك هنا.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {progress.pointsLog.slice(0, 12).map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-3 py-2 px-3 rounded-xl bg-[var(--surface-alt)] text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold truncate">{entry.label}</div>
                      <div className="text-[10px] text-[var(--muted)]">{entry.date}</div>
                    </div>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 shrink-0 tabular-nums">
                      +{toArabicIndic(entry.points)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.section>
      </div>

      {/* NEW ADDITIVE FEATURE: Sequential Ayah-by-Ayah Wird Notifications (إشعار الورد آية بعد آية) */}
      <section className="card-3d-elevated rounded-3xl p-6 sm:p-7 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="icon-3d-sapphire w-11 h-11 rounded-2xl flex items-center justify-center shrink-0">
              <Send className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-bold">
                وضع إشعار الورد «آية بعد آية» (مُضاف إلى الورد اليومي)
              </h2>
              <p className="text-xs text-[var(--muted)] leading-relaxed">
                يُرسل لك إشعارات متتابعة بآيات وردك آيةً تلو آية انطلاقاً من موضع وقوفك لتتم وردك أثناء يومك بكل يسر — ويمكنك تفعيله أو إيقافه بضغطة زر.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                onUpdateConfig({
                  wirdAyahNotificationsEnabled: !config.wirdAyahNotificationsEnabled,
                })
              }
              className={`min-h-[42px] px-4 py-2 rounded-2xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer ${
                config.wirdAyahNotificationsEnabled ? 'btn-3d-brand' : 'btn-3d-surface'
              }`}
            >
              {config.wirdAyahNotificationsEnabled ? (
                <>
                  <Bell className="w-4 h-4" />
                  <span>إشعارات الآية المتتابعة: مفعّلة ✓</span>
                </>
              ) : (
                <>
                  <BellOff className="w-4 h-4" />
                  <span>تفعيل إشعار آية بعد آية</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onTriggerSequentialWirdAyah}
              className="btn-3d-accent min-h-[42px] px-4 py-2 rounded-2xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>أرسل الآية التالية الآن</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-tone)] text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-[var(--muted)]">مؤشر الآية الحالية للورد:</span>
            <span className="px-3 py-1 rounded-xl bg-[var(--surface-alt)] border border-[var(--border-tone)] font-bold">
              سورة رقم {toArabicIndic(config.wirdAyahCursor.surah)} · آية {toArabicIndic(config.wirdAyahCursor.ayah)}
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateConfig({
                  wirdAyahCursor: {
                    surah: progress.lastRead.surah,
                    ayah: progress.lastRead.ayah,
                  },
                })
              }
              className="text-[var(--brand)] dark:text-[var(--accent)] font-bold hover:underline cursor-pointer"
            >
              مزامنة مع علامة التوقف الحالية
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[var(--muted)] font-bold">كل:</span>
            {[15, 30, 60, 120].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => onUpdateConfig({ wirdAyahIntervalMinutes: mins })}
                className={`px-2.5 py-1 rounded-xl font-bold cursor-pointer ${
                  config.wirdAyahIntervalMinutes === mins ? 'btn-3d-brand' : 'btn-3d-surface'
                }`}
              >
                {mins >= 60 ? `${toArabicIndic(mins / 60)} س` : `${toArabicIndic(mins)} د`}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive 2-Step Planner */}
      <section className="card-3d-elevated rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-sm font-bold">١. تحديد عدد الصفحات المطلوبة يومياً</label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ dailyPagesGoal: Math.max(1, wirdGoal - 1) })}
                  className="btn-3d-surface w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="min-w-[68px] text-center text-xs font-bold tabular-nums">
                  {toArabicIndic(wirdGoal)} ص
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ dailyPagesGoal: Math.min(60, wirdGoal + 1) })}
                  className="btn-3d-surface w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {WIRD_GOAL_PRESETS.map((preset) => {
                const active = config.dailyPagesGoal === preset.pages;
                return (
                  <button
                    key={preset.pages}
                    type="button"
                    onClick={() => onUpdateConfig({ dailyPagesGoal: preset.pages })}
                    className={`p-3 rounded-2xl text-right flex items-center justify-between gap-2 cursor-pointer ${
                      active ? 'btn-3d-brand' : 'btn-3d-surface'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold">{preset.title}</div>
                      <div className={`text-[10px] ${active ? 'text-white/80' : 'text-[var(--muted)]'}`}>
                        {preset.subtitle}
                      </div>
                    </div>
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-bold">٢. اختيار وقت التذكير بالورد</label>
            <div className="flex flex-wrap gap-2">
              {QUICK_TIMES.map((slot) => {
                const active = config.wirdReminderTime === slot.time;
                return (
                  <button
                    key={slot.time}
                    type="button"
                    onClick={() =>
                      onUpdateConfig({ wirdReminderTime: slot.time, wirdReminderEnabled: true })
                    }
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                      active ? 'btn-3d-crimson' : 'btn-3d-surface'
                    }`}
                  >
                    {slot.label} ({slot.time})
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--surface-alt)] border border-[var(--border-tone)]">
                <Clock className="w-4 h-4 text-[var(--accent)]" />
                <input
                  type="time"
                  value={config.wirdReminderTime}
                  onChange={(e) => onUpdateConfig({ wirdReminderTime: e.target.value })}
                  className="bg-transparent text-sm font-mono font-bold focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={handleEnableWirdReminder}
                className={`min-h-[44px] px-5 py-2.5 rounded-2xl text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer ${
                  config.wirdReminderEnabled ? 'btn-3d-accent' : 'btn-3d-brand'
                }`}
              >
                <Bell className="w-4 h-4" />
                <span>
                  {config.wirdReminderEnabled ? 'التذكير اليومي مفعّل ✓' : 'تفعيل التذكير بالموعد'}
                </span>
              </button>
            </div>

            {reminderSavedMsg && (
              <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                {reminderSavedMsg}
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
