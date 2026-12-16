import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Headphones,
  ListFilter,
  Maximize2,
  Minimize2,
  Palette,
  Play,
  Settings,
  Share2,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { ALL_CONTEMPLATION_ITEMS } from '../data/contemplationLibrary';
import { getAyahWisdomAndStory } from '../data/quranWisdomLibrary';
import {
  MUSHAF_EDITION_PRESETS,
  TOP_RECITERS,
  getQuranFontClass,
} from '../data/reciters';
import { MushafPageEntry, normalizeArabic, toArabicIndic } from '../hooks/useQuranData';
import type {
  AppearanceConfig,
  ContemplationItem,
  QuranSurah,
  SettingsSectionId,
  TafsirMap,
  UserProgress,
  WirdConfig,
} from '../types/ayat';
import { TAJWEED_LEGEND, renderTajweedText } from '../utils/tajweedHighlighter';
import { QuranOrnamentFrame } from './QuranOrnamentFrame';

interface MushafViewProps {
  surahs: QuranSurah[] | null;
  tafsir: TafsirMap | null;
  jalalayn: TafsirMap | null;
  pagesIndex: Map<number, MushafPageEntry[]>;
  juzStartPages: Record<number, { page: number; surah: number; surahName: string; ayah: number }>;
  loading: boolean;
  error: string | null;
  progress: UserProgress;
  config: WirdConfig;
  initialTarget?: { surah: number; ayah: number; page?: number } | null;
  playingAyahKey?: string | null;
  playingAyahPage?: number | null;
  isFollowAlongActive?: boolean;
  onClearInitialTarget: () => void;
  onSavePosition: (pos: { surah: number; ayah: number; page: number; surahName: string }) => void;
  onSetBookmark: (pos: { surah: number; ayah: number; page: number; surahName: string }) => void;
  onSetFontSize: (size: UserProgress['mushafFontSize']) => void;
  onSetReadingMode: (mode: 'wird' | 'free') => void;
  onUpdateAppearance: (patch: Partial<AppearanceConfig>) => void;
  onChangeReciter: (id: string) => void;
  onPlayAyah: (surah: number, ayah: number, surahName: string, followAlong?: boolean) => void;
  onPlaySurah: (surah: number, surahName: string) => void;
  onCompletePage: (page: number, ayahsOnPage: number, mode: 'wird' | 'free') => {
    awardedPoints: number;
    completedGoalNow: boolean;
  };
  onOpenStory: (item: ContemplationItem) => void;
  onOpenSettings: (section: SettingsSectionId) => void;
}

type PopupTab = 'wisdom' | 'muyassar' | 'jalalayn' | 'scholars';
type IndexTab = 'surahs' | 'juz' | 'hizb' | 'page';

const FONT_CLASSES: Record<UserProgress['mushafFontSize'], string> = {
  sm: 'text-2xl sm:text-[28px] leading-[2.35]',
  md: 'text-[27px] sm:text-[33px] leading-[2.45]',
  lg: 'text-[31px] sm:text-[38px] leading-[2.5]',
  xl: 'text-[36px] sm:text-[44px] leading-[2.55]',
};

