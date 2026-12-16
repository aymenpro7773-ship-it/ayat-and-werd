import { useEffect, useMemo, useState } from 'react';
import type { QuranAyah, QuranSurah, TafsirMap } from '../types/ayat';

export interface MushafPageEntry {
  surahNumber: number;
  surahName: string;
  surahType: 'مكية' | 'مدنية';
  ayah: QuranAyah;
}

export function normalizeArabic(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();
}

export function toArabicIndic(num: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num)
    .split('')
    .map((ch) => (ch >= '0' && ch <= '9' ? digits[Number(ch)] : ch))
    .join('');
}

let cachedSurahs: QuranSurah[] | null = null;
let cachedMuyassar: TafsirMap | null = null;
let cachedJalalayn: TafsirMap | null = null;

export function useQuranData() {
  const [surahs, setSurahs] = useState<QuranSurah[] | null>(cachedSurahs);
  const [tafsir, setTafsir] = useState<TafsirMap | null>(cachedMuyassar);
  const [jalalayn, setJalalayn] = useState<TafsirMap | null>(cachedJalalayn);
  const [loading, setLoading] = useState(!cachedSurahs || !cachedMuyassar);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cachedSurahs && cachedMuyassar && cachedJalalayn) {
      setSurahs(cachedSurahs);
      setTafsir(cachedMuyassar);
      setJalalayn(cachedJalalayn);
      setLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const [qRes, mRes, jRes] = await Promise.all([
          fetch('/data/quran-uthmani.json'),
          fetch('/data/quran-muyassar.json'),
          fetch('/data/quran-jalalayn.json'),
        ]);
        if (!qRes.ok || !mRes.ok) {
          throw new Error('تعذر تحميل بيانات المصحف الشريف.');
        }
        const [qData, mData, jData] = (await Promise.all([
          qRes.json(),
          mRes.json(),
          jRes.ok ? jRes.json() : Promise.resolve({}),
        ])) as [QuranSurah[], TafsirMap, TafsirMap];
        if (cancelled) return;
        cachedSurahs = qData;
        cachedMuyassar = mData;
        cachedJalalayn = jData;
        setSurahs(qData);
        setTafsir(mData);
        setJalalayn(jData);
        setError(null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'حدث خطأ أثناء تحميل المصحف');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const pagesIndex = useMemo(() => {
    const map = new Map<number, MushafPageEntry[]>();
    if (!surahs) return map;
    for (const s of surahs) {
      for (const a of s.ayahs) {
        const list = map.get(a.p) || [];
        list.push({
          surahNumber: s.n,
          surahName: s.name,
          surahType: s.rev,
          ayah: a,
        });
        map.set(a.p, list);
      }
    }
    return map;
  }, [surahs]);

  const juzStartPages = useMemo(() => {
    const starts: Record<number, { page: number; surah: number; surahName: string; ayah: number }> = {};
    if (!surahs) return starts;
    for (const s of surahs) {
      for (const a of s.ayahs) {
        if (!starts[a.j]) {
          starts[a.j] = {
            page: a.p,
            surah: s.n,
            surahName: s.name,
            ayah: a.n,
          };
        }
      }
    }
    return starts;
  }, [surahs]);

  return {
    surahs,
    tafsir,
    jalalayn,
    pagesIndex,
    juzStartPages,
    loading,
    error,
  };
}
