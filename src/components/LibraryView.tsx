import React, { useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  Check,
  Copy,
  Headphones,
  Heart,
  Play,
  Search,
  Settings,
  Sparkles,
} from 'lucide-react';
import { ALL_CONTEMPLATION_ITEMS, THEME_CATEGORIES } from '../data/contemplationLibrary';
import { LIFE_SITUATION_GUIDES } from '../data/quranWisdomLibrary';
import { TOP_RECITERS, getQuranFontClass } from '../data/reciters';
import { normalizeArabic, toArabicIndic } from '../hooks/useQuranData';
import type {
  ContemplationItem,
  QuranFontFamily,
  QuranSurah,
  SettingsSectionId,
  TafsirMap,
  ThemeCategory,
} from '../types/ayat';
import { HadithView } from './HadithView';

export type LibraryMode = 'life_wisdom' | 'stories' | 'hadith' | 'full_quran' | 'audio_reciters';

interface LibraryViewProps {
  surahs: QuranSurah[] | null;
  tafsir: TafsirMap | null;
  jalalayn: TafsirMap | null;
  selectedReciterId: string;
  quranFont: QuranFontFamily;
  reflectedIds: string[];
  favoriteIds: string[];
  initialMode?: LibraryMode | null;
  onClearInitialMode?: () => void;
  onOpenStory: (item: ContemplationItem) => void;
  onToggleFavorite: (id: string) => void;
  onOpenInMushaf: (surah: number, ayah: number, page?: number) => void;
  onPlayAyah: (surah: number, ayah: number, surahName: string) => void;
  onPlaySurah: (surah: number, surahName: string) => void;
  onChangeReciter: (id: string) => void;
  onOpenSettings: (section: SettingsSectionId) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  surahs,
  tafsir,
  jalalayn,
  selectedReciterId,
  quranFont,
  reflectedIds,
  favoriteIds,
  initialMode,
  onClearInitialMode,
  onOpenStory,
  onToggleFavorite,
  onOpenInMushaf,
  onPlayAyah,
  onPlaySurah,
  onChangeReciter,
  onOpenSettings,
}) => {
  const [mode, setMode] = useState<LibraryMode>(initialMode || 'life_wisdom');
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'favorites' | ThemeCategory>('all');
  const [selectedScholar, setSelectedScholar] = useState<string>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [surahSearch, setSurahSearch] = useState('');

  useEffect(() => {
    if (initialMode) {
      setMode(initialMode);
      onClearInitialMode?.();
    }
  }, [initialMode, onClearInitialMode]);

  const fontCls = getQuranFontClass(quranFont);

  const scholars = useMemo(() => {
    const set = new Set(ALL_CONTEMPLATION_ITEMS.map((i) => i.scholarName.split('—')[0].trim()));
    return Array.from(set);
  }, []);

  const filteredStories = useMemo(() => {
    const q = normalizeArabic(query);
    return ALL_CONTEMPLATION_ITEMS.filter((item) => {
      if (selectedCategory === 'favorites' && !favoriteIds.includes(item.id)) return false;
      if (
        selectedCategory !== 'all' &&
        selectedCategory !== 'favorites' &&
        item.category !== selectedCategory
      ) {
        return false;
      }
      if (selectedScholar !== 'all' && !item.scholarName.includes(selectedScholar)) return false;
      if (!q) return true;
      const haystack = normalizeArabic(
        `${item.quranText} ${item.surahName} ${item.storyTitle} ${item.storyHook} ${item.simplifiedTafsir} ${item.scholarQuote} ${item.scholarName}`
      );
      return haystack.includes(q);
    });
  }, [query, selectedCategory, selectedScholar, favoriteIds]);

  const fullQuranMatches = useMemo(() => {
    if (mode !== 'full_quran' || !surahs) return [];
    const q = normalizeArabic(query);
    if (q.length < 2) return [];
    const results: Array<{
      surahNumber: number;
      surahName: string;
      ayahNumber: number;
      page: number;
      juz: number;
      text: string;
      tafsirText: string;
      jalalaynText: string;
    }> = [];

    for (const s of surahs) {
      for (const a of s.ayahs) {
        if (normalizeArabic(a.t).includes(q)) {
          const key = `${s.n}:${a.n}`;
          results.push({
            surahNumber: s.n,
            surahName: s.name,
            ayahNumber: a.n,
            page: a.p,
            juz: a.j,
            text: a.t,
            tafsirText: tafsir?.[key] || '',
            jalalaynText: jalalayn?.[key] || '',
          });
          if (results.length >= 60) return results;
        }
      }
    }
    return results;
  }, [mode, surahs, tafsir, jalalayn, query]);

  const filteredSurahsForAudio = useMemo(() => {
    if (!surahs) return [];
    const q = normalizeArabic(surahSearch);
    if (!q) return surahs;
    return surahs.filter(
      (s) =>
        normalizeArabic(s.name).includes(q) ||
        s.en.toLowerCase().includes(surahSearch.trim().toLowerCase()) ||
        String(s.n) === surahSearch.trim()
    );
  }, [surahs, surahSearch]);

  const getAuthenticText = (item: ContemplationItem) => {
    const s = surahs?.find((x) => x.n === item.surahNumber);
    const a = s?.ayahs.find((x) => x.n === item.ayahNumber);
    return a?.t || item.quranText;
  };

  const handleCopy = async (e: React.MouseEvent, key: string, text: string, citation: string) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(`﴿${text}﴾ [${citation}]`);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <section className="card-3d-elevated rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="icon-3d-sapphire w-12 h-12 rounded-2xl flex items-center justify-center shrink-0">
              <BookMarked className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold">
                المكتبة الشاملة · القرآن للحياة والأحاديث والتلاوات
              </h1>
              <p className="text-xs sm:text-sm text-[var(--muted)]">
                شرح جميل يثبت أن القرآن يغنينا في الفرح والحزن والضيق والغمة، مع القصص المشابهة والأحاديث الصحيحة والقراء العشرة.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMode('life_wisdom')}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                mode === 'life_wisdom' ? 'btn-3d-brand' : 'btn-3d-surface'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>القرآن يغنينا (حلول الحياة)</span>
            </button>

            <button
              type="button"
              onClick={() => setMode('stories')}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                mode === 'stories' ? 'btn-3d-brand' : 'btn-3d-surface'
              }`}
            >
              القصص المشابهة ({toArabicIndic(ALL_CONTEMPLATION_ITEMS.length)})
            </button>

            <button
              type="button"
              onClick={() => setMode('hadith')}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                mode === 'hadith' ? 'btn-3d-crimson' : 'btn-3d-surface'
              }`}
            >
              <BookMarked className="w-3.5 h-3.5" />
              <span>الأحاديث الصحيحة</span>
            </button>

            <button
              type="button"
              onClick={() => setMode('full_quran')}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                mode === 'full_quran' ? 'btn-3d-brand' : 'btn-3d-surface'
              }`}
            >
              بحث القرآن (٦٬٢٣٦)
            </button>

            <button
              type="button"
              onClick={() => setMode('audio_reciters')}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                mode === 'audio_reciters' ? 'btn-3d-brand' : 'btn-3d-surface'
              }`}
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>القراء العشرة</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenSettings('audio')}
              title="إعدادات القراء والخطوط"
              className="btn-3d-surface min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Settings className="w-4 h-4 text-[var(--brand)] dark:text-[var(--accent)]" />
              <span>الإعدادات</span>
            </button>
          </div>
        </div>

        {(mode === 'stories' || mode === 'full_quran') && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-8 relative">
              <Search className="w-4 h-4 text-[var(--muted)] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  mode === 'stories'
                    ? 'ابحث في الآيات أو القصص أو التفاسير أو العلماء...'
                    : 'اكتب كلمة أو جزءاً من آية للبحث في المصحف كاملاً بدون تشكيل...'
                }
                className="w-full min-h-[46px] pr-11 pl-4 py-2.5 text-sm rounded-xl bg-[var(--surface-alt)] border border-[var(--border-tone)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            {mode === 'stories' && (
              <div className="md:col-span-4">
                <select
                  value={selectedScholar}
                  onChange={(e) => setSelectedScholar(e.target.value)}
                  aria-label="تصفية حسب العالم أو المصدر"
                  className="w-full min-h-[46px] px-4 py-2.5 text-sm rounded-xl bg-[var(--surface-alt)] border border-[var(--border-tone)] focus:outline-none"
                >
                  <option value="all">جميع العلماء والمصادر</option>
                  {scholars.map((sch) => (
                    <option key={sch} value={sch}>
                      {sch}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {mode === 'stories' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                selectedCategory === 'all' ? 'btn-3d-brand' : 'btn-3d-surface'
              }`}
            >
              الكل ({toArabicIndic(ALL_CONTEMPLATION_ITEMS.length)})
            </button>
            <button
              type="button"
              onClick={() => setSelectedCategory('favorites')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                selectedCategory === 'favorites' ? 'btn-3d-crimson' : 'btn-3d-surface'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              <span>المفضلة ({toArabicIndic(favoriteIds.length)})</span>
            </button>
            {THEME_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat ? 'btn-3d-brand' : 'btn-3d-surface'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Mode 0: الشرح الجميل — القرآن يغنينا عن كل نصائح خارجية */}
      {mode === 'life_wisdom' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {LIFE_SITUATION_GUIDES.map((guide) => {
            const toneCls =
              guide.accentTone === 'gold'
                ? 'icon-3d-gold'
                : guide.accentTone === 'crimson'
                  ? 'icon-3d-crimson'
                  : guide.accentTone === 'sapphire'
                    ? 'icon-3d-sapphire'
                    : 'icon-3d-emerald';

            return (
              <article
                key={guide.id}
                className="card-3d-elevated rounded-3xl p-6 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className={`${toneCls} w-11 h-11 rounded-2xl flex items-center justify-center shrink-0`}>
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-sm sm:text-base font-bold">{guide.stateLabel}</div>
                        <div className="text-xs text-[var(--muted)]">{guide.headline}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onPlayAyah(guide.surahNumber, guide.ayahNumber, guide.surahName)
                        }
                        className="btn-3d-crimson p-2 rounded-xl cursor-pointer"
                        aria-label="سماع الآية"
                      >
                        <Play className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenInMushaf(guide.surahNumber, guide.ayahNumber)}
                        className="btn-3d-brand px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer"
                      >
                        المصحف
                      </button>
                    </div>
                  </div>

                  <div className={`${fontCls} text-xl sm:text-2xl leading-[2.15] text-center p-4 rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-tone)]`}>
                    ﴿ {guide.quranText} ﴾
                  </div>

                  <div className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60 p-4 space-y-1">
                    <div className="text-xs font-bold text-amber-900 dark:text-amber-300">
                      {guide.similarStoryTitle}
                    </div>
                    <p className="text-xs sm:text-sm leading-relaxed text-[var(--ink)]">
                      {guide.similarStory}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-[var(--brand)] dark:text-[var(--accent)]">
                      الشرح الجميل:
                    </div>
                    <p className="text-xs sm:text-sm leading-relaxed text-[var(--muted)]">
                      {guide.wisdomExplanation}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--border-tone)] text-xs font-bold text-[var(--brand)] dark:text-[var(--accent)]">
                  الحل العملي اليوم: <span className="text-[var(--ink)] font-normal">{guide.dailyRemedyStep}</span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Mode 1: Authentic Complete Hadith Library */}
      {mode === 'hadith' && <HadithView quranFont={quranFont} />}

      {/* Mode 2: Story Hook Cards */}
      {mode === 'stories' && (
        filteredStories.length === 0 ? (
          <div className="card-3d-elevated rounded-3xl p-12 text-center space-y-2">
            <p className="text-base font-semibold">لا توجد آيات مطابقة لبحثك في هذه الفئة.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedCategory('all');
                setSelectedScholar('all');
              }}
              className="btn-3d-surface px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
            >
              إعادة ضبط الفلاتر
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredStories.map((item) => {
              const reflected = reflectedIds.includes(item.id);
              const fav = favoriteIds.includes(item.id);
              const txt = getAuthenticText(item);
              return (
                <article
                  key={item.id}
                  onClick={() => onOpenStory(item)}
                  className="card-3d-elevated rounded-3xl p-6 flex flex-col justify-between gap-4 cursor-pointer"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
                      <span>{item.category}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onPlayAyah(item.surahNumber, item.ayahNumber, item.surahName);
                          }}
                          aria-label="سماع الآية"
                          className="p-1.5 rounded-lg hover:bg-[var(--surface-alt)] text-[var(--brand)] dark:text-[var(--accent)] cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) =>
                            handleCopy(e, item.id, txt, `${item.surahName}: آية ${toArabicIndic(item.ayahNumber)}`)
                          }
                          aria-label="نسخ الآية"
                          className="p-1.5 rounded-lg hover:bg-[var(--surface-alt)] cursor-pointer"
                        >
                          {copiedKey === item.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        {reflected && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavorite(item.id);
                          }}
                          aria-label="تبديل المفضلة"
                          className="p-1.5 rounded-lg hover:bg-[var(--surface-alt)] cursor-pointer"
                        >
                          <Heart className={`w-4 h-4 ${fav ? 'text-rose-500 fill-current' : ''}`} />
                        </button>
                      </div>
                    </div>

                    <p className={`${fontCls} text-xl leading-[2.1] text-[var(--brand)] dark:text-[#F4EFE2]`}>
                      ﴿ {txt} ﴾
                    </p>

                    <div className="space-y-1.5">
                      <h3 className="text-base font-bold">{item.storyTitle}</h3>
                      <p className="text-xs text-[var(--muted)] line-clamp-3 leading-relaxed">
                        {item.storyHook}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[var(--border-tone)]/60 flex items-center justify-between text-xs text-[var(--muted)]">
                    <span>
                      {item.surahName} · آية {toArabicIndic(item.ayahNumber)}
                    </span>
                    <span className="font-bold text-[var(--brand)] dark:text-[var(--accent)]">
                      اقرأ القصة ←
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )
      )}

      {/* Mode 3: Full Quran Search */}
      {mode === 'full_quran' && (
        <div className="space-y-4">
          {normalizeArabic(query).length < 2 ? (
            <div className="card-3d-elevated rounded-3xl p-10 text-center space-y-3">
              <Sparkles className="w-6 h-6 mx-auto text-[var(--accent)]" />
              <h2 className="text-base font-bold">ابحث في جميع آيات القرآن الكريم (٦٬٢٣٦ آية)</h2>
              <p className="text-xs text-[var(--muted)] max-w-md mx-auto">
                اكتب كلمة من أي آية بدون تشكيل للاستماع لها أو نسخها أو قراءة تفسيرها الكامل (الميسّر والجلالين).
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                {['تطمئن القلوب', 'مخرجا', 'رحمتي', 'العسر يسرا', 'قلب سليم'].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setQuery(sample)}
                    className="btn-3d-surface px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          ) : fullQuranMatches.length === 0 ? (
            <div className="card-3d-elevated rounded-3xl p-10 text-center text-sm text-[var(--muted)]">
              لم يتم العثور على آيات مطابقة لعبارة «{query}».
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-xs text-[var(--muted)] px-1">
                تم العثور على {toArabicIndic(fullQuranMatches.length)} نتيجة
              </div>
              {fullQuranMatches.map((m) => {
                const k = `${m.surahNumber}:${m.ayahNumber}`;
                return (
                  <article key={k} className="card-3d-elevated rounded-3xl p-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[var(--brand)] dark:text-[var(--accent)]">
                          {m.surahName}
                        </span>
                        <span>· آية {toArabicIndic(m.ayahNumber)} · الجزء {toArabicIndic(m.juz)} · ص {toArabicIndic(m.page)}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onPlayAyah(m.surahNumber, m.ayahNumber, m.surahName)}
                          className="btn-3d-crimson inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>سماع</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) =>
                            handleCopy(e, k, m.text, `${m.surahName}: آية ${toArabicIndic(m.ayahNumber)}`)
                          }
                          className="btn-3d-surface inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                        >
                          {copiedKey === k ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedKey === k ? 'نُسخت' : 'نسخ'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenInMushaf(m.surahNumber, m.ayahNumber, m.page)}
                          className="btn-3d-brand inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>المصحف</span>
                        </button>
                      </div>
                    </div>

                    <p className={`${fontCls} text-2xl leading-[2.2]`}>
                      {m.text} <span className="text-[var(--accent)]">﴿{toArabicIndic(m.ayahNumber)}﴾</span>
                    </p>

                    {(m.tafsirText || m.jalalaynText) && (
                      <div className="space-y-1.5 pt-2 border-t border-[var(--border-tone)]/60 text-xs sm:text-sm leading-relaxed text-[var(--muted)]">
                        {m.tafsirText && (
                          <p>
                            <strong className="text-[var(--ink)]">التفسير الميسّر: </strong>
                            {m.tafsirText}
                          </p>
                        )}
                        {m.jalalaynText && (
                          <p>
                            <strong className="text-[var(--ink)]">تفسير الجلالين: </strong>
                            {m.jalalaynText}
                          </p>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Mode 4: Top 10 Reciters Full-Surah Audio Library */}
      {mode === 'audio_reciters' && (
        <div className="space-y-6">
          <section className="card-3d-elevated rounded-3xl p-6 space-y-4">
            <h2 className="text-base font-bold">
              اختر القارئ (أهم ١٠ قرّاء للقرآن الكريم عبر الإنترنت · يُحفظ الصوت تلقائياً)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {TOP_RECITERS.map((r) => {
                const active = selectedReciterId === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onChangeReciter(r.id)}
                    className={`p-3.5 rounded-2xl text-right space-y-1 cursor-pointer ${
                      active ? 'btn-3d-brand' : 'btn-3d-surface'
                    }`}
                  >
                    <div className="text-xs font-bold truncate">{r.name}</div>
                    <div className={`text-[11px] truncate ${active ? 'text-white/80' : 'text-[var(--muted)]'}`}>
                      {r.style}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="card-3d-elevated rounded-3xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <h2 className="text-base font-bold">استمع لأي سورة كاملة (١١٤ سورة)</h2>
              <input
                type="text"
                value={surahSearch}
                onChange={(e) => setSurahSearch(e.target.value)}
                placeholder="ابحث باسم السورة أو رقمها (مثلاً: الكهف، يس)..."
                className="w-full sm:w-72 px-4 py-2 text-xs rounded-xl bg-[var(--surface-alt)] border border-[var(--border-tone)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredSurahsForAudio.map((s) => (
                <div
                  key={s.n}
                  className="p-4 rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-tone)] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">
                      {toArabicIndic(s.n)}. {s.name}
                    </div>
                    <div className="text-[11px] text-[var(--muted)]">
                      {s.rev} · {toArabicIndic(s.ayahs.length)} آية
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPlaySurah(s.n, s.name)}
                      className="btn-3d-brand min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>استماع</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenInMushaf(s.n, 1, s.ayahs[0]?.p || 1)}
                      className="btn-3d-surface min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      قراءة
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
