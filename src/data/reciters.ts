import type {
  AppThemeId,
  AppearanceConfig,
  MushafViewStyle,
  OrnamentStyle,
  QuranFontFamily,
  ReciterInfo,
} from '../types/ayat';

export const TOP_RECITERS: ReciterInfo[] = [
  {
    id: 'alafasy',
    name: 'مشاري راشد العفاسي',
    style: 'حفص عن عاصم · مرتل',
    surahServer: 'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/',
    everyAyahFolder: 'Alafasy_128kbps',
  },
  {
    id: 'husary',
    name: 'محمود خليل الحصري',
    style: 'حفص عن عاصم · المصحف المعلم/المجود',
    surahServer: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r2/',
    everyAyahFolder: 'Husary_128kbps',
  },
  {
    id: 'abdulbasit',
    name: 'عبد الباسط عبد الصمد',
    style: 'حفص عن عاصم · مرتل',
    surahServer: 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/',
    everyAyahFolder: 'Abdul_Basit_Murattal_192kbps',
  },
  {
    id: 'minshawi',
    name: 'محمد صديق المنشاوي',
    style: 'حفص عن عاصم · تسجيل نادر',
    surahServer: 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r4/',
    everyAyahFolder: 'Minshawy_Murattal_128kbps',
  },
  {
    id: 'muaiqly',
    name: 'ماهر المعيقلي',
    style: 'حفص عن عاصم · إمام الحرم المكي',
    surahServer: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r3/',
    everyAyahFolder: 'MaherAlMuaiqly128kbps',
  },
  {
    id: 'shuraim',
    name: 'سعود الشريم',
    style: 'حفص عن عاصم · مرتل',
    surahServer: 'https://cdn.mp3quran.net/audio/saud-shuraim/r1/',
    everyAyahFolder: 'Saood_ash-Shuraym_128kbps',
  },
  {
    id: 'sudais',
    name: 'عبد الرحمن السديس',
    style: 'حفص عن عاصم · مرتل',
    surahServer: 'https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/',
    everyAyahFolder: 'Abdurrahmaan_As-Sudais_192kbps',
  },
  {
    id: 'dosari',
    name: 'ياسر الدوسري',
    style: 'حفص عن عاصم · مرتل',
    surahServer: 'https://cdn.mp3quran.net/audio/yasser-dosari/r1/',
    everyAyahFolder: 'Yasser_Ad-Dussary_128kbps',
  },
  {
    id: 'qatami',
    name: 'ناصر القطامي',
    style: 'حفص عن عاصم · مرتل',
    surahServer: 'https://cdn.mp3quran.net/audio/nasser-qatami/r1/',
    everyAyahFolder: 'Nasser_Alqatami_128kbps',
  },
  {
    id: 'ajamy',
    name: 'أحمد بن علي العجمي',
    style: 'حفص عن عاصم · مرتل',
    surahServer: 'https://cdn.mp3quran.net/audio/ahmad-ajmi/r1/',
    everyAyahFolder: 'Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net',
  },
];

export function pad3(n: number): string {
  return String(n).padStart(3, '0');
}

export function getSurahAudioUrl(reciter: ReciterInfo, surahNumber: number): string {
  return `${reciter.surahServer}${pad3(surahNumber)}.mp3`;
}

export function getAyahAudioUrl(
  reciter: ReciterInfo,
  surahNumber: number,
  ayahNumber: number
): string {
  return `https://everyayah.com/data/${reciter.everyAyahFolder}/${pad3(surahNumber)}${pad3(ayahNumber)}.mp3`;
}

export interface ThemePresetMeta {
  id: AppThemeId;
  name: string;
  subtitle: string;
  isDark: boolean;
  swatchBg: string;
  swatchBrand: string;
  swatchAccent: string;
  swatchGradient: string;
}

