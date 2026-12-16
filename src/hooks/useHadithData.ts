import { useCallback, useEffect, useState } from 'react';
import type { HadithCollectionId, HadithDataset } from '../types/ayat';

const cachedHadiths: Partial<Record<HadithCollectionId, HadithDataset>> = {};

const COLLECTION_URLS: Record<HadithCollectionId, string> = {
  nawawi: '/data/hadith-nawawi.json',
  qudsi: '/data/hadith-qudsi.json',
  bukhari: '/data/hadith-bukhari.json',
};

export function useHadithData(activeCollection: HadithCollectionId) {
  const [data, setData] = useState<HadithDataset | null>(
    cachedHadiths[activeCollection] || null
  );
  const [loading, setLoading] = useState(!cachedHadiths[activeCollection]);
  const [error, setError] = useState<string | null>(null);

  const loadCollection = useCallback(async (id: HadithCollectionId) => {
    if (cachedHadiths[id]) {
      setData(cachedHadiths[id] || null);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(COLLECTION_URLS[id]);
      if (!res.ok) {
        throw new Error('تعذر تحميل موسوعة الأحاديث الصحيحة.');
      }
      const json = (await res.json()) as HadithDataset;
      cachedHadiths[id] = json;
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء تحميل الأحاديث');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCollection(activeCollection);
  }, [activeCollection, loadCollection]);

  return { data, loading, error, reload: () => loadCollection(activeCollection) };
}
