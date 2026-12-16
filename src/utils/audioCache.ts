const AUDIO_CACHE_NAME = 'ayat-audio-cache-v1';
const CACHED_INDEX_KEY = 'ayat_cached_audio_urls_v1';

const inMemoryObjectUrls = new Map<string, string>();

function readCachedIndex(): string[] {
  try {
    const raw = localStorage.getItem(CACHED_INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function recordCachedUrl(url: string) {
  try {
    const current = readCachedIndex();
    if (!current.includes(url)) {
      const next = [url, ...current].slice(0, 400);
      localStorage.setItem(CACHED_INDEX_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore storage errors
  }
}

export function getCachedAudioCount(): number {
  return readCachedIndex().length;
}

export function isUrlRecordedCached(url: string): boolean {
  return inMemoryObjectUrls.has(url) || readCachedIndex().includes(url);
}

/**
 * Resolves a playable audio URL:
 * 1. If already cached in Browser Cache API or memory, returns an instant offline Blob URL.
 * 2. Otherwise returns the network URL and caches it silently in the background once played.
 */
export async function resolveAndCacheAudioUrl(
  url: string
): Promise<{ src: string; wasCached: boolean }> {
  const existingMem = inMemoryObjectUrls.get(url);
  if (existingMem) {
    return { src: existingMem, wasCached: true };
  }

  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(AUDIO_CACHE_NAME);
      const cachedMatch = await cache.match(url);
      if (cachedMatch && cachedMatch.ok) {
        const blob = await cachedMatch.blob();
        const objUrl = URL.createObjectURL(blob);
        inMemoryObjectUrls.set(url, objUrl);
        recordCachedUrl(url);
        return { src: objUrl, wasCached: true };
      }
    } catch {
      // Cache API unavailable or blocked
    }
  }

  return { src: url, wasCached: false };
}

/**
 * Saves an audio URL into Cache Storage automatically after first playback
 * ("أي صوت يعمل مرة يُحتفظ به تلقائياً").
 */
export async function cacheAudioAfterPlay(url: string): Promise<boolean> {
  if (inMemoryObjectUrls.has(url)) {
    recordCachedUrl(url);
    return true;
  }

  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(AUDIO_CACHE_NAME);
      const already = await cache.match(url);
      if (already) {
        recordCachedUrl(url);
        return true;
      }
      const res = await fetch(url, { mode: 'cors' });
      if (res.ok) {
        await cache.put(url, res.clone());
        recordCachedUrl(url);
        return true;
      }
    } catch {
      // Some CDNs might return opaque no-cors; try opaque fetch for offline ServiceWorker cache
      try {
        const cache = await caches.open(AUDIO_CACHE_NAME);
        const opaqueRes = await fetch(url, { mode: 'no-cors' });
        await cache.put(url, opaqueRes);
        recordCachedUrl(url);
        return true;
      } catch {
        // ignore
      }
    }
  }
  return false;
}
