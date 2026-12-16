export type AppTab = 'today' | 'mushaf' | 'quizzes' | 'library' | 'wird' | 'apk';

export type SettingsSectionId =
  | 'appearance'
  | 'mushaf'
  | 'notifications'
  | 'wird'
  | 'audio'
  | 'apk';

export type ThemeCategory =
  | 'الدنيا والآخرة'
  | 'الصبر والسكينة'
  | 'الرزق والتوكل'
  | 'الدعاء والاستغفار'
  | 'القلوب والتزكية'
  | 'الرحمة والأمل'
  | 'الحكمة والبصيرة'
  | 'الأخلاق والبر';

export type AppThemeId =
  | 'pure_white'
  | 'emerald'
  | 'madinah'
  | 'royal_blue'
  | 'rose_damascus'
  | 'night_emerald'
  | 'obsidian_gold';

export type OrnamentStyle = 'madinah_crimson' | 'andalusi' | 'khatam' | 'minimal' | 'none';
export type MushafViewStyle =
  | 'mushaf_crimson'
  | 'mushaf_cream'
  | 'mushaf_lapis'
  | 'mushaf_tajweed'
  | 'mushaf_gold'
  | 'mushaf_night'
  | 'mushaf_wide'
  | 'cards';
export type QuranFontFamily = 'amiri' | 'scheherazade' | 'modern';

export type NotificationShape = 'card' | 'slim' | 'ornate' | 'floating';
export type NotificationSize = 'sm' | 'md' | 'lg';
export type NotificationColor = 'emerald' | 'ivory' | 'lapis' | 'gold' | 'night';
export type NotificationPosition =
  | 'top-center'
  | 'top-right'
  | 'top-left'
  | 'bottom-center'
  | 'bottom-right'
  | 'bottom-left';

export interface NotificationStyleConfig {
  shape: NotificationShape;
  size: NotificationSize;
  color: NotificationColor;
  font: QuranFontFamily;
  position: NotificationPosition;
  durationSeconds: number; // 6 | 10 | 15 | 0 (manual)
  gentleMode: boolean;
}

export interface AppearanceConfig {
  themeId: AppThemeId;
  ornament: OrnamentStyle;
  mushafView: MushafViewStyle;
  quranFont: QuranFontFamily;
  showInlineTafsir: boolean;
}

export interface ReciterInfo {
  id: string;
  name: string;
  style: string;
  surahServer: string; // ends with /
  everyAyahFolder: string;
}

export interface QuranAyah {
  n: number;
  g: number;
  t: string;
  p: number;
  j: number;
  h: number;
  s: boolean;
}

export interface QuranSurah {
  n: number;
  name: string;
  en: string;
  rev: 'مكية' | 'مدنية';
  ayahs: QuranAyah[];
}

export type TafsirMap = Record<string, string>;

export type HadithCollectionId = 'nawawi' | 'qudsi' | 'bukhari';

export interface HadithEntry {
  n: number;
  text: string;
  sec: string;
  book?: string;
}

export interface HadithDataset {
  title: string;
  sections: Record<string, string>;
  hadiths: HadithEntry[];
}

export interface ContemplationItem {
  id: string;
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  globalAyah: number;
  quranText: string;
  category: ThemeCategory;
  storyTitle: string;
  storyHook: string;
  simplifiedTafsir: string;
  scholarQuote: string;
  scholarName: string;
  practicalAction: string;
  readSeconds: number;
}

export interface ScheduledVerseSlot {
  slotIndex: number;
  timeLabel: string;
  hour24: number;
  minute: number;
  item: ContemplationItem;
  isDelivered: boolean;
}

export interface WirdConfig {
  dailyPagesGoal: number;
  wirdReminderTime: string;
  wirdReminderEnabled: boolean;
  wirdAyahNotificationsEnabled: boolean;
  wirdAyahCursor: { surah: number; ayah: number };
  wirdAyahIntervalMinutes: number;
  dailyNotificationCount: number;
  notificationsEnabled: boolean;
  quietStart: string;
  quietEnd: string;
  preferredCategories: ThemeCategory[];
  selectedReciterId: string;
  notificationStyle: NotificationStyleConfig;
  appearance: AppearanceConfig;
}

export interface ReadingPosition {
  surah: number;
  ayah: number;
  page: number;
  surahName: string;
  updatedAt: string;
}

export interface PointsLogEntry {
  id: string;
  date: string;
  label: string;
  points: number;
  mode: 'wird' | 'free' | 'tadabbur' | 'quiz';
}

export interface UserProgress {
  points: number;
  streakDays: number;
  lastActiveDay: string;
  lastRead: ReadingPosition;
  bookmark: ReadingPosition | null;
  todayDay: string;
  todayWirdPages: number[];
  todayFreePages: number[];
  todayAyahsCount: number;
  totalPagesRead: number;
  totalAyahsRead: number;
  totalWirdCompletedDays: number;
  quizzesCompleted: number;
  hifzTestsPassed: number;
  reflectedIds: string[];
  favoriteIds: string[];
  pointsLog: PointsLogEntry[];
  mushafFontSize: 'sm' | 'md' | 'lg' | 'xl';
  readingMode: 'wird' | 'free';
}
