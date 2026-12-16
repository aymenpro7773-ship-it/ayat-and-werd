import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ListFilter,
  Search,
  Share2,
} from 'lucide-react';
import { getQuranFontClass } from '../data/reciters';
import { useHadithData } from '../hooks/useHadithData';
import { normalizeArabic, toArabicIndic } from '../hooks/useQuranData';
import type { HadithCollectionId, QuranFontFamily } from '../types/ayat';

interface HadithViewProps {
  quranFont: QuranFontFamily;
}

const COLLECTION_TABS: Array<{ id: HadithCollectionId; title: string; countLabel: string }> = [
  { id: 'nawawi', title: 'الأربعون النووية', countLabel: '٤٢ حديثاً' },
  { id: 'qudsi', title: 'الأحاديث القدسية', countLabel: '٤٠ حديثاً' },
  { id: 'bukhari', title: 'صحيح البخاري الكامل', countLabel: '٧٬٥٨٠ حديثاً' },
];

const PAGE_SIZE = 24;

export const HadithView: React.FC<HadithViewProps> = ({ quranFont }) => {
  const [collection, setCollection] = useState<HadithCollectionId>('nawawi');
  const [selectedBook, setSelectedBook] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [jumpNumber, setJumpNumber] = useState('');
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [textScale, setTextScale] = useState<'md' | 'lg' | 'xl'>('lg');

  const { data, loading, error, reload } = useHadithData(collection);
  const fontCls = getQuranFontClass(quranFont);

  const bookOptions = useMemo(() => {
    if (!data) return [];
    const seen = new Map<string, { id: string; name: string; count: number }>();
    for (const h of data.hadiths) {
      const secId = h.sec || '0';
      const label = data.sections?.[secId] || h.book || `باب ${toArabicIndic(Number(secId) || 1)}`;
      const existing = seen.get(secId);
      if (existing) {
        existing.count += 1;
      } else {
        seen.set(secId, { id: secId, name: label, count: 1 });
      }
    }
    return Array.from(seen.values());
  }, [data]);

  const filteredHadiths = useMemo(() => {
    if (!data) return [];
    const q = normalizeArabic(searchQuery);
    const numTarget = jumpNumber.trim() ? Number(jumpNumber.trim()) : null;

    return data.hadiths.filter((h) => {
      if (selectedBook !== 'all' && (h.sec || '0') !== selectedBook) return false;
      if (numTarget && h.n !== numTarget) return false;
      if (!q) return true;
      const secName = data.sections?.[h.sec] || h.book || '';
      return normalizeArabic(`${h.text} ${secName} ${h.n}`).includes(q);
    });
  }, [data, selectedBook, searchQuery, jumpNumber]);

  const totalPages = Math.max(1, Math.ceil(filteredHadiths.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleHadiths = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredHadiths.slice(start, start + PAGE_SIZE);
  }, [filteredHadiths, safePage]);

  const handleSelectCollection = (next: HadithCollectionId) => {
    setCollection(next);
    setSelectedBook('all');
    setSearchQuery('');
    setJumpNumber('');
    setPage(1);
  };

  const handleCopyHadith = async (n: number, text: string, bookName: string) => {
    const colName = COLLECTION_TABS.find((c) => c.id === collection)?.title || '';
    try {
      await navigator.clipboard.writeText(
        `${text}\n\n[${colName}${bookName ? ` · ${bookName}` : ''} · حديث رقم ${toArabicIndic(n)}]`
      );
      setCopiedId(`${collection}-${n}`);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleShareHadith = async (n: number, text: string, bookName: string) => {
    const colName = COLLECTION_TABS.find((c) => c.id === collection)?.title || '';
    const full = `${text}\n\n[${colName}${bookName ? ` · ${bookName}` : ''} · حديث رقم ${toArabicIndic(n)}] — تطبيق آيات`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${colName} - حديث ${n}`, text: full });
        return;
      } catch {
        // fallback copy
      }
    }
    handleCopyHadith(n, text, bookName);
  };

  const textSizeCls =
    textScale === 'xl'
      ? 'text-xl sm:text-2xl leading-[2.15]'
      : textScale === 'lg'
        ? 'text-lg sm:text-xl leading-[2.05]'
        : 'text-base leading-[1.95]';

  return (
    <div className="space-y-6">
      {/* Header & 3D Collection Selector */}
      <section className="rounded-3xl bg-[var(--surface)] border border-[var(--border-tone)] p-6 sm:p-8 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-[#9E1B32] dark:text-[var(--accent)]" />
              <span>موسوعة الأحاديث النبوية الصحيحة الكاملة</span>
            </h2>
            <p className="text-sm text-[var(--muted)]">
              ترتيب أنيق للأربعين النووية والأحاديث القدسية وصحيح البخاري كاملاً بالكتب والأبواب مع بحث سريع بدون تشكيل.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {COLLECTION_TABS.map((tab) => {
              const active = collection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectCollection(tab.id)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                    active ? 'btn-3d-brand' : 'btn-3d-surface'
                  }`}
                >
                  <span>{tab.title}</span>
                  <span className={`mr-1.5 text-[11px] ${active ? 'text-amber-200' : 'text-[var(--muted)]'}`}>
                    ({tab.countLabel})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search + Chapter/Book Selector + Font Controls */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[var(--muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="ابحث في نص الحديث أو الراوي أو الموضوع..."
              className="w-full min-h-[44px] pr-10 pl-3 py-2 text-xs sm:text-sm rounded-xl bg-[var(--surface-alt)] border border-[var(--border-tone)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="md:col-span-4 relative">
            <ListFilter className="w-4 h-4 text-[var(--muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={selectedBook}
              onChange={(e) => {
                setSelectedBook(e.target.value);
                setPage(1);
              }}
              aria-label="تصفية حسب الكتاب أو الباب"
              className="w-full min-h-[44px] pr-10 pl-3 py-2 text-xs rounded-xl bg-[var(--surface-alt)] border border-[var(--border-tone)] focus:outline-none"
            >
              <option value="all">
                جميع الكتب والأبواب ({toArabicIndic(data?.hadiths.length || 0)})
              </option>
              {bookOptions.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({toArabicIndic(b.count)})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <input
              type="number"
              min={1}
              value={jumpNumber}
              onChange={(e) => {
                setJumpNumber(e.target.value);
                setPage(1);
              }}
              placeholder="رقم الحديث..."
              className="flex-1 min-h-[44px] px-3 py-2 text-xs rounded-xl bg-[var(--surface-alt)] border border-[var(--border-tone)]"
            />
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--surface-alt)] border border-[var(--border-tone)]">
              {(['md', 'lg', 'xl'] as const).map((sz, i) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setTextScale(sz)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    textScale === sz ? 'bg-[var(--brand)] text-white' : 'text-[var(--muted)]'
                  }`}
                >
                  {['ص', 'م', 'ك'][i]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      {loading ? (
        <div className="rounded-3xl bg-[var(--surface)] border border-[var(--border-tone)] p-12 text-center space-y-3">
          <div className="h-5 w-48 mx-auto rounded bg-[var(--surface-alt)] animate-pulse" />
          <p className="text-sm text-[var(--muted)]">
            {collection === 'bukhari'
              ? 'جاري تحميل صحيح البخاري كاملاً (٧٬٥٨٠ حديثاً)... يُحفظ في جهازك للعمل دون إنترنت.'
              : 'جاري تحميل الأحاديث النبوية الصحيحة...'}
          </p>
        </div>
      ) : error ? (
        <div className="rounded-3xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 p-8 text-center space-y-3">
          <p className="text-sm text-red-800 dark:text-red-300">{error}</p>
          <button type="button" onClick={reload} className="btn-3d-brand px-5 py-2 rounded-xl text-xs font-semibold cursor-pointer">
            إعادة المحاولة
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)] px-1">
            <span>
              عرض {toArabicIndic(visibleHadiths.length)} من أصل {toArabicIndic(filteredHadiths.length)} حديثاً
            </span>
            <span className="tabular-nums">
              صفحة {toArabicIndic(safePage)} من {toArabicIndic(totalPages)}
            </span>
          </div>

          {visibleHadiths.length === 0 ? (
            <div className="rounded-3xl bg-[var(--surface)] border border-[var(--border-tone)] p-12 text-center space-y-3">
              <p className="text-sm font-semibold">لا توجد أحاديث مطابقة لبحثك.</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedBook('all');
                  setSearchQuery('');
                  setJumpNumber('');
                }}
                className="btn-3d-surface px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              >
                عرض جميع الأحاديث
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleHadiths.map((h) => {
                const bookTitle = data?.sections?.[h.sec] || h.book || '';
                const copyKey = `${collection}-${h.n}`;
                return (
                  <article
                    key={`${h.n}-${h.sec}`}
                    className="rounded-2xl bg-white dark:bg-[#141E1B] border border-[#E6D4D7] dark:border-[var(--border-tone)] p-6 sm:p-7 space-y-4 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#9E1B32]/20 dark:border-[var(--border-tone)]">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-[#9E1B32] dark:text-[var(--accent)]">
                          حديث رقم {toArabicIndic(h.n)}
                        </span>
                        {bookTitle && (
                          <>
                            <span aria-hidden="true" className="text-[var(--muted)]">·</span>
                            <span className="text-[var(--muted)] font-medium">{bookTitle}</span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyHadith(h.n, h.text, bookTitle)}
                          className="btn-3d-surface min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedId === copyKey ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedId === copyKey ? 'نُسخ' : 'نسخ'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShareHadith(h.n, h.text, bookTitle)}
                          className="btn-3d-surface min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>مشاركة</span>
                        </button>
                      </div>
                    </div>

                    <p className={`${fontCls} ${textSizeCls} text-[#181C19] dark:text-[#F4EFE2]`}>
                      {h.text}
                    </p>
                  </article>
                );
              })}
            </div>
          )}

          {/* 3D Pagination Bar */}
          {totalPages > 1 && (
            <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border-tone)] p-4 flex items-center justify-between gap-4">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="btn-3d-surface min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
                <span>الصفحة السابقة</span>
              </button>

              <span className="text-xs font-bold tabular-nums">
                {toArabicIndic(safePage)} / {toArabicIndic(totalPages)}
              </span>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => {
                  setPage((p) => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="btn-3d-brand min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <span>الصفحة التالية</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
