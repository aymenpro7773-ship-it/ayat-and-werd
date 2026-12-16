import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  Bell,
  BellOff,
  BellRing,
  BookMarked,
  BookOpen,
  Check,
  Clock,
  Copy,
  Heart,
  Mic,
  Moon,
  Play,
  Settings,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  buildDailyNotificationSchedule,
  isMinuteInQuietHours,
} from '../data/contemplationLibrary';
import { LIFE_SITUATION_GUIDES } from '../data/quranWisdomLibrary';
import { getQuranFontClass } from '../data/reciters';
import { toArabicIndic } from '../hooks/useQuranData';
import type {
  ContemplationItem,
  QuranSurah,
  SettingsSectionId,
  UserProgress,
  WirdConfig,
} from '../types/ayat';

interface TodayFeedViewProps {
  config: WirdConfig;
  progress: UserProgress;
  surahs: QuranSurah[] | null;
  onOpenStory: (item: ContemplationItem) => void;
  onPlayAyahItem: (item: ContemplationItem) => void;
  onPlayAyahDirect: (surah: number, ayah: number, surahName: string) => void;
  onResumeMushaf: () => void;
  onOpenMushafAt: (surah: number, ayah: number) => void;
  onOpenQuizzes: () => void;
  onOpenLifeWisdom: () => void;
  onOpenHadiths: () => void;
  onOpenWird: () => void;
  onTriggerLiveNotification: (item: ContemplationItem) => void;
  onToggleNotifications: () => void;
  onOpenSettings: (section: SettingsSectionId) => void;
}

