import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from 'lucide-react';
import { TOP_RECITERS, getAyahAudioUrl, getSurahAudioUrl } from '../data/reciters';
import { toArabicIndic } from '../hooks/useQuranData';
import {
  cacheAudioAfterPlay,
  isUrlRecordedCached,
  resolveAndCacheAudioUrl,
} from '../utils/audioCache';

export interface ActiveAudioTrack {
  type: 'surah' | 'ayah';
  surahNumber: number;
  surahName: string;
  ayahNumber?: number;
  followAlong?: boolean;
}

interface AudioPlayerBarProps {
  track: ActiveAudioTrack | null;
  reciterId: string;
  onChangeReciter: (id: string) => void;
  onChangeTrack: (next: ActiveAudioTrack) => void;
  onTrackEnded?: (finished: ActiveAudioTrack) => void;
  onClose: () => void;
}

function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const AudioPlayerBar: React.FC<AudioPlayerBarProps> = ({
  track,
  reciterId,
  onChangeReciter,
  onChangeTrack,
  onTrackEnded,
  onClose,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const onTrackEndedRef = useRef(onTrackEnded);
  onTrackEndedRef.current = onTrackEnded;

  const [isPlaying, setIsPlaying] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [cachedOffline, setCachedOffline] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const reciter = TOP_RECITERS.find((r) => r.id === reciterId) || TOP_RECITERS[0];

  useEffect(() => {
    let cancelled = false;

    if (!track) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setIsPlaying(false);
      setCachedOffline(false);
      return;
    }

    const networkUrl =
      track.type === 'surah'
        ? getSurahAudioUrl(reciter, track.surahNumber)
        : getAyahAudioUrl(reciter, track.surahNumber, track.ayahNumber || 1);

    if (audioRef.current) {
      audioRef.current.pause();
    }

    setLoadingAudio(true);
    setErrorMsg(null);
    setCurrentTime(0);
    setDuration(0);
    setCachedOffline(isUrlRecordedCached(networkUrl));

    (async () => {
      const { src, wasCached } = await resolveAndCacheAudioUrl(networkUrl);
      if (cancelled) return;

      if (wasCached) {
        setCachedOffline(true);
      }

      const audio = new Audio(src);
      audioRef.current = audio;

      audio.onloadedmetadata = () => {
        if (cancelled) return;
        setDuration(audio.duration || 0);
        setLoadingAudio(false);
      };
      audio.ontimeupdate = () => {
        if (cancelled) return;
        setCurrentTime(audio.currentTime || 0);
      };
      audio.onended = () => {
        if (cancelled) return;
        setIsPlaying(false);
        if (onTrackEndedRef.current) {
          onTrackEndedRef.current(track);
        } else if (track.type === 'surah' && track.surahNumber < 114) {
          onChangeTrack({
            type: 'surah',
            surahNumber: track.surahNumber + 1,
            surahName: `سورة رقم ${toArabicIndic(track.surahNumber + 1)}`,
          });
        }
      };
      audio.onerror = () => {
        if (cancelled) return;
        setLoadingAudio(false);
        setIsPlaying(false);
        setErrorMsg('تعذر تحميل التلاوة الصوتية حالياً؛ تأكد من اتصال الإنترنت.');
      };

      try {
        await audio.play();
        if (cancelled) {
          audio.pause();
          return;
        }
        setIsPlaying(true);
        setLoadingAudio(false);

        // Auto-cache any audio that plays once so it remains available offline!
        if (!wasCached) {
          const ok = await cacheAudioAfterPlay(networkUrl);
          if (!cancelled && ok) {
            setCachedOffline(true);
          }
        }
      } catch {
        if (!cancelled) {
          setLoadingAudio(false);
          setIsPlaying(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, [track?.type, track?.surahNumber, track?.ayahNumber, reciter.id]);

  if (!track) return null;

  const togglePlay = async () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      try {
        await audioRef.current.play();
        setIsPlaying(true);
      } catch {
        setErrorMsg('اضغط مرة أخرى لتشغيل الصوت.');
      }
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    if (audioRef.current && Number.isFinite(val)) {
      audioRef.current.currentTime = val;
      setCurrentTime(val);
    }
  };

  return (
    <div className="fixed bottom-16 md:bottom-4 left-3 right-3 z-40 max-w-5xl mx-auto rounded-2xl bg-[var(--brand)] text-white shadow-2xl border border-white/15 px-4 py-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Track Info */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
            className="btn-3d-accent w-10 h-10 rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          </button>

          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold truncate flex items-center gap-2">
              <span>
                {track.surahName}
                {track.type === 'ayah' && track.ayahNumber
                  ? ` · آية ${toArabicIndic(track.ayahNumber)}`
                  : ' · تلاوة السورة كاملة'}
              </span>
              {track.followAlong && (
                <span className="text-[11px] font-semibold text-amber-200">
                  · تتبّع مع القارئ
                </span>
              )}
            </div>
            <div className="text-[11px] text-white/80 truncate flex items-center gap-1.5">
              <span>
                {loadingAudio
                  ? 'جاري تحميل التلاوة...'
                  : errorMsg || `${reciter.name} · ${reciter.style}`}
              </span>
              {cachedOffline && !loadingAudio && !errorMsg && (
                <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold shrink-0">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>محفوظ تلقائياً</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Controls + Reciter Selector (Top 10 Reciters) */}
        <div className="flex items-center gap-2 shrink-0">
          {track.type === 'surah' && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={track.surahNumber <= 1}
                onClick={() =>
                  onChangeTrack({
                    type: 'surah',
                    surahNumber: Math.max(1, track.surahNumber - 1),
                    surahName: `سورة ${toArabicIndic(track.surahNumber - 1)}`,
                  })
                }
                aria-label="السورة السابقة"
                className="p-2 rounded-lg hover:bg-white/10 disabled:opacity-35 cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={track.surahNumber >= 114}
                onClick={() =>
                  onChangeTrack({
                    type: 'surah',
                    surahNumber: Math.min(114, track.surahNumber + 1),
                    surahName: `سورة ${toArabicIndic(track.surahNumber + 1)}`,
                  })
                }
                aria-label="السورة التالية"
                className="p-2 rounded-lg hover:bg-white/10 disabled:opacity-35 cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-1.5 bg-white/10 rounded-xl px-2.5 py-1.5">
            <Volume2 className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
            <select
              value={reciterId}
              onChange={(e) => onChangeReciter(e.target.value)}
              aria-label="اختيار القارئ من أهم ١٠ قراء"
              className="bg-transparent text-xs font-medium text-white focus:outline-none cursor-pointer max-w-[160px]"
            >
              {TOP_RECITERS.map((r) => (
                <option key={r.id} value={r.id} className="text-slate-900 bg-white">
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق المشغل"
            className="p-2 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Progress Scrubber */}
      <div className="flex items-center gap-2 text-[11px] font-mono text-white/80 tabular-nums">
        <span>{formatDuration(currentTime)}</span>
        <input
          type="range"
          min={0}
          max={duration || 1}
          value={currentTime}
          onChange={handleSeek}
          aria-label="شريط تقدم التلاوة"
          className="flex-1 accent-[var(--accent)] h-1.5 cursor-pointer"
        />
        <span>{formatDuration(duration)}</span>
      </div>
    </div>
  );
};
