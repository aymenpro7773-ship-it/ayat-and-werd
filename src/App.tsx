import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookMarked,
  BookOpen,
  Download,
  Mic,
  Settings,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import { ApkBuilderView } from './components/ApkBuilderView';
import { ActiveAudioTrack, AudioPlayerBar } from './components/AudioPlayerBar';
import { CustomNotificationBanner } from './components/CustomNotificationBanner';
import { LibraryMode, LibraryView } from './components/LibraryView';
import { MushafView } from './components/MushafView';
import { QuizzesAndHifzView } from './components/QuizzesAndHifzView';
import { StoryModal } from './components/StoryModal';
import { TodayFeedView } from './components/TodayFeedView';
import { UnifiedSettingsModal } from './components/UnifiedSettingsModal';
import { WirdPointsView } from './components/WirdPointsView';
import {
  ALL_CONTEMPLATION_ITEMS,
  buildDailyNotificationSchedule,
  isMinuteInQuietHours,
} from './data/contemplationLibrary';
import { THEME_PRESETS } from './data/reciters';
import { useAyatStore } from './hooks/useAyatStore';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import { toArabicIndic, useQuranData } from './hooks/useQuranData';
import type { AppTab, ContemplationItem, SettingsSectionId } from './types/ayat';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [libraryInitialMode, setLibraryInitialMode] = useState<LibraryMode | null>(null);
  const [activeStory, setActiveStory] = useState<ContemplationItem | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsSection, setSettingsSection] = useState<SettingsSectionId>('appearance');

  const [mushafTarget, setMushafTarget] = useState<{
    surah: number;
    ayah: number;
    page?: number;
  } | null>(null);
  const [liveToast, setLiveToast] = useState<ContemplationItem | null>(null);
  const [wirdBannerVisible, setWirdBannerVisible] = useState(false);
  const [audioTrack, setAudioTrack] = useState<ActiveAudioTrack | null>(null);

  const {
    config,
    progress,
    updateConfig,
    updateNotificationStyle,
    updateAppearance,
    saveReadingPosition,
    setBookmark,
    toggleFavorite,
    completeContemplation,
    awardQuizPoints,
    completeMushafPage,
    setMushafFontSize,
    setReadingMode,
  } = useAyatStore();

  const { surahs, tafsir, jalalayn, pagesIndex, juzStartPages, loading, error } = useQuranData();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isOnline = useOnlineStatus();

  const openSettingsAt = useCallback((section: SettingsSectionId) => {
    setSettingsSection(section);
    setSettingsOpen(true);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const preset = THEME_PRESETS.find((t) => t.id === config.appearance.themeId) || THEME_PRESETS[0];
    root.setAttribute('data-theme', preset.id);
    if (preset.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [config.appearance.themeId]);

  const fireBrowserNotification = (title: string, body: string, onClickItem?: ContemplationItem) => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        const n = new Notification(title, {
          body,
          icon: '/pwa-192x192.png',
          dir: 'rtl',
          lang: 'ar',
        });
        n.onclick = () => {
          window.focus();
          if (onClickItem) {
            setActiveStory(onClickItem);
          } else {
            setActiveTab('mushaf');
          }
          n.close();
        };
      } catch {
        // ignore
      }
    }
  };

  // Silently prefetch Hadith offline datasets so all 6 libraries are warm in Cache Storage immediately
  useEffect(() => {
    const timer = window.setTimeout(() => {
      ['/data/hadith-nawawi.json', '/data/hadith-qudsi.json', '/data/hadith-bukhari.json'].forEach(
        (url) => {
          fetch(url).catch(() => {});
        }
      );
    }, 2500);
    return () => window.clearTimeout(timer);
  }, []);

  const buildSequentialWirdContemplation = useCallback(
    (sNum: number, aNum: number): { item: ContemplationItem; nextCursor: { surah: number; ayah: number } } | null => {
      if (!surahs || surahs.length === 0) return null;
      let curS = surahs.find((s) => s.n === sNum) || surahs[0];
      let curA = curS.ayahs.find((a) => a.n === aNum) || curS.ayahs[0];
      if (!curA) return null;

      let nextSurah = curS.n;
      let nextAyah = curA.n + 1;
      if (nextAyah > curS.ayahs.length) {
        nextSurah = curS.n < 114 ? curS.n + 1 : 1;
        nextAyah = 1;
      }

      const key = `${curS.n}:${curA.n}`;
      const mText = tafsir?.[key] || 'تدبّر هذه الآية من وردك اليومي وتأمّل هدايتها في يومك.';
      const item: ContemplationItem = {
        id: `wird-seq-${curS.n}-${curA.n}`,
        surahNumber: curS.n,
        surahName: curS.name,
        ayahNumber: curA.n,
        globalAyah: curA.g,
        quranText: curA.t,
        category: 'القلوب والتزكية',
        storyTitle: `وردك المتتابع · ${curS.name} (آية ${toArabicIndic(curA.n)})`,
        storyHook: `هذه الآية هي التالية مباشرة في وردك بعد موضع وقوفك (صفحة ${toArabicIndic(curA.p)}). اقرأها وتدبّر معناها لتواصل ختمتك دون انقطاع.`,
        simplifiedTafsir: mText,
        scholarQuote: '«من داوم على قراءة آيات وردِه آيةً بعد آيةٍ نال بركة الاتصال بالقرآن طوال يومه.»',
        scholarName: 'من فوائد أهل القرآن',
        practicalAction: `افتح المصحف على صفحة ${toArabicIndic(curA.p)} لإكمال القراءة، أو استمع إلى تلاوتها الآن.`,
        readSeconds: 30,
      };
      return { item, nextCursor: { surah: nextSurah, ayah: nextAyah } };
    },
    [surahs, tafsir]
  );

  const handleTriggerSequentialWirdAyah = useCallback(() => {
    const built = buildSequentialWirdContemplation(
      config.wirdAyahCursor.surah,
      config.wirdAyahCursor.ayah
    );
    if (!built) return;
    setLiveToast(built.item);
    updateConfig({ wirdAyahCursor: built.nextCursor });
    fireBrowserNotification(
      `وردك آية بعد آية · ${built.item.surahName}`,
      `﴿${built.item.quranText}﴾`,
      built.item
    );
  }, [buildSequentialWirdContemplation, config.wirdAyahCursor, updateConfig]);

  useEffect(() => {
    const checkReminders = () => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const minuteOfDay = now.getHours() * 60 + now.getMinutes();

      if (
        config.wirdReminderEnabled &&
        hhmm === config.wirdReminderTime &&
        progress.todayWirdPages.length < config.dailyPagesGoal
      ) {
        setWirdBannerVisible(true);
        fireBrowserNotification(
          'موعد وردك اليومي من القرآن الكريم',
          `تبقّى لك ${config.dailyPagesGoal - progress.todayWirdPages.length} صفحات لإتمام ورد اليوم من ${progress.lastRead.surahName}.`
        );
      }

      if (
        config.notificationsEnabled &&
        !isMinuteInQuietHours(minuteOfDay, config.quietStart, config.quietEnd)
      ) {
        const slots = buildDailyNotificationSchedule(config, now);
        const match = slots.find(
          (s) => s.hour24 === now.getHours() && s.minute === now.getMinutes()
        );
        if (match) {
          setLiveToast(match.item);
          fireBrowserNotification(
            `${match.item.surahName} · آية ${toArabicIndic(match.item.ayahNumber)}`,
            `${match.item.storyTitle} — اضغط للتدبر`,
            match.item
          );
        }
      }
      if (
        config.wirdAyahNotificationsEnabled &&
        !isMinuteInQuietHours(minuteOfDay, config.quietStart, config.quietEnd) &&
        minuteOfDay % Math.max(15, config.wirdAyahIntervalMinutes) === 0
      ) {
        handleTriggerSequentialWirdAyah();
      }
    };

    const timer = window.setInterval(checkReminders, 45000);
    return () => window.clearInterval(timer);
  }, [config, progress.todayWirdPages.length, progress.lastRead.surahName, handleTriggerSequentialWirdAyah]);

  const handleTriggerLiveNotification = (item: ContemplationItem) => {
    setLiveToast(item);
    fireBrowserNotification(
      `تدبّر في لحظة · ${item.surahName}`,
      `«${item.quranText}» — ${item.storyTitle}`,
      item
    );
  };

  const handleOpenInMushaf = (surah: number, ayah: number, page?: number) => {
    setMushafTarget({ surah, ayah, page });
    setActiveTab('mushaf');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePlayAyah = useCallback(
    (surahNumber: number, ayahNumber: number, surahName: string, followAlong = false) => {
      setAudioTrack({ type: 'ayah', surahNumber, ayahNumber, surahName, followAlong });
    },
    []
  );

  const handlePlaySurah = useCallback((surahNumber: number, surahName: string) => {
    setAudioTrack({ type: 'surah', surahNumber, surahName, followAlong: false });
  }, []);

  const handleTrackEnded = useCallback(
    (finished: ActiveAudioTrack) => {
      if (finished.type === 'surah') {
        if (finished.surahNumber < 114) {
          const nextS = surahs?.find((s) => s.n === finished.surahNumber + 1);
          setAudioTrack({
            type: 'surah',
            surahNumber: finished.surahNumber + 1,
            surahName: nextS?.name || `سورة رقم ${toArabicIndic(finished.surahNumber + 1)}`,
          });
        }
        return;
      }

      if (finished.followAlong && surahs) {
        const curSurah = surahs.find((s) => s.n === finished.surahNumber);
        const curAyahNum = finished.ayahNumber || 1;
        if (curSurah && curAyahNum < curSurah.ayahs.length) {
          setAudioTrack({
            type: 'ayah',
            surahNumber: curSurah.n,
            ayahNumber: curAyahNum + 1,
            surahName: curSurah.name,
            followAlong: true,
          });
        } else if (finished.surahNumber < 114) {
          const nextSurah = surahs.find((s) => s.n === finished.surahNumber + 1);
          if (nextSurah) {
            setAudioTrack({
              type: 'ayah',
              surahNumber: nextSurah.n,
              ayahNumber: 1,
              surahName: nextSurah.name,
              followAlong: true,
            });
          }
        }
      }
    },
    [surahs]
  );

  const playingAyahInfo = useMemo(() => {
    if (!audioTrack || audioTrack.type !== 'ayah' || !audioTrack.ayahNumber) {
      return { key: null, page: null };
    }
    const key = `${audioTrack.surahNumber}:${audioTrack.ayahNumber}`;
    const s = surahs?.find((x) => x.n === audioTrack.surahNumber);
    const a = s?.ayahs.find((x) => x.n === audioTrack.ayahNumber);
    return { key, page: a?.p || null };
  }, [audioTrack, surahs]);

  const primaryNavItems: Array<{ id: AppTab; label: string; icon: React.ReactNode }> = [
    { id: 'today', label: 'الرئيسية', icon: <Sparkles className="w-5 h-5" /> },
    { id: 'mushaf', label: 'المصحف', icon: <BookOpen className="w-5 h-5" /> },
    { id: 'quizzes', label: 'التسميع والاختبارات', icon: <Mic className="w-5 h-5" /> },
    { id: 'library', label: 'المكتبة والأحاديث', icon: <BookMarked className="w-5 h-5" /> },
    { id: 'wird', label: 'الورد والإنجاز', icon: <Award className="w-5 h-5" /> },
  ];

  const getTabSettingsSection = (tab: AppTab): SettingsSectionId => {
    if (tab === 'mushaf') return 'mushaf';
    if (tab === 'wird') return 'wird';
    if (tab === 'quizzes' || tab === 'library') return 'audio';
    if (tab === 'apk') return 'apk';
    return 'notifications';
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--canvas)] text-[var(--ink)]">
      {/* Top Bar Contract: 3 Clean Zones (Logo · Concise 5 Tabs · Unified Settings + APK/Mushaf CTA) */}
      <header className="sticky top-0 z-30 bg-[var(--surface)]/95 backdrop-blur-md border-b border-[var(--border-tone)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[var(--brand)] dark:text-[var(--accent)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <img src="/icon.svg" alt="شعار آيات" className="w-8 h-8 rounded-xl shadow-xs" />
            <span>آيات</span>
          </button>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[var(--muted)]">
            {primaryNavItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'text-[var(--brand)] dark:text-[var(--accent)] border-[var(--brand)] dark:border-[var(--accent)] font-bold'
                      : 'border-transparent hover:text-[var(--ink)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openSettingsAt(getTabSettingsSection(activeTab))}
              aria-label="الإعدادات"
              title="مركز الإعدادات الموحد"
              className="btn-3d-surface min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Settings className="w-4 h-4 text-[var(--brand)] dark:text-[var(--accent)]" />
              <span className="hidden sm:inline">الإعدادات</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('apk')}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'apk' ? 'btn-3d-crimson' : 'btn-3d-surface'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">APK</span>
            </button>

            {isInstallable && !isInstalled ? (
              <button
                type="button"
                onClick={install}
                className="btn-3d-brand min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                ثبّت التطبيق
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMushafTarget({
                    surah: progress.lastRead.surah,
                    ayah: progress.lastRead.ayah,
                    page: progress.lastRead.page,
                  });
                  setActiveTab('mushaf');
                }}
                className="btn-3d-brand min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                المصحف · ص {toArabicIndic(progress.lastRead.page)}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Daily Wird Reminder Banner */}
      {wirdBannerVisible && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-4">
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-5 py-3.5 flex items-center justify-between gap-4 text-xs">
            <div className="space-y-0.5">
              <div className="font-bold text-amber-950 dark:text-amber-200">
                حان موعد وردك اليومي من القرآن الكريم
              </div>
              <div className="text-amber-800 dark:text-amber-300">
                اقرأ صفحات وردك لتحافظ على سلسلتك وتنال مكافأة +٥٠ نقطة.
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setWirdBannerVisible(false);
                  setReadingMode('wird');
                  setActiveTab('mushaf');
                }}
                className="btn-3d-brand px-4 py-2 rounded-xl font-bold cursor-pointer"
              >
                افتح المصحف
              </button>
              <button
                type="button"
                onClick={() => setWirdBannerVisible(false)}
                className="p-2 text-amber-900 dark:text-amber-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content (Edge-to-edge on Mushaf tab so Mushaf fills screen like a real Quran!) */}
      <main
        className={`flex-1 w-full mx-auto ${
          activeTab === 'mushaf'
            ? 'w-full px-0 py-0'
            : 'max-w-7xl px-3 sm:px-6 py-5 sm:py-6'
        } ${audioTrack ? 'pb-40 md:pb-28' : 'pb-24 md:pb-12'}`}
      >
        {activeTab === 'today' && (
          <TodayFeedView
            config={config}
            progress={progress}
            surahs={surahs}
            onOpenStory={(item) => setActiveStory(item)}
            onPlayAyahItem={(item) =>
              handlePlayAyah(item.surahNumber, item.ayahNumber, item.surahName)
            }
            onPlayAyahDirect={(s, a, name) => handlePlayAyah(s, a, name)}
            onResumeMushaf={() => {
              setMushafTarget({
                surah: progress.lastRead.surah,
                ayah: progress.lastRead.ayah,
                page: progress.lastRead.page,
              });
              setActiveTab('mushaf');
            }}
            onOpenMushafAt={(s, a) => handleOpenInMushaf(s, a)}
            onOpenQuizzes={() => setActiveTab('quizzes')}
            onOpenLifeWisdom={() => {
              setLibraryInitialMode('life_wisdom');
              setActiveTab('library');
            }}
            onOpenHadiths={() => {
              setLibraryInitialMode('hadith');
              setActiveTab('library');
            }}
            onOpenWird={() => setActiveTab('wird')}
            onTriggerLiveNotification={handleTriggerLiveNotification}
            onToggleNotifications={() =>
              updateConfig({ notificationsEnabled: !config.notificationsEnabled })
            }
            onOpenSettings={openSettingsAt}
          />
        )}

        {activeTab === 'mushaf' && (
          <MushafView
            surahs={surahs}
            tafsir={tafsir}
            jalalayn={jalalayn}
            pagesIndex={pagesIndex}
            juzStartPages={juzStartPages}
            loading={loading}
            error={error}
            progress={progress}
            config={config}
            initialTarget={mushafTarget}
            playingAyahKey={playingAyahInfo.key}
            playingAyahPage={playingAyahInfo.page}
            isFollowAlongActive={Boolean(audioTrack?.followAlong)}
            onClearInitialTarget={() => setMushafTarget(null)}
            onSavePosition={saveReadingPosition}
            onSetBookmark={setBookmark}
            onSetFontSize={setMushafFontSize}
            onSetReadingMode={setReadingMode}
            onUpdateAppearance={updateAppearance}
            onChangeReciter={(id) => updateConfig({ selectedReciterId: id })}
            onPlayAyah={handlePlayAyah}
            onPlaySurah={handlePlaySurah}
            onCompletePage={completeMushafPage}
            onOpenStory={(item) => setActiveStory(item)}
            onOpenSettings={openSettingsAt}
          />
        )}

        {activeTab === 'quizzes' && (
          <QuizzesAndHifzView
            surahs={surahs}
            progress={progress}
            quranFont={config.appearance.quranFont}
            onPlayAyah={handlePlayAyah}
            onAwardQuizPoints={awardQuizPoints}
            onOpenSettings={openSettingsAt}
          />
        )}

        {activeTab === 'library' && (
          <LibraryView
            surahs={surahs}
            tafsir={tafsir}
            jalalayn={jalalayn}
            selectedReciterId={config.selectedReciterId}
            quranFont={config.appearance.quranFont}
            reflectedIds={progress.reflectedIds}
            favoriteIds={progress.favoriteIds}
            initialMode={libraryInitialMode}
            onClearInitialMode={() => setLibraryInitialMode(null)}
            onOpenStory={(item) => setActiveStory(item)}
            onToggleFavorite={toggleFavorite}
            onOpenInMushaf={handleOpenInMushaf}
            onPlayAyah={handlePlayAyah}
            onPlaySurah={handlePlaySurah}
            onChangeReciter={(id) => updateConfig({ selectedReciterId: id })}
            onOpenSettings={openSettingsAt}
          />
        )}

        {activeTab === 'wird' && (
          <WirdPointsView
            config={config}
            progress={progress}
            onUpdateConfig={updateConfig}
            onStartReading={(mode) => {
              setReadingMode(mode);
              setMushafTarget({
                surah: progress.lastRead.surah,
                ayah: progress.lastRead.ayah,
                page: progress.lastRead.page,
              });
              setActiveTab('mushaf');
            }}
            onTriggerSequentialWirdAyah={handleTriggerSequentialWirdAyah}
            onOpenSettings={openSettingsAt}
          />
        )}

        {activeTab === 'apk' && (
          <ApkBuilderView
            isInstallable={isInstallable}
            isInstalled={isInstalled}
            isIOS={isIOS}
            onInstallPWA={install}
            onOpenSettings={openSettingsAt}
          />
        )}
      </main>

      {/* Desktop Footer */}
      <footer className="hidden lg:block border-t border-[var(--border-tone)] bg-[var(--surface)]">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between text-xs text-[var(--muted)]">
          <span>
            آيات — تدبّر في لحظة · المصحف الأبيض بالرسم العثماني والتفسيرين والتسميع الصوتي والأحاديث الصحيحة
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => openSettingsAt('appearance')}
              className="hover:text-[var(--ink)] cursor-pointer font-medium"
            >
              مركز الإعدادات
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('quizzes')}
              className="hover:text-[var(--ink)] cursor-pointer font-medium"
            >
              التسميع الصوتي والاختبارات
            </button>
            <button
              type="button"
              onClick={() => {
                setLibraryInitialMode('hadith');
                setActiveTab('library');
              }}
              className="hover:text-[var(--ink)] cursor-pointer font-medium"
            >
              الأحاديث الصحيحة
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('apk')}
              className="hover:text-[var(--ink)] cursor-pointer font-medium"
            >
              ملفات بناء APK
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="التنقل الرئيسي"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--surface)]/96 backdrop-blur-md border-t border-[var(--border-tone)] shadow-lg"
      >
        <div className="grid grid-cols-5 h-16">
          {primaryNavItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer transition-colors ${
                  active
                    ? 'text-[var(--brand)] dark:text-[var(--accent)] font-bold'
                    : 'text-[var(--muted)]'
                }`}
              >
                {item.icon}
                <span className="text-[10px] tracking-tight whitespace-nowrap truncate max-w-full px-1">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Global Top 10 Reciters Audio Player Bar (Auto-Cache + Follow-Along) */}
      <AudioPlayerBar
        track={audioTrack}
        reciterId={config.selectedReciterId}
        onChangeReciter={(id) => updateConfig({ selectedReciterId: id })}
        onChangeTrack={(next) => {
          const s = surahs?.find((x) => x.n === next.surahNumber);
          setAudioTrack({
            ...next,
            surahName: s?.name || next.surahName,
          });
        }}
        onTrackEnded={handleTrackEnded}
        onClose={() => setAudioTrack(null)}
      />

      {/* Customizable Floating Non-Intrusive Notification */}
      <CustomNotificationBanner
        item={liveToast}
        styleConfig={config.notificationStyle}
        onOpenStory={(item) => {
          setActiveStory(item);
          setLiveToast(null);
        }}
        onPlayAyah={(item) => handlePlayAyah(item.surahNumber, item.ayahNumber, item.surahName)}
        onDismiss={() => setLiveToast(null)}
      />

      {/* Offline Indicator */}
      {!isOnline && (
        <div className="fixed bottom-20 md:bottom-5 left-4 z-40 rounded-xl bg-amber-600 text-white px-3.5 py-2 text-xs font-medium shadow-lg flex items-center gap-2">
          <WifiOff className="w-3.5 h-3.5" />
          <span>وضع عدم الاتصال — المصحف والأحاديث والصوتيات المحفوظة متاحة</span>
        </div>
      )}

      {/* UNIFIED SETTINGS CENTER MODAL */}
      <UnifiedSettingsModal
        open={settingsOpen}
        initialSection={settingsSection}
        config={config}
        progress={progress}
        onClose={() => setSettingsOpen(false)}
        onUpdateConfig={updateConfig}
        onUpdateAppearance={updateAppearance}
        onUpdateNotificationStyle={updateNotificationStyle}
        onSetFontSize={setMushafFontSize}
        onOpenApkTab={() => setActiveTab('apk')}
        onTriggerTestNotification={() => {
          if (ALL_CONTEMPLATION_ITEMS[0]) {
            handleTriggerLiveNotification(ALL_CONTEMPLATION_ITEMS[0]);
          }
        }}
      />

      {/* Story Contemplation Modal */}
      <StoryModal
        item={activeStory}
        surahs={surahs}
        tafsir={tafsir}
        jalalayn={jalalayn}
        selectedReciterId={config.selectedReciterId}
        quranFont={config.appearance.quranFont}
        isReflected={activeStory ? progress.reflectedIds.includes(activeStory.id) : false}
        isFavorite={activeStory ? progress.favoriteIds.includes(activeStory.id) : false}
        onClose={() => setActiveStory(null)}
        onComplete={(item) => completeContemplation(item.id, item.storyTitle)}
        onToggleFavorite={toggleFavorite}
        onOpenInMushaf={handleOpenInMushaf}
        onPlayAyah={handlePlayAyah}
        onPlaySurah={handlePlaySurah}
        onChangeReciter={(id) => updateConfig({ selectedReciterId: id })}
      />
    </div>
  );
}
