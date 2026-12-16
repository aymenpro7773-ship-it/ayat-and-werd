import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  Check,
  Copy,
  Heart,
  Play,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { getAyahWisdomAndStory } from '../data/quranWisdomLibrary';
import { TOP_RECITERS, getQuranFontClass } from '../data/reciters';
import { toArabicIndic } from '../hooks/useQuranData';
import type { ContemplationItem, QuranFontFamily, QuranSurah, TafsirMap } from '../types/ayat';

interface StoryModalProps {
  item: ContemplationItem | null;
  surahs: QuranSurah[] | null;
  tafsir: TafsirMap | null;
  jalalayn: TafsirMap | null;
  selectedReciterId: string;
  quranFont: QuranFontFamily;
  isReflected: boolean;
  isFavorite: boolean;
  onClose: () => void;
  onComplete: (item: ContemplationItem) => void;
  onToggleFavorite: (id: string) => void;
  onOpenInMushaf: (surah: number, ayah: number, page?: number) => void;
  onPlayAyah: (surah: number, ayah: number, surahName: string) => void;
  onPlaySurah: (surah: number, surahName: string) => void;
  onChangeReciter: (id: string) => void;
}

type StorySectionTab = 'story' | 'tafsir' | 'wisdom';

export const StoryModal: React.FC<StoryModalProps> = ({
  item,
  surahs,
  tafsir,
  jalalayn,
  selectedReciterId,
  quranFont,
  isReflected,
  isFavorite,
  onClose,
  onComplete,
  onToggleFavorite,
  onOpenInMushaf,
  onPlayAyah,
  onPlaySurah,
  onChangeReciter,
}) => {
  const [copiedVerse, setCopiedVerse] = useState(false);
  const [copiedCard, setCopiedCard] = useState(false);
  const [activeTab, setActiveTab] = useState<StorySectionTab>('story');

  const matchedSurah = item ? surahs?.find((s) => s.n === item.surahNumber) : undefined;
  const matchedAyah = item ? matchedSurah?.ayahs.find((a) => a.n === item.ayahNumber) : undefined;
  const authenticText = matchedAyah?.t || item?.quranText || '';
  const authenticPage = matchedAyah?.p;
  const authenticJuz = matchedAyah?.j;
  const key = item ? `${item.surahNumber}:${item.ayahNumber}` : '';
  const muyassarText = key ? tafsir?.[key] : undefined;
  const jalalaynText = key ? jalalayn?.[key] : undefined;
  const fontCls = getQuranFontClass(quranFont);

  const deepWisdom = item
    ? getAyahWisdomAndStory(
        item.surahNumber,
        item.surahName,
        item.ayahNumber,
        authenticText,
        muyassarText,
        jalalaynText
      )
    : null;

  const handleCopyVerseOnly = async () => {
    if (!item) return;
    try {
      await navigator.clipboard.writeText(
        `﴿${authenticText}﴾ [${item.surahName}: آية ${toArabicIndic(item.ayahNumber)}]`
      );
      setCopiedVerse(true);
      setTimeout(() => setCopiedVerse(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleShare = async () => {
    if (!item) return;
    const shareText = `﴿${authenticText}﴾\n[${item.surahName}: آية ${toArabicIndic(item.ayahNumber)}]\n\n${item.storyTitle}\n${item.storyHook}\n\n— تطبيق آيات (تدبّر في لحظة)`;
    if (navigator.share) {
      try {
        await navigator.share({ title: item.storyTitle, text: shareText });
        return;
      } catch {
        // fallback
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedCard(true);
      setTimeout(() => setCopiedCard(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <AnimatePresence>
      {item && deepWisdom && (
        <motion.div
          key="story-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-md p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="story-modal-title"
          onClick={onClose}
        >
          <motion.div
            key={`story-sheet-${item.id}`}
            initial={{ y: 48, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 48, opacity: 0, scale: 0.97 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="w-full max-w-3xl max-h-[93vh] flex flex-col rounded-t-[28px] sm:rounded-[28px] bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-tone)] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modern Frosted Sticky Top Bar */}
            <div className="bg-[var(--surface)]/95 backdrop-blur-lg border-b border-[var(--border-tone)] px-5 py-3.5 space-y-3 shrink-0">
              <div className="w-12 h-1.5 rounded-full bg-[var(--border-tone)] mx-auto sm:hidden" />

              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[var(--muted)] font-medium">
                    <Sparkles className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                    <span className="text-[var(--brand)] dark:text-[var(--accent)] font-bold">
                      {item.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.surahName}</span>
                    <span aria-hidden="true">·</span>
                    <span>آية {toArabicIndic(item.ayahNumber)}</span>
                    {authenticPage && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>ص {toArabicIndic(authenticPage)}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(item.id)}
                    aria-label={isFavorite ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
                    className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                      isFavorite
                        ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/50'
                        : 'text-[var(--muted)] hover:bg-[var(--surface-alt)]'
                    }`}
                  >
                    <Heart className={`w-5 h-5 ${isFavorite ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={handleShare}
                    aria-label="مشاركة البطاقة"
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[var(--muted)] hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
                  >
                    {copiedCard ? (
                      <Check className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <Share2 className="w-5 h-5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="إغلاق"
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[var(--muted)] hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Animated Segmented Pill Tabs */}
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-tone)]">
                {(
                  [
                    { id: 'story', label: 'القصة المشابهة والشرح' },
                    { id: 'tafsir', label: 'التفسيران الكاملان' },
                    { id: 'wisdom', label: 'لطائف الكلمات والعلماء' },
                  ] as Array<{ id: StorySectionTab; label: string }>
                ).map((t) => {
                  const active = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={`py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-[var(--surface)] text-[var(--brand)] dark:text-[var(--accent)] shadow-sm'
                          : 'text-[var(--muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-8 space-y-6">
              {/* Luminous Verse Spotlight */}
              <section
                className="rounded-3xl p-6 sm:p-7 text-center space-y-4 text-white shadow-lg"
                style={{
                  background:
                    'linear-gradient(135deg, var(--hero-from) 0%, var(--hero-via) 55%, var(--hero-to) 100%)',
                }}
              >
                <div className="text-xs font-semibold text-amber-200/95">
                  النص القرآني الموثوق · الرسم العثماني
                </div>

                <p className={`${fontCls} text-2xl sm:text-4xl leading-[2.25] text-white [text-wrap:balance]`}>
                  ﴿ {authenticText} ﴾
                </p>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <select
                    value={selectedReciterId}
                    onChange={(e) => onChangeReciter(e.target.value)}
                    aria-label="اختيار القارئ"
                    className="min-h-[40px] px-3 py-1.5 text-xs font-bold rounded-xl bg-white/15 backdrop-blur-sm border border-white/25 text-white focus:outline-none"
                  >
                    {TOP_RECITERS.map((r) => (
                      <option key={r.id} value={r.id} className="text-slate-900 bg-white">
                        {r.name}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => onPlayAyah(item.surahNumber, item.ayahNumber, item.surahName)}
                    className="btn-3d-crimson min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>سماع الآية</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onPlaySurah(item.surahNumber, item.surahName)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 text-amber-300" />
                    <span>السورة كاملة</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyVerseOnly}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white cursor-pointer whitespace-nowrap"
                  >
                    {copiedVerse ? (
                      <Check className="w-3.5 h-3.5 text-emerald-300" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedVerse ? 'تم النسخ' : 'نسخ'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenInMushaf(item.surahNumber, item.ayahNumber, authenticPage);
                    }}
                    className="btn-3d-accent min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>المصحف {authenticJuz ? `(ج ${toArabicIndic(authenticJuz)})` : ''}</span>
                  </button>
                </div>
              </section>

              <AnimatePresence mode="wait">
                {activeTab === 'story' && (
                  <motion.div
                    key="tab-story"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-6"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                      <div className="sm:col-span-8 space-y-2.5">
                        <div className="text-xs font-bold text-[var(--accent)]">
                          المدخل القصصي التشبيهي وتقريب المعنى
                        </div>
                        <h2 id="story-modal-title" className="text-xl sm:text-2xl font-bold [text-wrap:balance]">
                          {deepWisdom.title}
                        </h2>
                        <p className="text-sm sm:text-base leading-loose whitespace-pre-line opacity-95">
                          {deepWisdom.similarStory}
                        </p>
                      </div>
                      <div className="sm:col-span-4">
                        <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[var(--border-tone)] shadow-sm">
                          <img
                            src="/src/assets/images/story_reflection_lantern_1797357235243.jpg"
                            alt="مصباح وورقة تدبر"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="rounded-3xl bg-[var(--surface-alt)] border border-[var(--border-tone)] p-5 sm:p-6 space-y-2.5">
                      <h3 className="text-sm sm:text-base font-bold text-[var(--brand)] dark:text-[var(--accent)]">
                        الشرح الجميل — كيف تحل الآية واقعنا وتغنينا عن نصائح البشر
                      </h3>
                      <p className="text-sm sm:text-base leading-loose whitespace-pre-line opacity-95">
                        {deepWisdom.beautifulExplanation}
                      </p>
                    </div>

                    <div className="rounded-3xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 p-5 space-y-2">
                      <div className="text-xs font-bold text-amber-800 dark:text-amber-300">
                        وقفة عملية في لحظة — خطوة يومك
                      </div>
                      <p className="text-sm leading-relaxed font-medium">
                        {deepWisdom.practicalStep}
                      </p>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'tafsir' && (
                  <motion.div
                    key="tab-tafsir"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-4"
                  >
                    <div className="rounded-3xl bg-[var(--surface-alt)] border border-[var(--border-tone)] p-5 sm:p-6 space-y-2.5">
                      <div className="text-xs font-bold text-[#9E1B32] dark:text-[var(--accent)]">
                        التفسير الميسّر (مجمع الملك فهد لطباعة المصحف الشريف)
                      </div>
                      <p className="text-sm sm:text-base leading-loose">
                        {muyassarText || item.simplifiedTafsir}
                      </p>
                    </div>

                    <div className="rounded-3xl bg-[var(--surface-alt)] border border-[var(--border-tone)] p-5 sm:p-6 space-y-2.5">
                      <div className="text-xs font-bold text-[var(--brand)] dark:text-[#D4A853]">
                        تفسير الجلالين المعتمد
                      </div>
                      <p className="text-sm sm:text-base leading-loose">
                        {jalalaynText || 'تفسير الجلالين متاح بالكامل عند قراءة السورة في المصحف.'}
                      </p>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'wisdom' && (
                  <motion.div
                    key="tab-wisdom"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-4"
                  >
                    <div className="rounded-3xl bg-[var(--surface-alt)] border border-[var(--border-tone)] p-5 sm:p-6 space-y-2">
                      <div className="text-xs font-bold text-[var(--brand)] dark:text-[var(--accent)]">
                        بلاغة الآية ولطائف الكلمات
                      </div>
                      <p className="text-sm sm:text-base leading-loose">
                        {deepWisdom.wordPearls}
                      </p>
                      <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed pt-1">
                        {deepWisdom.lifeConnection}
                      </p>
                    </div>

                    <div className="rounded-3xl bg-[var(--surface-alt)] border border-[var(--border-tone)] p-5 sm:p-6 space-y-2.5">
                      <div className="text-xs font-bold text-[var(--accent)]">
                        لمسات من أقوال العلماء والمفسرين
                      </div>
                      <blockquote className="text-base sm:text-lg font-medium leading-loose">
                        {deepWisdom.scholarTouch}
                      </blockquote>
                      <div className="text-xs text-[var(--muted)]">— {deepWisdom.scholarSource}</div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Pinned Action Footer */}
            <div className="p-4 sm:px-6 border-t border-[var(--border-tone)] bg-[var(--surface)] flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onComplete(item)}
                disabled={isReflected}
                className={`min-h-[48px] flex-1 px-6 py-3 rounded-2xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  isReflected
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 cursor-default'
                    : 'btn-3d-brand'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>
                  {isReflected ? 'تم تسجيل تدبّر هذه الآية (+١٥ نقطة)' : 'أتممت التدبّر (+١٥ نقطة)'}
                </span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