export const TodayFeedView: React.FC<TodayFeedViewProps> = ({
  config,
  progress,
  surahs,
  onOpenStory,
  onPlayAyahItem,
  onPlayAyahDirect,
  onResumeMushaf,
  onOpenMushafAt,
  onOpenQuizzes,
  onOpenLifeWisdom,
  onOpenHadiths,
  onOpenWird,
  onTriggerLiveNotification,
  onToggleNotifications,
  onOpenSettings,
}) => {
  const [selectedGuideId, setSelectedGuideId] = useState<string>(LIFE_SITUATION_GUIDES[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const inQuietHours = isMinuteInQuietHours(currentMinutes, config.quietStart, config.quietEnd);

  const schedule = useMemo(() => buildDailyNotificationSchedule(config, now), [config]);

  const featuredSlot = useMemo(() => {
    const unread = schedule.find((s) => !progress.reflectedIds.includes(s.item.id));
    return unread || schedule[0];
  }, [schedule, progress.reflectedIds]);

  const activeLifeGuide = useMemo(
    () => LIFE_SITUATION_GUIDES.find((g) => g.id === selectedGuideId) || LIFE_SITUATION_GUIDES[0],
    [selectedGuideId]
  );

  const getAuthenticText = (item: ContemplationItem) => {
    const s = surahs?.find((x) => x.n === item.surahNumber);
    const a = s?.ayahs.find((x) => x.n === item.ayahNumber);
    return a?.t || item.quranText;
  };

  const handleCopyVerse = async (
    e: React.MouseEvent,
    id: string,
    text: string,
    surahName: string,
    ayahNum: number
  ) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(
        `﴿${text}﴾ [${surahName}: آية ${toArabicIndic(ayahNum)}]`
      );
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  const wirdDoneCount = progress.todayWirdPages.length;
  const wirdGoal = Math.max(1, config.dailyPagesGoal);
  const wirdPct = Math.min(100, Math.round((wirdDoneCount / wirdGoal) * 100));
  const quranFontCls = getQuranFontClass(config.appearance.quranFont);

  return (
    <div className="space-y-8">
      {/* Top Page Title & Direct Settings Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="icon-3d-emerald w-11 h-11 rounded-2xl flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">آيات — تدبّر في لحظة</h1>
            <p className="text-xs sm:text-sm text-[var(--muted)]">
              قرآننا يغنينا عن كل نصائح خارجية — يداوي حزنك ويفرح بنعمتك ويرشد خطواتك.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenSettings('notifications')}
          className="btn-3d-surface min-h-[42px] px-4 py-2 rounded-2xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          <Settings className="w-4 h-4 text-[var(--brand)] dark:text-[var(--accent)]" />
          <span>إعدادات الإشعارات والمظهر</span>
        </button>
      </div>

      {/* Hero Featured Verse Card (Theme-Reactive Gradient) */}
      <section
        className="relative rounded-3xl overflow-hidden border border-[var(--border-tone)] text-white shadow-xl"
        style={{
          background:
            'linear-gradient(135deg, var(--hero-from) 0%, var(--hero-via) 55%, var(--hero-to) 100%)',
        }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-9 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-amber-200 font-semibold">
                <span>آية اللحظة</span>
                <span aria-hidden="true">·</span>
                <span>{featuredSlot.item.category}</span>
                <span aria-hidden="true">·</span>
                <span>{featuredSlot.item.surahName}</span>
                <span aria-hidden="true">·</span>
                <span>آية {toArabicIndic(featuredSlot.item.ayahNumber)}</span>
              </div>

              <h2 className={`${quranFontCls} text-2xl sm:text-4xl leading-[2.1] text-white [text-wrap:balance]`}>
                ﴿ {getAuthenticText(featuredSlot.item)} ﴾
              </h2>

              <p className="text-sm sm:text-base text-white/90 leading-relaxed max-w-2xl">
                <strong className="text-amber-300 font-bold">
                  {featuredSlot.item.storyTitle}:{' '}
                </strong>
                {featuredSlot.item.storyHook}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => onOpenStory(featuredSlot.item)}
                className="btn-3d-accent min-h-[44px] px-5 py-2.5 rounded-2xl font-bold text-sm cursor-pointer whitespace-nowrap"
              >
                اقرأ القصة المشابهة والتفسير
              </button>

              <button
                type="button"
                onClick={() => onPlayAyahItem(featuredSlot.item)}
                className="btn-3d-crimson min-h-[44px] px-4 py-2.5 rounded-2xl font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4" />
                <span>سماع الآية</span>
              </button>

              <button
                type="button"
                onClick={(e) =>
                  handleCopyVerse(
                    e,
                    featuredSlot.item.id,
                    getAuthenticText(featuredSlot.item),
                    featuredSlot.item.surahName,
                    featuredSlot.item.ayahNumber
                  )
                }
                className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 border-b-[3px] text-white font-bold text-xs transition-all active:translate-y-[2px] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {copiedId === featuredSlot.item.id ? (
                  <Check className="w-4 h-4 text-emerald-300" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span>{copiedId === featuredSlot.item.id ? 'تم النسخ' : 'نسخ'}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[210px] lg:min-h-full">
            <img
              src="/src/assets/images/hero_mushaf_sanctuary_1797357235467.jpg"
              alt="مصحف مفتوح بنور هادئ"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(to top, var(--hero-from) 5%, transparent 65%)',
              }}
            />
          </div>
        </div>
      </section>

      {/* 6 VIBRANT 3D QUICK-ACCESS SERVICE TILES */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <button
          type="button"
          onClick={onResumeMushaf}
          className="card-3d-elevated rounded-3xl p-4 flex flex-col items-center text-center gap-2.5 cursor-pointer"
        >
          <div className="icon-3d-crimson w-12 h-12 rounded-2xl flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <div className="text-xs sm:text-sm font-bold">المصحف الأبيض</div>
            <div className="text-[11px] text-[var(--muted)]">
              صفحة {toArabicIndic(progress.lastRead.page)}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenQuizzes}
          className="card-3d-elevated rounded-3xl p-4 flex flex-col items-center text-center gap-2.5 cursor-pointer"
        >
          <div className="icon-3d-gold w-12 h-12 rounded-2xl flex items-center justify-center">
            <Mic className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <div className="text-xs sm:text-sm font-bold">التسميع الصوتي</div>
            <div className="text-[11px] text-[var(--muted)]">تصحيح الحفظ بالصوت</div>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenQuizzes}
          className="card-3d-elevated rounded-3xl p-4 flex flex-col items-center text-center gap-2.5 cursor-pointer"
        >
          <div className="icon-3d-emerald w-12 h-12 rounded-2xl flex items-center justify-center">
            <Trophy className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <div className="text-xs sm:text-sm font-bold">اختبارات المعرفة</div>
            <div className="text-[11px] text-[var(--muted)]">
              {progress.points.toLocaleString('ar-EG')} XP
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenLifeWisdom}
          className="card-3d-elevated rounded-3xl p-4 flex flex-col items-center text-center gap-2.5 cursor-pointer"
        >
          <div className="icon-3d-sapphire w-12 h-12 rounded-2xl flex items-center justify-center">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <div className="text-xs sm:text-sm font-bold">القرآن يغنينا</div>
            <div className="text-[11px] text-[var(--muted)]">حلول الفرح والحزن</div>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenHadiths}
          className="card-3d-elevated rounded-3xl p-4 flex flex-col items-center text-center gap-2.5 cursor-pointer"
        >
          <div className="icon-3d-crimson w-12 h-12 rounded-2xl flex items-center justify-center">
            <BookMarked className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <div className="text-xs sm:text-sm font-bold">الأحاديث الصحيحة</div>
            <div className="text-[11px] text-[var(--muted)]">البخاري والنووية والقدسية</div>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenWird}
          className="card-3d-elevated rounded-3xl p-4 flex flex-col items-center text-center gap-2.5 cursor-pointer"
        >
          <div className="icon-3d-emerald w-12 h-12 rounded-2xl flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <div className="text-xs sm:text-sm font-bold">الورد اليومي</div>
            <div className="text-[11px] text-[var(--muted)]">
              {toArabicIndic(wirdDoneCount)} / {toArabicIndic(wirdGoal)} ص ({wirdPct}%)
            </div>
          </div>
        </button>
      </section>

      {/* INTERACTIVE "الشرح الجميل — قرآننا يغنينا عن كل نصائح خارجية" WIDGET */}
      <section className="card-3d-elevated rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold">
              بماذا تشعر الآن؟ القرآن يغنيك عن كل نصائح البشر
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted)]">
              سواء كنت في فرح أو حزن أو ضيق أو غمّة أو حيرة — اختر حالتك لتقرأ الآية والقصة المشابهة والحل العملي.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenLifeWisdom}
            className="btn-3d-brand px-4 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer"
          >
            استعراض كل الحالات ←
          </button>
        </div>

        {/* Life State Chips */}
        <div className="flex flex-wrap gap-2">
          {LIFE_SITUATION_GUIDES.map((guide) => {
            const active = guide.id === activeLifeGuide.id;
            return (
              <button
                key={guide.id}
                type="button"
                onClick={() => setSelectedGuideId(guide.id)}
                className={`px-3.5 py-2 rounded-2xl text-xs font-bold cursor-pointer ${
                  active ? 'btn-3d-crimson' : 'btn-3d-surface'
                }`}
              >
                {guide.stateLabel}
              </button>
            );
          })}
        </div>

        {/* Active Life Remedy Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeLifeGuide.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="rounded-3xl bg-[var(--surface-alt)] border border-[var(--border-tone)] p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--brand)] dark:text-[var(--accent)]">
                {activeLifeGuide.stateLabel} · {activeLifeGuide.surahName}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onPlayAyahDirect(
                      activeLifeGuide.surahNumber,
                      activeLifeGuide.ayahNumber,
                      activeLifeGuide.surahName
                    )
                  }
                  className="btn-3d-crimson px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>سماع</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenMushafAt(activeLifeGuide.surahNumber, activeLifeGuide.ayahNumber)
                  }
                  className="btn-3d-brand px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  في المصحف
                </button>
              </div>
            </div>

            <div className={`${quranFontCls} text-2xl sm:text-3xl leading-[2.2] text-center p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border-tone)]`}>
              ﴿ {activeLifeGuide.quranText} ﴾
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border-tone)] p-4 space-y-1.5">
                <div className="text-xs font-bold text-amber-700 dark:text-amber-300">
                  {activeLifeGuide.similarStoryTitle}
                </div>
                <p className="text-xs sm:text-sm leading-relaxed text-[var(--muted)]">
                  {activeLifeGuide.similarStory}
                </p>
              </div>

              <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border-tone)] p-4 space-y-1.5">
                <div className="text-xs font-bold text-[var(--brand)] dark:text-[var(--accent)]">
                  الشرح الجميل والخطوة العملية
                </div>
                <p className="text-xs sm:text-sm leading-relaxed text-[var(--muted)]">
                  {activeLifeGuide.wisdomExplanation}
                </p>
                <p className="text-xs font-bold text-[var(--ink)] pt-1">
                  التطبيق الآن: {activeLifeGuide.dailyRemedyStep}
                </p>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </section>

      {/* Daily Smart Flow & Live Notification Preview + ON/OFF Toggle */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold">
              التدفق الذكي اليومي ({toArabicIndic(config.dailyNotificationCount)} آية)
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted)]">
              يصل كل إشعار مع زر استماع مدمج يَحفظ الصوت تلقائياً ويلتزم بساعات الهدوء ({config.quietStart} – {config.quietEnd}).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleNotifications}
              className={`min-h-[42px] px-4 py-2 rounded-2xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer ${
                config.notificationsEnabled ? 'btn-3d-brand' : 'btn-3d-surface'
              }`}
            >
              {config.notificationsEnabled ? (
                <>
                  <Bell className="w-4 h-4" />
                  <span>الإشعارات: مفعّلة ✓</span>
                </>
              ) : (
                <>
                  <BellOff className="w-4 h-4" />
                  <span>الإشعارات: متوقفة</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onTriggerLiveNotification(featuredSlot.item)}
              className="btn-3d-accent min-h-[42px] px-4 py-2 rounded-2xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <BellRing className="w-4 h-4" />
              <span>معاينة الإشعار</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenSettings('notifications')}
              className="btn-3d-surface min-h-[42px] px-4 py-2 rounded-2xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              <span>تخصيص</span>
            </button>
          </div>
        </div>

        {inQuietHours && (
          <div className="rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-tone)] px-4 py-3 text-xs flex items-center gap-2.5">
            <Moon className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span>
              ساعات الهدوء مفعّلة حالياً ({config.quietStart} – {config.quietEnd})؛ لن تصدر تنبيهات مزعجة.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {schedule.map((slot) => {
            const reflected = progress.reflectedIds.includes(slot.item.id);
            const fav = progress.favoriteIds.includes(slot.item.id);
            const txt = getAuthenticText(slot.item);
            return (
              <article
                key={`${slot.slotIndex}-${slot.item.id}`}
                onClick={() => onOpenStory(slot.item)}
                className="card-3d-elevated group rounded-3xl p-5 flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
                    <div className="flex items-center gap-1.5 min-w-0 truncate">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span className="tabular-nums">{slot.timeLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{slot.item.category}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onPlayAyahItem(slot.item);
                        }}
                        aria-label="استمع للآية"
                        className="p-1.5 rounded-xl hover:bg-[var(--surface-alt)] text-[var(--brand)] dark:text-[var(--accent)] cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) =>
                          handleCopyVerse(
                            e,
                            slot.item.id,
                            txt,
                            slot.item.surahName,
                            slot.item.ayahNumber
                          )
                        }
                        aria-label="نسخ الآية"
                        className="p-1.5 rounded-xl hover:bg-[var(--surface-alt)] cursor-pointer"
                      >
                        {copiedId === slot.item.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      {fav && <Heart className="w-3.5 h-3.5 text-rose-500 fill-current" />}
                      {reflected ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Bell className="w-3.5 h-3.5 opacity-60" />
                      )}
                    </div>
                  </div>

                  <p className={`${quranFontCls} text-xl leading-[2.05] text-[var(--brand)] dark:text-[#F4EFE2] line-clamp-2`}>
                    ﴿ {txt} ﴾
                  </p>

                  <div className="space-y-1">
                    <h3 className="text-sm font-bold group-hover:text-[var(--brand)] dark:group-hover:text-[var(--accent)] transition-colors">
                      {slot.item.storyTitle}
                    </h3>
                    <p className="text-xs text-[var(--muted)] line-clamp-2 leading-relaxed">
                      {slot.item.storyHook}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-[var(--border-tone)]/60 flex items-center justify-between text-xs text-[var(--muted)]">
                  <span>
                    {slot.item.surahName} · آية {toArabicIndic(slot.item.ayahNumber)}
                  </span>
                  <span className="font-bold text-[var(--brand)] dark:text-[var(--accent)]">
                    الشرح والقصة ←
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