export const THEME_PRESETS: ThemePresetMeta[] = [
  {
    id: 'pure_white',
    name: 'الأبيض النقي المشرق',
    subtitle: 'بياض ساطع مع أخضر زمردي ولمسات ذهبية',
    isDark: false,
    swatchBg: '#FFFFFF',
    swatchBrand: '#059669',
    swatchAccent: '#D97706',
    swatchGradient: 'linear-gradient(135deg, #ffffff 0%, #ecfdf5 55%, #fef3c7 100%)',
  },
  {
    id: 'emerald',
    name: 'زمرد الحرم الأخضر',
    subtitle: 'خلفية حريرية خضراء وزخارف قبة الخضراء',
    isDark: false,
    swatchBg: '#EAF4EE',
    swatchBrand: '#064E3B',
    swatchAccent: '#C28E28',
    swatchGradient: 'linear-gradient(135deg, #ecfdf5 0%, #a7f3d0 55%, #d1fae5 100%)',
  },
  {
    id: 'madinah',
    name: 'المصحف العاجي المذهّب',
    subtitle: 'ورق البردي الدافئ وذهب التراث الأصيل',
    isDark: false,
    swatchBg: '#FAF1DD',
    swatchBrand: '#854D0E',
    swatchAccent: '#B45309',
    swatchGradient: 'linear-gradient(135deg, #fffbeb 0%, #fde68a 55%, #f5e1b8 100%)',
  },
  {
    id: 'royal_blue',
    name: 'لازورد السماء',
    subtitle: 'أزرق سماوي ملكي صافي وزخرف أندلسي',
    isDark: false,
    swatchBg: '#EBF3FF',
    swatchBrand: '#1D4ED8',
    swatchAccent: '#0284C7',
    swatchGradient: 'linear-gradient(135deg, #eff6ff 0%, #bfdbfe 55%, #e0f2fe 100%)',
  },
  {
    id: 'rose_damascus',
    name: 'ورد الشام الملكي',
    subtitle: 'عنابي دمشقي فاخر مع عاج دافئ',
    isDark: false,
    swatchBg: '#FDF0F2',
    swatchBrand: '#9F1239',
    swatchAccent: '#B45309',
    swatchGradient: 'linear-gradient(135deg, #fff1f2 0%, #fecdd3 55%, #ffe4e6 100%)',
  },
  {
    id: 'night_emerald',
    name: 'قيام الليل الزمردي',
    subtitle: 'ليلي عميق بزمرد مضيء وذهب مريح للعين',
    isDark: true,
    swatchBg: '#071712',
    swatchBrand: '#10B981',
    swatchAccent: '#F59E0B',
    swatchGradient: 'linear-gradient(135deg, #042f2e 0%, #064e3b 55%, #022c22 100%)',
  },
  {
    id: 'obsidian_gold',
    name: 'حِلْية الكعبة المشرفة',
    subtitle: 'سواد حريري فاحم مع تطريز ذهبي متوهّج',
    isDark: true,
    swatchBg: '#09090D',
    swatchBrand: '#D97706',
    swatchAccent: '#FBBF24',
    swatchGradient: 'linear-gradient(135deg, #18181b 0%, #292524 55%, #451a03 100%)',
  },
];

export interface MushafEditionPreset {
  id: MushafViewStyle;
  name: string;
  subtitle: string;
  badge: string;
  ornament: OrnamentStyle;
  paperBg: string;
  paperSecondaryBg: string;
  textInk: string;
  accentHex: string;
  secondaryHex: string;
  borderHex: string;
  hasCrimsonLines?: boolean;
  hasTajweed?: boolean;
  hasSideRibbon?: boolean;
  isBorderless?: boolean;
}

