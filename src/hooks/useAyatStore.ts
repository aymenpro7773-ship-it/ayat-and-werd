import { useCallback, useEffect, useState } from 'react';
import { THEME_CATEGORIES } from '../data/contemplationLibrary';
import { DEFAULT_APPEARANCE } from '../data/reciters';
import type {
  AppearanceConfig,
  NotificationStyleConfig,
  ReadingPosition,
  UserProgress,
  WirdConfig,
} from '../types/ayat';

const PROGRESS_KEY = 'ayat_user_progress_v1';
const CONFIG_KEY = 'ayat_wird_config_v1';

export function getTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const DEFAULT_NOTIFICATION_STYLE: NotificationStyleConfig = {
  shape: 'card',
  size: 'md',
  color: 'emerald',
  font: 'amiri',
  position: 'top-center',
  durationSeconds: 10,
  gentleMode: true,
};

export const DEFAULT_CONFIG: WirdConfig = {
  dailyPagesGoal: 4,
  wirdReminderTime: '06:30',
  wirdReminderEnabled: true,
  wirdAyahNotificationsEnabled: false,
  wirdAyahCursor: { surah: 1, ayah: 1 },
  wirdAyahIntervalMinutes: 30,
  dailyNotificationCount: 20,
  notificationsEnabled: true,
  quietStart: '22:30',
  quietEnd: '05:30',
  preferredCategories: [...THEME_CATEGORIES],
  selectedReciterId: 'alafasy',
  notificationStyle: DEFAULT_NOTIFICATION_STYLE,
  appearance: DEFAULT_APPEARANCE,
};

export const DEFAULT_PROGRESS: UserProgress = {
  points: 0,
  streakDays: 1,
  lastActiveDay: getTodayKey(),
  lastRead: {
    surah: 1,
    ayah: 1,
    page: 1,
    surahName: 'سُورَةُ ٱلْفَاتِحَةِ',
    updatedAt: new Date().toISOString(),
  },
  bookmark: null,
  todayDay: getTodayKey(),
  todayWirdPages: [],
  todayFreePages: [],
  todayAyahsCount: 0,
  totalPagesRead: 0,
  totalAyahsRead: 0,
  totalWirdCompletedDays: 0,
  quizzesCompleted: 0,
  hifzTestsPassed: 0,
  reflectedIds: [],
  favoriteIds: [],
  pointsLog: [],
  mushafFontSize: 'lg',
  readingMode: 'wird',
};

const VALID_MUSHAF_VIEWS = new Set([
  'mushaf_crimson',
  'mushaf_cream',
  'mushaf_lapis',
  'mushaf_tajweed',
  'mushaf_gold',
  'mushaf_night',
  'mushaf_wide',
  'cards',
]);