export const MushafView: React.FC<MushafViewProps> = ({
  surahs,
  tafsir,
  jalalayn,
  pagesIndex,
  juzStartPages,
  loading,
  error,
  progress,
  config,
  initialTarget,
  playingAyahKey,
  playingAyahPage,
  isFollowAlongActive,
  onClearInitialTarget,
  onSavePosition,
  onSetBookmark,
  onSetFontSize,
  onSetReadingMode,
  onUpdateAppearance,
  onChangeReciter,
  onPlayAyah,
  onPlaySurah,
  onCompletePage,
  onOpenStory,
  onOpenSettings,
}) => {
  const [currentPage, setCurrentPage] = useState<number>(progress.lastRead.page || 1);
  const [flipDirection, setFlipDirection] = useState<number>(1);
  const [selectedAyahKey, setSelectedAyahKey] = useState<string | null>(null);
  const [touchedAyahKey, setTouchedAyahKey] = useState<string | null>(null);
  const [popupAyahKey, setPopupAyahKey] = useState<string | null>(null);
  const [popupTab, setPopupTab] = useState<PopupTab>('wisdom');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showEditionGallery, setShowEditionGallery] = useState(false);

  const [showIndexDrawer, setShowIndexDrawer] = useState(false);
  const [indexTab, setIndexTab] = useState<IndexTab>('surahs');
  const [surahFilter, setSurahFilter] = useState('');
  const [jumpPageInput, setJumpPageInput] = useState<string>(String(progress.lastRead.page || 1));
  const [pageToast, setPageToast] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const ayahRefs = useRef<Record<string, HTMLElement | null>>({});
  const longPressTimerRef = useRef<number | null>(null);
  const longPressFiredRef = useRef<boolean>(false);
  const touchSwipeStartRef = useRef<{ x: number; y: number; time: number } | null>(null);

  const activeEdition = useMemo(
    () =>
      MUSHAF_EDITION_PRESETS.find((e) => e.id === config.appearance.mushafView) ||
      MUSHAF_EDITION_PRESETS[0],
    [config.appearance.mushafView]
  );

  const isNightPaper = activeEdition.id === 'mushaf_night';

  const navigateToPage = (target: number) => {
    const clamped = Math.max(1, Math.min(604, target));
    if (clamped === currentPage) return;
    setFlipDirection(clamped > currentPage ? 1 : -1);
    setCurrentPage(clamped);
    setJumpPageInput(String(clamped));
  };

  useEffect(() => {
    if (initialTarget) {
      let targetPage = initialTarget.page;
      if (!targetPage && surahs) {
        const s = surahs.find((x) => x.n === initialTarget.surah);
        const a = s?.ayahs.find((x) => x.n === initialTarget.ayah);
        targetPage = a?.p || 1;
      }
      if (targetPage) {
        navigateToPage(targetPage);
      }
      setSelectedAyahKey(`${initialTarget.surah}:${initialTarget.ayah}`);
      setTouchedAyahKey(`${initialTarget.surah}:${initialTarget.ayah}`);
      onClearInitialTarget();
    }
  }, [initialTarget, surahs, onClearInitialTarget]);

  // Live audio reader sync: flips page & scrolls Ayah smoothly into view
  useEffect(() => {
    if (!playingAyahKey) return;
    if (isFollowAlongActive && playingAyahPage && playingAyahPage !== currentPage) {
      navigateToPage(playingAyahPage);
    }
    setSelectedAyahKey(playingAyahKey);

    const timer = window.setTimeout(() => {
      const el = ayahRefs.current[playingAyahKey];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 150);

    return () => window.clearTimeout(timer);
  }, [playingAyahKey, playingAyahPage, isFollowAlongActive]);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
    };
  }, []);

  const pageEntries = useMemo(() => pagesIndex.get(currentPage) || [], [pagesIndex, currentPage]);

  const groupedSections = useMemo(() => {
    const groups: Array<{
      surahNumber: number;
      surahName: string;
      surahType: 'مكية' | 'مدنية';
      totalAyahs: number;
      entries: MushafPageEntry[];
    }> = [];

    for (const entry of pageEntries) {
      const last = groups[groups.length - 1];
      if (last && last.surahNumber === entry.surahNumber) {
        last.entries.push(entry);
      } else {
        const sMeta = surahs?.find((s) => s.n === entry.surahNumber);
        groups.push({
          surahNumber: entry.surahNumber,
          surahName: entry.surahName,
          surahType: entry.surahType,
          totalAyahs: sMeta?.ayahs.length || 0,
          entries: [entry],
        });
      }
    }
    return groups;
  }, [pageEntries, surahs]);

  const hizbStartPages = useMemo(() => {
    const map: Record<number, { page: number; surahName: string }> = {};
    if (!surahs) return map;
    for (const s of surahs) {
      for (const a of s.ayahs) {
        const hizbNum = Math.min(60, Math.max(1, Math.ceil(a.h / 4)));
        if (!map[hizbNum]) {
          map[hizbNum] = { page: a.p, surahName: s.name };
        }
      }
    }
    return map;
  }, [surahs]);

  useEffect(() => {
    if (pageEntries.length > 0) {
      const first = pageEntries[0];
      onSavePosition({
        surah: first.surahNumber,
        ayah: first.ayah.n,
        page: currentPage,
        surahName: first.surahName,
      });

      const hasSelectionOnPage = pageEntries.some(
        (e) => `${e.surahNumber}:${e.ayah.n}` === selectedAyahKey
      );
      if (!hasSelectionOnPage && !playingAyahKey) {
        setSelectedAyahKey(`${first.surahNumber}:${first.ayah.n}`);
      }
    }
  }, [currentPage, pageEntries, onSavePosition]);

  const getEntryByKey = (key: string | null) => {
    if (!surahs || !key) return null;
    const [sStr, aStr] = key.split(':');
    const s = surahs.find((x) => x.n === Number(sStr));
    const a = s?.ayahs.find((x) => x.n === Number(aStr));
    if (!s || !a) return null;
    return { surah: s, ayah: a };
  };

  const selectedEntry = useMemo(
    () =>
      getEntryByKey(
        selectedAyahKey ||
          (pageEntries[0] ? `${pageEntries[0].surahNumber}:${pageEntries[0].ayah.n}` : null)
      ),
    [selectedAyahKey, surahs, pageEntries]
  );

  const popupEntry = useMemo(() => getEntryByKey(popupAyahKey), [popupAyahKey, surahs]);

  const popupWisdom = useMemo(() => {
    if (!popupEntry) return null;
    const key = `${popupEntry.surah.n}:${popupEntry.ayah.n}`;
    return getAyahWisdomAndStory(
      popupEntry.surah.n,
      popupEntry.surah.name,
      popupEntry.ayah.n,
      popupEntry.ayah.t,
      tafsir?.[key],
      jalalayn?.[key]
    );
  }, [popupEntry, tafsir, jalalayn]);

  const popupMatchedStory = useMemo(() => {
    if (!popupEntry) return null;
    return (
      ALL_CONTEMPLATION_ITEMS.find(
        (c) => c.surahNumber === popupEntry.surah.n && c.ayahNumber === popupEntry.ayah.n
      ) || null
    );
  }, [popupEntry]);

  const filteredSurahs = useMemo(() => {
    if (!surahs) return [];
    const q = normalizeArabic(surahFilter);
    if (!q) return surahs;
    return surahs.filter(
      (s) =>
        normalizeArabic(s.name).includes(q) ||
        s.en.toLowerCase().includes(surahFilter.trim().toLowerCase()) ||
        String(s.n) === surahFilter.trim()
    );
  }, [surahs, surahFilter]);

  const isPageCompletedInCurrentMode =
    progress.readingMode === 'wird'
      ? progress.todayWirdPages.includes(currentPage)
      : progress.todayFreePages.includes(currentPage);

  const handleCopyAyah = async (surahName: string, ayahNum: number, text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(
        `﴿${text}﴾ [${surahName}: آية ${toArabicIndic(ayahNum)}]`
      );
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleShareAyah = async (surahName: string, ayahNum: number, text: string) => {
    const shareText = `﴿${text}﴾\n[${surahName} — آية ${toArabicIndic(ayahNum)}]`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${surahName} · آية ${toArabicIndic(ayahNum)}`,
          text: shareText,
        });
        return;
      } catch {
        // fallback
      }
    }
    handleCopyAyah(surahName, ayahNum, text, `share-${surahName}:${ayahNum}`);
    setPageToast('تم نسخ الآية للمشاركة');
    setTimeout(() => setPageToast(null), 2000);
  };

  const handleCompleteCurrentPage = () => {
    const count = pageEntries.length;
    if (count === 0) return;
    const { awardedPoints, completedGoalNow } = onCompletePage(
      currentPage,
      count,
      progress.readingMode
    );
    if (awardedPoints > 0) {
      setPageToast(
        completedGoalNow
          ? `ما شاء الله! أتممت وردك اليومي وحصلت على +${toArabicIndic(awardedPoints)} نقطة`
          : `تم تسجيل قراءة صفحة ${toArabicIndic(currentPage)} (+${toArabicIndic(awardedPoints)} نقطة)`
      );
      setTimeout(() => setPageToast(null), 3500);
    }
    if (currentPage < 604) {
      navigateToPage(currentPage + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const beginLongPress = (key: string) => {
    longPressFiredRef.current = false;
    setTouchedAyahKey(key);
    setSelectedAyahKey(key);
    if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = window.setTimeout(() => {
      longPressFiredRef.current = true;
      setPopupTab('wisdom');
      setPopupAyahKey(key);
    }, 380);
  };

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  // RTL Hand-Swipe Page Turn (تقليب باليد)
  const handleTouchStartPage = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchSwipeStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      time: Date.now(),
    };
  };

  const handleTouchEndPage = (e: React.TouchEvent) => {
    const start = touchSwipeStartRef.current;
    touchSwipeStartRef.current = null;
    if (!start || e.changedTouches.length !== 1) return;

    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    const elapsed = Date.now() - start.time;

    if (elapsed < 700 && Math.abs(dx) >= 54 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      cancelLongPress();
      if (dx > 0 && currentPage < 604) {
        navigateToPage(currentPage + 1);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (dx < 0 && currentPage > 1) {
        navigateToPage(currentPage - 1);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const stepPopupAyah = (direction: 1 | -1) => {
    if (!popupEntry || !surahs) return;
    const curS = popupEntry.surah;
    const targetNum = popupEntry.ayah.n + direction;
    if (targetNum >= 1 && targetNum <= curS.ayahs.length) {
      const nextKey = `${curS.n}:${targetNum}`;
      setPopupAyahKey(nextKey);
      setSelectedAyahKey(nextKey);
      setTouchedAyahKey(nextKey);
      const nextAyah = curS.ayahs.find((a) => a.n === targetNum);
      if (nextAyah && nextAyah.p !== currentPage) {
        navigateToPage(nextAyah.p);
      }
      return;
    }
    const nextSurahNum = curS.n + direction;
    if (nextSurahNum >= 1 && nextSurahNum <= 114) {
      const nextS = surahs.find((s) => s.n === nextSurahNum);
      if (nextS && nextS.ayahs.length > 0) {
        const nextA = direction === 1 ? nextS.ayahs[0] : nextS.ayahs[nextS.ayahs.length - 1];
        const nextKey = `${nextS.n}:${nextA.n}`;
        setPopupAyahKey(nextKey);
        setSelectedAyahKey(nextKey);
        setTouchedAyahKey(nextKey);
        navigateToPage(nextA.p);
      }
    }
  };

  const startFollowAlongFromPage = () => {
    if (selectedEntry && selectedEntry.ayah.p === currentPage) {
      onPlayAyah(selectedEntry.surah.n, selectedEntry.ayah.n, selectedEntry.surah.name, true);
      return;
    }
    const first = pageEntries[0];
    if (first) {
      onPlayAyah(first.surahNumber, first.ayah.n, first.surahName, true);
    }
  };

  if (loading) {
    return (
      <div className="rounded-3xl bg-white text-[#141A16] border border-slate-200 p-12 text-center space-y-3 shadow-sm mx-3">
        <div className="h-6 w-48 mx-auto bg-slate-100 rounded animate-pulse" />
        <p className="text-sm text-slate-600">جاري فتح المصحف الشريف بالرسم العثماني...</p>
      </div>
    );
  }

  if (error || !surahs) {
    return (
      <div className="rounded-3xl bg-red-50 border border-red-200 p-8 text-center text-sm text-red-800 mx-3">
        {error || 'تعذر تحميل المصحف الشريف.'}
      </div>
    );
  }

  const pageJuz = pageEntries[0]?.ayah.j || 1;
  const primarySurah = groupedSections[0];
  const isBookmarkedHere = progress.bookmark?.page === currentPage;
  const fontCls = getQuranFontClass(config.appearance.quranFont);

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 h-dvh overflow-y-auto pb-28'
          : 'w-full space-y-1.5'
      }
      style={
        isFullscreen
          ? { backgroundColor: activeEdition.paperBg, color: activeEdition.textInk }
          : undefined
      }
    >
      {/* ULTRA-SLIM QUIET TOP BAR (شريط علوي واحد هادئ وصغير لا يضيّق صفحة المصحف أبداً) */}
      <header
        className={`backdrop-blur-md border-b px-2.5 sm:px-4 py-1.5 flex items-center justify-between gap-2 overflow-x-auto ${
          isFullscreen ? 'sticky top-0 z-30' : 'sm:rounded-2xl sm:border sm:mx-2'
        }`}
        style={{
          backgroundColor: isNightPaper ? 'rgba(7, 20, 16, 0.94)' : 'var(--surface-glass)',
          borderColor: isNightPaper ? '#235344' : 'var(--border-tone)',
          color: isNightPaper ? '#F5EFE2' : 'var(--ink)',
        }}
      >
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowIndexDrawer(true)}
            className="btn-3d-surface h-9 px-2.5 sm:px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ListFilter className="w-3.5 h-3.5" style={{ color: activeEdition.accentHex }} />
            <span>
              {primarySurah?.surahName || 'فهرس'} · ص {toArabicIndic(currentPage)}
            </span>
          </button>

          {/* Prominent 8-Mushafs Gallery Switcher */}
          <button
            type="button"
            onClick={() => setShowEditionGallery(true)}
            className="h-9 px-2.5 sm:px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap text-white shadow-sm"
            style={{ backgroundColor: activeEdition.accentHex }}
          >
            <Palette className="w-3.5 h-3.5 shrink-0" />
            <span>المصاحف (٨): {activeEdition.badge}</span>
          </button>

          <button
            type="button"
            onClick={startFollowAlongFromPage}
            title="استماع متتابع يمر مع القارئ"
            className="btn-3d-crimson h-9 px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3 h-3" />
            <span className="hidden sm:inline">تتبع</span>
          </button>

          {primarySurah && (
            <button
              type="button"
              onClick={() => onPlaySurah(primarySurah.surahNumber, primarySurah.surahName)}
              title="الاستماع للسورة كاملة"
              className="btn-3d-brand h-9 px-2.5 rounded-xl text-xs font-bold hidden md:inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>السورة</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              onSetReadingMode(progress.readingMode === 'wird' ? 'free' : 'wird')
            }
            className={`h-9 px-2.5 rounded-xl text-[11px] font-bold cursor-pointer whitespace-nowrap ${
              progress.readingMode === 'wird' ? 'btn-3d-brand' : 'btn-3d-surface'
            }`}
          >
            {progress.readingMode === 'wird'
              ? `ورد ${toArabicIndic(progress.todayWirdPages.length)}/${toArabicIndic(config.dailyPagesGoal)}`
              : 'حرة'}
          </button>

          <div className="hidden sm:flex items-center gap-0.5 p-0.5 rounded-xl bg-[var(--surface-alt)] border border-[var(--border-tone)]">
            {(['sm', 'md', 'lg', 'xl'] as const).map((sz, idx) => (
              <button
                key={sz}
                type="button"
                onClick={() => onSetFontSize(sz)}
                className={`h-7 px-2 rounded-lg text-[11px] font-bold cursor-pointer ${
                  progress.mushafFontSize === sz ? 'bg-[var(--brand)] text-white' : 'text-[var(--muted)]'
                }`}
              >
                {['ص', 'م', 'ك', 'ك+'][idx]}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              if (pageEntries[0]) {
                onSetBookmark({
                  surah: pageEntries[0].surahNumber,
                  ayah: pageEntries[0].ayah.n,
                  page: currentPage,
                  surahName: pageEntries[0].surahName,
                });
                setPageToast(`تم حفظ علامة التوقف عند صفحة ${toArabicIndic(currentPage)}`);
                setTimeout(() => setPageToast(null), 2400);
              }
            }}
            aria-label="حفظ علامة التوقف"
            className={`h-9 px-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center cursor-pointer ${
              isBookmarkedHere ? 'btn-3d-accent' : 'btn-3d-surface'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${isBookmarkedHere ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            aria-label={isFullscreen ? 'تصغير العرض' : 'ملء الشاشة الكامل'}
            title={isFullscreen ? 'الخروج من ملء الشاشة' : 'مصحف يملأ الشاشة كاملة'}
            className={`h-9 px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
              isFullscreen ? 'btn-3d-accent' : 'btn-3d-surface'
            }`}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            <span className="hidden lg:inline">{isFullscreen ? 'خروج' : 'ملء الشاشة'}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenSettings('mushaf')}
            aria-label="إعدادات المصحف"
            className="btn-3d-surface h-9 px-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {pageToast && (
        <div className="mx-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2 text-xs font-bold text-emerald-900 flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{pageToast}</span>
        </div>
      )}

      {/* ==================== FULL-WIDTH MUSHAF PAGE WITH HAND-SWIPE ==================== */}
      <div
        className={activeEdition.isBorderless || isFullscreen ? 'w-full' : 'w-full sm:px-2'}
        onTouchStart={handleTouchStartPage}
        onTouchEnd={handleTouchEndPage}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`mushaf-page-${currentPage}-${activeEdition.id}`}
            initial={{ opacity: 0.35, x: flipDirection > 0 ? -36 : 36 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0.35, x: flipDirection > 0 ? 36 : -36 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="w-full"
          >
            <QuranOrnamentFrame
              style={activeEdition.ornament}
              edition={activeEdition}
              juzNumber={pageJuz}
              pageNumber={currentPage}
            >
              {/* Slim Authentic Mushaf Top Page Strip */}
              <div
                className="px-5 sm:px-10 py-2.5 border-b flex items-center justify-between text-xs sm:text-sm font-bold"
                style={{
                  borderColor: `${activeEdition.borderHex}45`,
                  color: activeEdition.accentHex,
                  backgroundColor: isNightPaper
                    ? 'rgba(245, 158, 11, 0.05)'
                    : activeEdition.paperSecondaryBg,
                }}
              >
                <span>{primarySurah?.surahName || ''}</span>
                <span
                  className="tabular-nums px-3 py-0.5 rounded-lg border text-xs"
                  style={{
                    borderColor: `${activeEdition.borderHex}55`,
                    backgroundColor: activeEdition.paperBg,
                  }}
                >
                  صفحة {toArabicIndic(currentPage)}
                </span>
                <span>الجزء {toArabicIndic(pageJuz)}</span>
              </div>

              {/* Tajweed Color Key Ribbon (Only when Tajweed Mushaf is active) */}
              {activeEdition.hasTajweed && (
                <div className="px-4 py-2 bg-emerald-50/90 border-b border-emerald-200 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-bold text-slate-800">
                  {TAJWEED_LEGEND.map((item) => (
                    <span key={item.id} className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span style={{ color: item.color }}>{item.label}</span>
                      <span className="opacity-65 font-amiri text-sm">({item.example})</span>
                    </span>
                  ))}
                </div>
              )}

              {/* FULL-SCREEN SPACIOUS MUSHAF PAGE CANVAS */}
              <div
                className="px-4 py-5 sm:px-10 sm:py-8 lg:px-16 space-y-6 min-h-[78vh]"
                style={{
                  backgroundColor: activeEdition.paperBg,
                  color: activeEdition.textInk,
                  backgroundImage: activeEdition.hasCrimsonLines
                    ? 'repeating-linear-gradient(to bottom, transparent 0px, transparent 62px, rgba(185, 28, 28, 0.14) 63px, rgba(185, 28, 28, 0.14) 64px)'
                    : undefined,
                }}
              >
                {groupedSections.map((sec) => {
                  const startsAtAyahOne = sec.entries[0]?.ayah.n === 1;
                  const showBasmalah =
                    startsAtAyahOne && sec.surahNumber !== 1 && sec.surahNumber !== 9;

                  return (
                    <div key={`${currentPage}-${sec.surahNumber}`} className="space-y-4">
                      {startsAtAyahOne && (
                        <div
                          className="rounded-2xl border-2 px-5 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-right relative overflow-hidden"
                          style={{
                            borderColor: `${activeEdition.accentHex}85`,
                            backgroundColor: isNightPaper
                              ? 'rgba(245, 158, 11, 0.08)'
                              : activeEdition.paperSecondaryBg,
                          }}
                        >
                          <div
                            className="absolute inset-x-0 top-0 h-1"
                            style={{ backgroundColor: activeEdition.accentHex }}
                          />
                          <div>
                            <div
                              className={`${fontCls} text-2xl sm:text-3xl font-bold`}
                              style={{ color: activeEdition.accentHex }}
                            >
                              {sec.surahName}
                            </div>
                            <div className="text-[11px] font-medium opacity-75">
                              {sec.surahType} · {toArabicIndic(sec.totalAyahs)} آية
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onPlayAyah(sec.surahNumber, 1, sec.surahName, true)}
                              className="btn-3d-crimson px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5" />
                              <span>تلاوة بالتتبع</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onPlaySurah(sec.surahNumber, sec.surahName)}
                              className="btn-3d-brand px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Headphones className="w-3.5 h-3.5" />
                              <span>السورة كاملة</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {showBasmalah && (
                        <div className="text-center py-1">
                          <div
                            className={`${fontCls} text-2xl sm:text-3xl`}
                            style={{ color: activeEdition.accentHex }}
                          >
                            بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                          </div>
                        </div>
                      )}

                      {config.appearance.mushafView === 'cards' ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {sec.entries.map(({ ayah }) => {
                            const key = `${sec.surahNumber}:${ayah.n}`;
                            const isPlayingHere = playingAyahKey === key;
                            const isSelected = selectedAyahKey === key || touchedAyahKey === key;
                            const mText = tafsir?.[key];
                            let displayText = ayah.t;
                            if (
                              ayah.n === 1 &&
                              sec.surahNumber !== 1 &&
                              sec.surahNumber !== 9 &&
                              displayText.startsWith('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ')
                            ) {
                              displayText = displayText
                                .replace('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ', '')
                                .trim();
                            }

                            return (
                              <div
                                key={key}
                                ref={(el) => {
                                  ayahRefs.current[key] = el;
                                }}
                                onPointerDown={() => beginLongPress(key)}
                                onPointerUp={cancelLongPress}
                                onPointerCancel={cancelLongPress}
                                onDoubleClick={() => {
                                  setPopupTab('wisdom');
                                  setPopupAyahKey(key);
                                }}
                                onClick={() => setSelectedAyahKey(key)}
                                className={`rounded-2xl border-2 p-5 space-y-3 transition-all cursor-pointer select-text ${
                                  isPlayingHere
                                    ? 'border-[#9E1B32] bg-amber-50/90 shadow-md ring-2 ring-[#9E1B32]/30'
                                    : isSelected
                                      ? 'border-[#9E1B32] bg-rose-50/75 shadow-sm'
                                      : 'border-slate-200 bg-white hover:border-[#9E1B32]/55'
                                }`}
                              >
                                <p className={`${fontCls} ${FONT_CLASSES[progress.mushafFontSize]} text-[#121614]`}>
                                  <span className={`ayah-touch-line ${isSelected ? 'is-touched' : ''}`}>
                                    {displayText}
                                  </span>{' '}
                                  <span style={{ color: activeEdition.accentHex }} className="font-bold text-[0.78em]">
                                    ﴿{toArabicIndic(ayah.n)}﴾
                                  </span>
                                </p>

                                {mText && (
                                  <p className="pt-2 border-t border-slate-100 text-xs sm:text-sm text-slate-700 leading-relaxed">
                                    <strong style={{ color: activeEdition.accentHex }}>
                                      التفسير الميسّر:{' '}
                                    </strong>
                                    {mText}
                                  </p>
                                )}

                                <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setPopupTab('wisdom');
                                      setPopupAyahKey(key);
                                    }}
                                    className="btn-3d-brand px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer"
                                  >
                                    الشرح والقصة الكاملة
                                  </button>

                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onPlayAyah(sec.surahNumber, ayah.n, sec.surahName, true);
                                      }}
                                      className="btn-3d-crimson px-3 py-1 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Play className="w-3 h-3" />
                                      <span>تلاوة</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleCopyAyah(sec.surahName, ayah.n, displayText, key);
                                      }}
                                      className="btn-3d-surface px-3 py-1 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer text-stone-800 bg-white"
                                    >
                                      {copiedKey === key ? (
                                        <Check className="w-3 h-3 text-emerald-600" />
                                      ) : (
                                        <Copy className="w-3 h-3" />
                                      )}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        /* Full-Screen Authentic Continuous Mushaf Flow */
                        <div
                          className={`${fontCls} text-justify ${FONT_CLASSES[progress.mushafFontSize]} tracking-normal py-1`}
                          style={{
                            textAlignLast: 'center',
                            color: activeEdition.textInk,
                          }}
                        >
                          {sec.entries.map(({ ayah }) => {
                            const key = `${sec.surahNumber}:${ayah.n}`;
                            const isPlayingHere = playingAyahKey === key;
                            const isTouched = touchedAyahKey === key;
                            const isSelected = selectedAyahKey === key;
                            const isHighlighted = isPlayingHere || isTouched || isSelected;

                            let displayText = ayah.t;
                            if (
                              ayah.n === 1 &&
                              sec.surahNumber !== 1 &&
                              sec.surahNumber !== 9 &&
                              displayText.startsWith('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ')
                            ) {
                              displayText = displayText
                                .replace('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ', '')
                                .trim();
                            }

                            const highlightBg = isPlayingHere
                              ? isNightPaper
                                ? 'rgba(245, 158, 11, 0.25)'
                                : 'rgba(253, 224, 71, 0.45)'
                              : isTouched
                                ? isNightPaper
                                  ? 'rgba(16, 185, 129, 0.24)'
                                  : `${activeEdition.accentHex}1A`
                                : isSelected
                                  ? isNightPaper
                                    ? 'rgba(255, 255, 255, 0.08)'
                                    : `${activeEdition.accentHex}10`
                                  : 'transparent';

                            return (
                              <React.Fragment key={key}>
                                <span
                                  ref={(el) => {
                                    ayahRefs.current[key] = el;
                                  }}
                                  data-ayah-key={key}
                                  onPointerDown={() => beginLongPress(key)}
                                  onPointerUp={cancelLongPress}
                                  onPointerCancel={cancelLongPress}
                                  onDoubleClick={() => {
                                    setPopupTab('wisdom');
                                    setPopupAyahKey(key);
                                  }}
                                  onClick={() => {
                                    if (!longPressFiredRef.current) {
                                      setSelectedAyahKey(key);
                                      setTouchedAyahKey(key);
                                    }
                                  }}
                                  style={{
                                    backgroundColor: highlightBg,
                                    color:
                                      isHighlighted && !isNightPaper && !activeEdition.hasTajweed
                                        ? activeEdition.accentHex
                                        : activeEdition.textInk,
                                  }}
                                  className={`ayah-touch-line inline rounded-lg px-1 py-0.5 cursor-pointer select-text ${
                                    isHighlighted ? 'is-touched' : ''
                                  }`}
                                >
                                  {activeEdition.hasTajweed
                                    ? renderTajweedText(displayText)
                                    : displayText}
                                  <span
                                    className="inline-block mx-1.5 text-[0.76em] font-bold"
                                    style={{ color: activeEdition.accentHex }}
                                  >
                                    ﴿{toArabicIndic(ayah.n)}﴾
                                  </span>
                                </span>{' '}
                              </React.Fragment>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Quick Selected-Ayah Action Strip + Page Turn Bar */}
              <div
                className="border-t px-4 sm:px-10 py-3.5 space-y-3"
                style={{
                  borderColor: `${activeEdition.borderHex}40`,
                  backgroundColor: isNightPaper
                    ? 'rgba(0,0,0,0.28)'
                    : activeEdition.paperSecondaryBg,
                }}
              >
                {selectedEntry && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-black/10 dark:border-white/10">
                    <span className="text-xs font-bold opacity-85">
                      الآية المحددة: {selectedEntry.surah.name} ({toArabicIndic(selectedEntry.ayah.n)}) · اضغط مطولاً للشرح
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setPopupTab('wisdom');
                          setPopupAyahKey(`${selectedEntry.surah.n}:${selectedEntry.ayah.n}`);
                        }}
                        className="btn-3d-brand px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer"
                      >
                        الشرح والقصة الكاملة
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onPlayAyah(
                            selectedEntry.surah.n,
                            selectedEntry.ayah.n,
                            selectedEntry.surah.name,
                            true
                          )
                        }
                        className="btn-3d-crimson px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        <span>استماع</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
                    <button
                      type="button"
                      disabled={currentPage <= 1}
                      onClick={() => {
                        navigateToPage(currentPage - 1);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="btn-3d-surface min-h-[40px] inline-flex items-center gap-1 px-4 py-1.5 rounded-xl text-xs font-bold disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                      <span>السابقة</span>
                    </button>

                    <input
                      type="number"
                      min={1}
                      max={604}
                      value={currentPage}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (val >= 1 && val <= 604) navigateToPage(val);
                      }}
                      aria-label="رقم الصفحة"
                      className="w-16 min-h-[40px] text-center text-xs font-mono font-bold rounded-xl border-2 bg-white text-slate-900"
                      style={{ borderColor: `${activeEdition.accentHex}70` }}
                    />

                    <button
                      type="button"
                      disabled={currentPage >= 604}
                      onClick={() => {
                        navigateToPage(currentPage + 1);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="btn-3d-surface min-h-[40px] inline-flex items-center gap-1 px-4 py-1.5 rounded-xl text-xs font-bold disabled:opacity-40 cursor-pointer"
                    >
                      <span>التالية</span>
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleCompleteCurrentPage}
                    disabled={isPageCompletedInCurrentMode}
                    className={`min-h-[42px] w-full sm:w-auto px-6 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer ${
                      isPageCompletedInCurrentMode
                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 cursor-default'
                        : 'btn-3d-brand'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    <span>
                      {isPageCompletedInCurrentMode
                        ? 'تم احتساب نقاط هذه الصفحة ✓'
                        : `أتممت قراءة الصفحة (+${toArabicIndic(25 + pageEntries.length)} نقطة)`}
                    </span>
                  </button>
                </div>
              </div>
            </QuranOrnamentFrame>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Optional Inline Tafsir */}
      {config.appearance.showInlineTafsir && (
        <section className="mx-1 sm:mx-3 rounded-3xl bg-[var(--surface)] border border-[var(--border-tone)] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Volume2 className="w-4 h-4" style={{ color: activeEdition.accentHex }} />
              <span>التفسير الميسّر والجلالين لآيات الصفحة ({toArabicIndic(currentPage)})</span>
            </h2>
            <button
              type="button"
              onClick={() => onUpdateAppearance({ showInlineTafsir: false })}
              className="btn-3d-surface px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
            >
              إخفاء القائمة
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pageEntries.map((entry) => {
              const k = `${entry.surahNumber}:${entry.ayah.n}`;
              return (
                <div
                  key={`inline-${k}`}
                  onClick={() => {
                    setPopupTab('muyassar');
                    setPopupAyahKey(k);
                  }}
                  className="p-4 rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-tone)] space-y-2 cursor-pointer hover:border-[var(--brand)]"
                >
                  <div className="text-xs font-bold" style={{ color: activeEdition.accentHex }}>
                    {entry.surahName} · آية {toArabicIndic(entry.ayah.n)}
                  </div>
                  <p className="text-xs leading-relaxed">{tafsir?.[k]}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ==================== VISUAL GALLERY PICKER FOR ALL 8 MUSHAFS ==================== */}
      <AnimatePresence>
        {showEditionGallery && (
          <motion.div
            key="edition-gallery-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-md p-0 sm:p-4"
            onClick={() => setShowEditionGallery(false)}
          >
            <motion.div
              key="edition-gallery-panel"
              initial={{ y: 40, opacity: 0, scale: 0.96 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 40, opacity: 0, scale: 0.96 }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-t-[28px] sm:rounded-[28px] bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-tone)] shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 border-b border-[var(--border-tone)] flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base sm:text-lg font-bold flex items-center gap-2">
                    <Palette className="w-5 h-5 text-[var(--brand)] dark:text-[var(--accent)]" />
                    <span>معرض المصاحف الـ ٨ — اختر تصميم المصحف المفضل لك</span>
                  </h2>
                  <p className="text-xs text-[var(--muted)]">
                    كل مصحف يختلف تماماً في نوع الورق والزخرفة والأسطر الحمراء أو تلوين التجويد والعرض الكامل
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowEditionGallery(false)}
                  className="btn-3d-surface w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {/* Reciter & Font quick controls right inside gallery */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[var(--surface-alt)] p-3.5 rounded-2xl border border-[var(--border-tone)]">
                  <div className="flex items-center gap-2">
                    <Headphones className="w-4 h-4 text-[var(--brand)] shrink-0" />
                    <select
                      value={config.selectedReciterId}
                      onChange={(e) => onChangeReciter(e.target.value)}
                      className="flex-1 bg-[var(--surface)] border border-[var(--border-tone)] rounded-xl px-3 py-2 text-xs font-bold"
                    >
                      {TOP_RECITERS.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">حجم الخط:</span>
                    <div className="flex items-center gap-1">
                      {(['sm', 'md', 'lg', 'xl'] as const).map((sz, idx) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => onSetFontSize(sz)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                            progress.mushafFontSize === sz ? 'btn-3d-brand' : 'btn-3d-surface'
                          }`}
                        >
                          {['صغير', 'وسط', 'كبير', 'كبير جداً'][idx]}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {MUSHAF_EDITION_PRESETS.map((ed) => {
                    const active = config.appearance.mushafView === ed.id;
                    return (
                      <button
                        key={ed.id}
                        type="button"
                        onClick={() => {
                          onUpdateAppearance({
                            mushafView: ed.id,
                            ornament: ed.ornament,
                          });
                          setShowEditionGallery(false);
                        }}
                        className={`rounded-2xl border-2 p-3 text-right flex flex-col justify-between gap-2.5 cursor-pointer transition-all hover:-translate-y-0.5 ${
                          active
                            ? 'ring-2 ring-offset-2 ring-[var(--brand)] border-[var(--brand)] shadow-lg'
                            : 'border-[var(--border-tone)] hover:border-[var(--brand)]/60'
                        }`}
                      >
                        {/* Live Miniature Mushaf Page Illustration */}
                        <div
                          className="w-full h-28 rounded-xl border-2 p-2.5 flex flex-col justify-between relative overflow-hidden"
                          style={{
                            backgroundColor: ed.paperBg,
                            borderColor: ed.isBorderless ? '#CBD5E1' : ed.borderHex,
                            color: ed.textInk,
                            backgroundImage: ed.hasCrimsonLines
                              ? 'repeating-linear-gradient(to bottom, transparent 0px, transparent 16px, rgba(185,28,28,0.22) 17px, rgba(185,28,28,0.22) 18px)'
                              : undefined,
                          }}
                        >
                          <div
                            className="h-1.5 w-full rounded-full"
                            style={{ backgroundColor: ed.accentHex }}
                          />
                          <div className="text-center font-amiri text-sm font-bold leading-relaxed">
                            {ed.hasTajweed ? (
                              <>
                                <span>بِسْمِ </span>
                                <span style={{ color: '#059669' }}>ٱللَّهِ </span>
                                <span style={{ color: '#C81E3A' }}>ٱلرَّحْمَٰنِ </span>
                                <span style={{ color: '#1D4ED8' }}>ٱلرَّحِيمِ</span>
                              </>
                            ) : ed.id === 'cards' ? (
                              <span className="block bg-white text-slate-900 rounded border border-slate-200 px-1.5 py-1 text-xs">
                                ﴿١﴾ + التفسير الميسّر
                              </span>
                            ) : (
                              <span>
                                ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ{' '}
                                <span style={{ color: ed.accentHex }}>﴿٢﴾</span>
                              </span>
                            )}
                          </div>
                          <div className="flex items-center justify-between text-[9px] font-bold opacity-80">
                            <span style={{ color: ed.accentHex }}>{ed.badge}</span>
                            <span>ص ١</span>
                          </div>
                        </div>

                        <div>
                          <div className="text-xs font-bold flex items-center justify-between gap-1">
                            <span>{ed.name}</span>
                            {active && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                          </div>
                          <p className="text-[11px] text-[var(--muted)] leading-relaxed mt-0.5">
                            {ed.subtitle}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== ANIMATED LONG-PRESS EXPLANATION SHEET ==================== */}
      <AnimatePresence>
        {popupEntry && popupWisdom && (
          <motion.div
            key="mushaf-popup-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-md p-0 sm:p-4"
            onClick={() => setPopupAyahKey(null)}
            role="dialog"
            aria-modal="true"
            aria-label="الشرح الكامل للآية والحكمة والقصة المشابهة"
          >
            <motion.div
              key={`popup-sheet-${popupEntry.surah.n}:${popupEntry.ayah.n}`}
              initial={{ y: 56, opacity: 0, scale: 0.96 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 56, opacity: 0, scale: 0.96 }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-t-[28px] sm:rounded-[28px] bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-tone)] shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 pt-3 pb-4 border-b border-[var(--border-tone)] bg-[var(--surface)] space-y-3 shrink-0">
                <div className="w-12 h-1.5 rounded-full bg-[var(--border-tone)] mx-auto sm:hidden" />
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => stepPopupAyah(-1)}
                    aria-label="الآية السابقة"
                    className="btn-3d-surface w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  <div className="text-center">
                    <div className="text-sm sm:text-base font-bold" style={{ color: activeEdition.accentHex }}>
                      {popupEntry.surah.name} · الآية {toArabicIndic(popupEntry.ayah.n)}
                    </div>
                    <div className="text-[11px] text-[var(--muted)]">
                      الجزء {toArabicIndic(popupEntry.ayah.j)} · صفحة {toArabicIndic(popupEntry.ayah.p)}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => stepPopupAyah(1)}
                      aria-label="الآية التالية"
                      className="btn-3d-surface w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPopupAyahKey(null)}
                      aria-label="إغلاق الشرح"
                      className="btn-3d-surface w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1.5 bg-[var(--surface-alt)] p-1 rounded-2xl border border-[var(--border-tone)]">
                  {(
                    [
                      { id: 'wisdom', label: 'القصة والشرح' },
                      { id: 'muyassar', label: 'الميسّر' },
                      { id: 'jalalayn', label: 'الجلالين' },
                      { id: 'scholars', label: 'الكلمات والعلماء' },
                    ] as Array<{ id: PopupTab; label: string }>
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPopupTab(t.id)}
                      className={`py-2 px-1 rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
                        popupTab === t.id
                          ? 'bg-[var(--surface)] text-[var(--brand)] dark:text-[var(--accent)] shadow-xs'
                          : 'text-[var(--muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
                <div
                  className={`p-5 rounded-2xl text-center text-white shadow-md ${fontCls} text-2xl sm:text-3xl leading-[2.2]`}
                  style={{
                    background:
                      'linear-gradient(135deg, var(--hero-from) 0%, var(--hero-via) 55%, var(--hero-to) 100%)',
                  }}
                >
                  ﴿ {popupEntry.ayah.t} ﴾
                </div>

                {popupTab === 'wisdom' && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--brand)] dark:text-[var(--accent)]">
                      <Sparkles className="w-4 h-4" />
                      <span>
                        {popupWisdom.lifeStateTag} · {popupWisdom.title}
                      </span>
                    </div>

                    <div className="rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-tone)] p-4 sm:p-5 space-y-2">
                      <div className="text-xs font-bold text-[var(--accent)]">
                        القصة المشابهة وتقريب المعنى:
                      </div>
                      <p className="text-sm leading-loose whitespace-pre-line">
                        {popupWisdom.similarStory}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-tone)] p-4 sm:p-5 space-y-2">
                      <div className="text-xs font-bold text-[var(--brand)] dark:text-[var(--accent)]">
                        الشرح الجميل (كيف تحل الآية واقعنا وتغنينا عن نصائح البشر):
                      </div>
                      <p className="text-sm leading-loose whitespace-pre-line">
                        {popupWisdom.beautifulExplanation}
                      </p>
                    </div>
                  </div>
                )}

                {popupTab === 'muyassar' && (
                  <div className="rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-tone)] p-5 space-y-2">
                    <div className="text-xs font-bold" style={{ color: activeEdition.accentHex }}>
                      التفسير الميسّر (مجمع الملك فهد لطباعة المصحف الشريف)
                    </div>
                    <p className="text-sm sm:text-base leading-loose">
                      {tafsir?.[`${popupEntry.surah.n}:${popupEntry.ayah.n}`] ||
                        'التفسير الميسّر لهذه الآية غير متاح حالياً.'}
                    </p>
                  </div>
                )}

                {popupTab === 'jalalayn' && (
                  <div className="rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-tone)] p-5 space-y-2">
                    <div className="text-xs font-bold text-[var(--brand)] dark:text-[var(--accent)]">
                      تفسير الجلالين
                    </div>
                    <p className="text-sm sm:text-base leading-loose">
                      {jalalayn?.[`${popupEntry.surah.n}:${popupEntry.ayah.n}`] ||
                        'تفسير الجلالين لهذه الآية غير متاح حالياً.'}
                    </p>
                  </div>
                )}

                {popupTab === 'scholars' && (
                  <div className="space-y-4">
                    <div className="rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-tone)] p-5 space-y-2">
                      <div className="text-xs font-bold text-[var(--brand)] dark:text-[var(--accent)]">
                        لطائف الكلمات والربط بالحياة:
                      </div>
                      <p className="text-sm leading-loose">{popupWisdom.wordPearls}</p>
                      <p className="text-xs text-[var(--muted)] leading-relaxed">
                        {popupWisdom.lifeConnection}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-tone)] p-5 space-y-2">
                      <div className="text-xs font-bold text-[var(--accent)]">
                        {popupWisdom.scholarSource}
                      </div>
                      <p className="text-sm leading-loose">{popupWisdom.scholarTouch}</p>
                    </div>

                    <div className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 p-5 space-y-1.5">
                      <div className="text-xs font-bold text-amber-900 dark:text-amber-300">
                        خطوة عملية لحياتك اليوم:
                      </div>
                      <p className="text-sm leading-relaxed">{popupWisdom.practicalStep}</p>
                    </div>

                    {popupMatchedStory && (
                      <button
                        type="button"
                        onClick={() => {
                          setPopupAyahKey(null);
                          onOpenStory(popupMatchedStory);
                        }}
                        className="btn-3d-accent w-full min-h-[44px] rounded-2xl text-xs font-bold cursor-pointer"
                      >
                        افتح بطاقة التدبر الكاملة ←
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="px-4 py-3.5 border-t border-[var(--border-tone)] bg-[var(--surface)] flex flex-wrap items-center justify-around gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onPlayAyah(popupEntry.surah.n, popupEntry.ayah.n, popupEntry.surah.name, true)
                  }
                  className="btn-3d-crimson px-3.5 py-2 rounded-2xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>استماع بالتتبع</span>
                </button>

                <button
                  type="button"
                  onClick={() => onPlaySurah(popupEntry.surah.n, popupEntry.surah.name)}
                  className="btn-3d-brand px-3.5 py-2 rounded-2xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Headphones className="w-3.5 h-3.5" />
                  <span>السورة كاملة</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleCopyAyah(
                      popupEntry.surah.name,
                      popupEntry.ayah.n,
                      popupEntry.ayah.t,
                      `popup-${popupEntry.surah.n}:${popupEntry.ayah.n}`
                    )
                  }
                  className="btn-3d-surface px-3 py-2 rounded-2xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>
                    {copiedKey === `popup-${popupEntry.surah.n}:${popupEntry.ayah.n}`
                      ? 'نُسخت'
                      : 'نسخ'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleShareAyah(popupEntry.surah.name, popupEntry.ayah.n, popupEntry.ayah.t)
                  }
                  className="btn-3d-surface px-3 py-2 rounded-2xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>مشاركة</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onSetBookmark({
                      surah: popupEntry.surah.n,
                      ayah: popupEntry.ayah.n,
                      page: popupEntry.ayah.p,
                      surahName: popupEntry.surah.name,
                    });
                    setPageToast(
                      `تم حفظ موضع التوقف: ${popupEntry.surah.name} (آية ${toArabicIndic(popupEntry.ayah.n)})`
                    );
                    setTimeout(() => setPageToast(null), 2500);
                  }}
                  className="btn-3d-surface px-3 py-2 rounded-2xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>توقف</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== FAST QUICK INDEX DRAWER (فهرس سريع) ==================== */}
      <AnimatePresence>
        {showIndexDrawer && (
          <motion.div
            key="index-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4"
            onClick={() => setShowIndexDrawer(false)}
          >
            <motion.div
              key="index-panel"
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              className="w-full max-w-2xl max-h-[87vh] flex flex-col rounded-3xl bg-[var(--surface)] border border-[var(--border-tone)] shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-5 border-b border-[var(--border-tone)] flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5" style={{ color: activeEdition.accentHex }} />
                  <h2 className="text-base font-bold">فهرس المصحف السريع (١١٤ سورة · ٣٠ جزءاً · ٦٠ حزباً)</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIndexDrawer(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-[var(--surface-alt)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 border-b border-[var(--border-tone)] space-y-3">
                {progress.bookmark && (
                  <button
                    type="button"
                    onClick={() => {
                      navigateToPage(progress.bookmark!.page);
                      setSelectedAyahKey(`${progress.bookmark!.surah}:${progress.bookmark!.ayah}`);
                      setShowIndexDrawer(false);
                    }}
                    className="w-full p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 flex items-center justify-between text-xs font-bold cursor-pointer"
                  >
                    <span className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
                      <Bookmark className="w-4 h-4 fill-current" />
                      <span>
                        علامة التوقف: {progress.bookmark.surahName} · آية{' '}
                        {toArabicIndic(progress.bookmark.ayah)}
                      </span>
                    </span>
                    <span className="text-[var(--brand)] dark:text-[var(--accent)]">
                      صفحة {toArabicIndic(progress.bookmark.page)} ←
                    </span>
                  </button>
                )}

                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: 'surahs', label: 'السور (١١٤)' },
                      { id: 'juz', label: 'الأجزاء (٣٠)' },
                      { id: 'hizb', label: 'الأحزاب (٦٠)' },
                      { id: 'page', label: 'برقم الصفحة' },
                    ] as Array<{ id: IndexTab; label: string }>
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setIndexTab(t.id)}
                      className={`py-2 rounded-xl text-[11px] sm:text-xs font-bold cursor-pointer ${
                        indexTab === t.id ? 'btn-3d-brand' : 'btn-3d-surface'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {indexTab === 'surahs' && (
                  <input
                    type="text"
                    value={surahFilter}
                    onChange={(e) => setSurahFilter(e.target.value)}
                    placeholder="ابحث باسم السورة أو رقمها (مثلاً: الكهف، يس، 18)..."
                    className="w-full px-4 py-2.5 text-xs rounded-xl bg-[var(--surface-alt)] border border-[var(--border-tone)]"
                  />
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-4">
                {indexTab === 'surahs' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {filteredSurahs.map((s) => {
                      const startPage = s.ayahs[0]?.p || 1;
                      return (
                        <div
                          key={s.n}
                          className="p-3.5 rounded-xl bg-[var(--surface-alt)] border border-[var(--border-tone)] flex items-center justify-between gap-2"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              navigateToPage(startPage);
                              setShowIndexDrawer(false);
                            }}
                            className="text-right flex-1 min-w-0 cursor-pointer"
                          >
                            <div className="text-sm font-bold truncate">
                              {toArabicIndic(s.n)}. {s.name}
                            </div>
                            <div className="text-[11px] text-[var(--muted)]">
                              {s.rev} · {toArabicIndic(s.ayahs.length)} آية · ص {toArabicIndic(startPage)}
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onPlaySurah(s.n, s.name);
                              setShowIndexDrawer(false);
                            }}
                            aria-label={`استماع لـ ${s.name}`}
                            className="btn-3d-crimson p-2 rounded-xl shrink-0 cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {indexTab === 'juz' && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {Array.from({ length: 30 }, (_, idx) => idx + 1).map((j) => {
                      const info = juzStartPages[j];
                      return (
                        <button
                          key={j}
                          type="button"
                          onClick={() => {
                            if (info) navigateToPage(info.page);
                            setShowIndexDrawer(false);
                          }}
                          className="btn-3d-surface p-3.5 rounded-xl text-right space-y-1 cursor-pointer"
                        >
                          <div className="text-sm font-bold" style={{ color: activeEdition.accentHex }}>
                            الجزء {toArabicIndic(j)}
                          </div>
                          {info && (
                            <div className="text-[11px] text-[var(--muted)] truncate">
                              {info.surahName} · ص {toArabicIndic(info.page)}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {indexTab === 'hizb' && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {Array.from({ length: 60 }, (_, idx) => idx + 1).map((h) => {
                      const info = hizbStartPages[h];
                      return (
                        <button
                          key={h}
                          type="button"
                          onClick={() => {
                            if (info) navigateToPage(info.page);
                            setShowIndexDrawer(false);
                          }}
                          className="btn-3d-surface p-3 rounded-xl text-right space-y-0.5 cursor-pointer"
                        >
                          <div className="text-xs font-bold" style={{ color: activeEdition.accentHex }}>
                            الحزب {toArabicIndic(h)}
                          </div>
                          {info && (
                            <div className="text-[10px] text-[var(--muted)] truncate">
                              ص {toArabicIndic(info.page)} · {info.surahName}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {indexTab === 'page' && (
                  <div className="p-4 space-y-4">
                    <div className="text-sm font-bold">انتقل مباشرة إلى أي صفحة (١ – ٦٠٤):</div>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        min={1}
                        max={604}
                        value={jumpPageInput}
                        onChange={(e) => setJumpPageInput(e.target.value)}
                        className="flex-1 px-4 py-3 text-base font-mono font-bold rounded-xl bg-[var(--surface-alt)] border border-[var(--border-tone)]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const p = Number(jumpPageInput);
                          if (p >= 1 && p <= 604) {
                            navigateToPage(p);
                            setShowIndexDrawer(false);
                          }
                        }}
                        className="btn-3d-brand px-6 py-3 rounded-xl text-sm font-bold cursor-pointer"
                      >
                        فتح الصفحة
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