export const MUSHAF_EDITION_PRESETS: MushafEditionPreset[] = [
  {
    id: 'mushaf_crimson',
    name: 'مصحف الخطوط الحمراء',
    subtitle: 'صفحة بيضاء ناصعة بأسطر مسطّرة بالخطوط الحمراء وفواصل تقليدية أصيلة',
    badge: 'أسطر حمراء',
    ornament: 'madinah_crimson',
    paperBg: '#FFFFFF',
    paperSecondaryBg: '#FFF5F6',
    textInk: '#111111',
    accentHex: '#B91C1C',
    secondaryHex: '#D97706',
    borderHex: '#9E1B32',
    hasCrimsonLines: true,
  },
  {
    id: 'mushaf_cream',
    name: 'مصحف المدينة المذهّب',
    subtitle: 'ورق البردي الدافئ بإطار ذهبي مزخرف وشريط جانبي لاسم الجزء والربع',
    badge: 'المدينة الذهبي',
    ornament: 'andalusi',
    paperBg: '#FBF2DC',
    paperSecondaryBg: '#F4E5BF',
    textInk: '#23190B',
    accentHex: '#92400E',
    secondaryHex: '#C59638',
    borderHex: '#B8862D',
    hasSideRibbon: true,
  },
  {
    id: 'mushaf_lapis',
    name: 'مصحف الحرمين اللازوردي',
    subtitle: 'بياض ناصع بزخارف زرقاء سماوية وفواصل أندلسية ملكية',
    badge: 'أزرق سماوي',
    ornament: 'khatam',
    paperBg: '#FFFFFF',
    paperSecondaryBg: '#EFF6FF',
    textInk: '#0D1B2A',
    accentHex: '#1D4ED8',
    secondaryHex: '#0284C7',
    borderHex: '#2563EB',
    hasSideRibbon: true,
  },
  {
    id: 'mushaf_tajweed',
    name: 'مصحف التجويد الملوّن',
    subtitle: 'صفحة بيضاء واضحة بتلوين أحكام التجويد (المد والغنة والقلقلة والإدغام)',
    badge: 'تجويد ملون',
    ornament: 'andalusi',
    paperBg: '#FFFFFF',
    paperSecondaryBg: '#ECFDF5',
    textInk: '#111827',
    accentHex: '#047857',
    secondaryHex: '#C81E3A',
    borderHex: '#059669',
    hasTajweed: true,
  },
  {
    id: 'mushaf_gold',
    name: 'المصحف الزمردي الأخضر',
    subtitle: 'خلفية خضراء هادئة جداً مع إطارات الحرمين الزمردية المذهّبة',
    badge: 'زمردي',
    ornament: 'andalusi',
    paperBg: '#F4FBF7',
    paperSecondaryBg: '#E1F5EA',
    textInk: '#0A241A',
    accentHex: '#065F46',
    secondaryHex: '#D97706',
    borderHex: '#0D9488',
  },
  {
    id: 'mushaf_night',
    name: 'مصحف قيام الليل',
    subtitle: 'ورق كحلي-زمردي مخملي مريح للعين في الظلام بآيات عاجية وذهب هادئ',
    badge: 'ليلي فاخر',
    ornament: 'minimal',
    paperBg: '#071410',
    paperSecondaryBg: '#0E241D',
    textInk: '#F5EFE2',
    accentHex: '#F59E0B',
    secondaryHex: '#34D399',
    borderHex: '#235344',
  },
  {
    id: 'mushaf_wide',
    name: 'الأبيض الحر الكامل',
    subtitle: 'بياض مطلق يملأ ١٠٠٪ من عرض الشاشة بدون أي إطارات أو حواجز جانبية',
    badge: 'ملء الشاشة الحر',
    ornament: 'none',
    paperBg: '#FFFFFF',
    paperSecondaryBg: '#F8FAFC',
    textInk: '#09090B',
    accentHex: '#0F766E',
    secondaryHex: '#059669',
    borderHex: '#E2E8F0',
    isBorderless: true,
  },
  {
    id: 'cards',
    name: 'البطاقات والتفسير الفوري',
    subtitle: 'بطاقة مستقلة لكل آية مع التفسير الميسّر والاستماع والنسخ المباشر',
    badge: 'بطاقات',
    ornament: 'minimal',
    paperBg: '#F8FAFC',
    paperSecondaryBg: '#FFFFFF',
    textInk: '#0F172A',
    accentHex: '#9E1B32',
    secondaryHex: '#059669',
    borderHex: '#CBD5E1',
  },
];

export const ORNAMENT_OPTIONS: Array<{ id: OrnamentStyle; label: string }> = [
  { id: 'madinah_crimson', label: 'المصحف بالخطوط الحمراء المذهّب' },
  { id: 'andalusi', label: 'زخرفة أندلسية مذهّبة' },
  { id: 'khatam', label: 'خاتم نجمة ثمانية' },
  { id: 'minimal', label: 'إطار كلاسيكي ناعم' },
  { id: 'none', label: 'صفحة حرة واسعة' },
];

export const FONT_OPTIONS: Array<{ id: QuranFontFamily; label: string; className: string }> = [
  { id: 'amiri', label: 'الخط الأميري التراثي', className: 'font-amiri' },
  { id: 'scheherazade', label: 'خط شهرزاد العثماني', className: 'font-scheherazade' },
  { id: 'modern', label: 'الخط العربي الحديث', className: 'font-modern' },
];

export const DEFAULT_APPEARANCE: AppearanceConfig = {
  themeId: 'pure_white',
  ornament: 'madinah_crimson',
  mushafView: 'mushaf_crimson',
  quranFont: 'amiri',
  showInlineTafsir: false,
};

export function getQuranFontClass(font: QuranFontFamily): string {
  if (font === 'scheherazade') return 'font-scheherazade';
  if (font === 'modern') return 'font-modern';
  return 'font-amiri';
}