function loadConfig(): WirdConfig {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<WirdConfig>;
    const rawApp = (parsed.appearance || {}) as Partial<AppearanceConfig>;
    const rawViewStr = rawApp.mushafView as string | undefined;
    let migratedView: AppearanceConfig['mushafView'] = DEFAULT_APPEARANCE.mushafView;
    if (rawViewStr && VALID_MUSHAF_VIEWS.has(rawViewStr)) {
      migratedView = rawViewStr as AppearanceConfig['mushafView'];
    } else if (rawViewStr === 'focused') {
      migratedView = 'mushaf_wide';
    }
    return {
      ...DEFAULT_CONFIG,
      ...parsed,
      wirdAyahCursor: parsed.wirdAyahCursor?.surah ? parsed.wirdAyahCursor : DEFAULT_CONFIG.wirdAyahCursor,
      notificationStyle: {
        ...DEFAULT_NOTIFICATION_STYLE,
        ...(parsed.notificationStyle || {}),
      },
      appearance: {
        ...DEFAULT_APPEARANCE,
        ...rawApp,
        mushafView: migratedView,
        showInlineTafsir:
          typeof rawApp.showInlineTafsir === 'boolean'
            ? rawApp.showInlineTafsir
            : DEFAULT_APPEARANCE.showInlineTafsir,
      },
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

function loadProgress(): UserProgress {
  const today = getTodayKey();
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = { ...DEFAULT_PROGRESS, ...JSON.parse(raw) } as UserProgress;
    if (parsed.todayDay !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
      const wasActiveYesterday = parsed.lastActiveDay === yKey;
      return {
        ...parsed,
        todayDay: today,
        todayWirdPages: [],
        todayFreePages: [],
        todayAyahsCount: 0,
        streakDays: wasActiveYesterday ? parsed.streakDays : Math.max(1, parsed.streakDays),
      };
    }
    return parsed;
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function useAyatStore() {
  const [config, setConfig] = useState<WirdConfig>(loadConfig);
  const [progress, setProgress] = useState<UserProgress>(loadProgress);

  useEffect(() => {
    try {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
    } catch {
      // ignore
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      // ignore
    }
  }, [progress]);

  const updateConfig = useCallback((patch: Partial<WirdConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateNotificationStyle = useCallback((patch: Partial<NotificationStyleConfig>) => {
    setConfig((prev) => ({
      ...prev,
      notificationStyle: { ...prev.notificationStyle, ...patch },
    }));
  }, []);

  const updateAppearance = useCallback((patch: Partial<AppearanceConfig>) => {
    setConfig((prev) => ({
      ...prev,
      appearance: { ...prev.appearance, ...patch },
    }));
  }, []);

  const saveReadingPosition = useCallback((pos: Omit<ReadingPosition, 'updatedAt'>) => {
    setProgress((prev) => ({
      ...prev,
      lastRead: {
        ...pos,
        updatedAt: new Date().toISOString(),
      },
    }));
  }, []);

  const setBookmark = useCallback((pos: Omit<ReadingPosition, 'updatedAt'>) => {
    setProgress((prev) => ({
      ...prev,
      bookmark: {
        ...pos,
        updatedAt: new Date().toISOString(),
      },
    }));
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    setProgress((prev) => {
      const exists = prev.favoriteIds.includes(id);
      return {
        ...prev,
        favoriteIds: exists
          ? prev.favoriteIds.filter((item) => item !== id)
          : [id, ...prev.favoriteIds],
      };
    });
  }, []);

  const completeContemplation = useCallback((id: string, title: string) => {
    const today = getTodayKey();
    setProgress((prev) => {
      const alreadyReflected = prev.reflectedIds.includes(id);
      if (alreadyReflected) return prev;
      const earned = 15;
      const isNewActiveDay = prev.lastActiveDay !== today;
      return {
        ...prev,
        points: prev.points + earned,
        lastActiveDay: today,
        streakDays: isNewActiveDay ? prev.streakDays + 1 : prev.streakDays,
        reflectedIds: [id, ...prev.reflectedIds],
        pointsLog: [
          {
            id: `tad-${id}-${Date.now()}`,
            date: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }),
            label: `تدبّر: ${title}`,
            points: earned,
            mode: 'tadabbur' as const,
          },
          ...prev.pointsLog,
        ].slice(0, 40),
      };
    });
  }, []);

  const awardQuizPoints = useCallback((points: number, label: string, isHifz = false) => {
    if (points <= 0) return;
    const today = getTodayKey();
    setProgress((prev) => {
      const isNewActiveDay = prev.lastActiveDay !== today;
      return {
        ...prev,
        points: prev.points + points,
        lastActiveDay: today,
        streakDays: isNewActiveDay ? prev.streakDays + 1 : prev.streakDays,
        quizzesCompleted: prev.quizzesCompleted + (isHifz ? 0 : 1),
        hifzTestsPassed: prev.hifzTestsPassed + (isHifz ? 1 : 0),
        pointsLog: [
          {
            id: `quiz-${Date.now()}`,
            date: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }),
            label,
            points,
            mode: 'quiz' as const,
          },
          ...prev.pointsLog,
        ].slice(0, 40),
      };
    });
  }, []);

  const completeMushafPage = useCallback(
    (page: number, ayahsOnPage: number, mode: 'wird' | 'free') => {
      const today = getTodayKey();
      let awardedPoints = 0;
      let completedGoalNow = false;

      setProgress((prev) => {
        const currentWirdPages = prev.todayDay === today ? prev.todayWirdPages : [];
        const currentFreePages = prev.todayDay === today ? prev.todayFreePages : [];

        const alreadyInWird = currentWirdPages.includes(page);
        const alreadyInFree = currentFreePages.includes(page);

        if ((mode === 'wird' && alreadyInWird) || (mode === 'free' && alreadyInFree)) {
          return prev;
        }

        const nextWirdPages =
          mode === 'wird' ? [...currentWirdPages, page] : currentWirdPages;
        const nextFreePages =
          mode === 'free' ? [...currentFreePages, page] : currentFreePages;

        const basePagePoints = 25 + ayahsOnPage;
        const reachedGoalNow =
          mode === 'wird' &&
          currentWirdPages.length < config.dailyPagesGoal &&
          nextWirdPages.length >= config.dailyPagesGoal;

        const bonus = reachedGoalNow ? 50 : 0;
        awardedPoints = basePagePoints + bonus;
        completedGoalNow = reachedGoalNow;

        const isNewActiveDay = prev.lastActiveDay !== today;
        const timeStr = new Date().toLocaleTimeString('ar-SA', {
          hour: '2-digit',
          minute: '2-digit',
        });

        const logs = [
          {
            id: `page-${page}-${mode}-${Date.now()}`,
            date: timeStr,
            label:
              mode === 'wird'
                ? `صفحة ${page} (الورد اليومي · ${ayahsOnPage} آية)`
                : `صفحة ${page} (قراءة حرة بلا ورد · ${ayahsOnPage} آية)`,
            points: basePagePoints,
            mode,
          },
          ...prev.pointsLog,
        ];

        if (reachedGoalNow) {
          logs.unshift({
            id: `wird-bonus-${today}`,
            date: timeStr,
            label: `مكافأة إتمام الورد اليومي (${config.dailyPagesGoal} صفحات)`,
            points: 50,
            mode: 'wird',
          });
        }

        return {
          ...prev,
          points: prev.points + awardedPoints,
          streakDays: isNewActiveDay ? prev.streakDays + 1 : prev.streakDays,
          lastActiveDay: today,
          todayDay: today,
          todayWirdPages: nextWirdPages,
          todayFreePages: nextFreePages,
          todayAyahsCount: (prev.todayDay === today ? prev.todayAyahsCount : 0) + ayahsOnPage,
          totalPagesRead: prev.totalPagesRead + 1,
          totalAyahsRead: prev.totalAyahsRead + ayahsOnPage,
          totalWirdCompletedDays: prev.totalWirdCompletedDays + (reachedGoalNow ? 1 : 0),
          pointsLog: logs.slice(0, 40),
        };
      });

      return { awardedPoints, completedGoalNow };
    },
    [config.dailyPagesGoal]
  );

  const setMushafFontSize = useCallback((size: UserProgress['mushafFontSize']) => {
    setProgress((prev) => ({ ...prev, mushafFontSize: size }));
  }, []);

  const setReadingMode = useCallback((mode: 'wird' | 'free') => {
    setProgress((prev) => ({ ...prev, readingMode: mode }));
  }, []);

  return {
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
  };
}
