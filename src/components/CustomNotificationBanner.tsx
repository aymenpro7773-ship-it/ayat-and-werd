import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, Check, Copy, Volume2, X } from 'lucide-react';
import { getQuranFontClass } from '../data/reciters';
import { toArabicIndic } from '../hooks/useQuranData';
import type {
  ContemplationItem,
  NotificationColor,
  NotificationPosition,
  NotificationShape,
  NotificationSize,
  NotificationStyleConfig,
} from '../types/ayat';

interface CustomNotificationBannerProps {
  item: ContemplationItem | null;
  styleConfig: NotificationStyleConfig;
  isPreview?: boolean;
  onOpenStory: (item: ContemplationItem) => void;
  onPlayAyah: (item: ContemplationItem) => void;
  onDismiss: () => void;
}

const POSITION_CLASSES: Record<NotificationPosition, string> = {
  'top-center': 'top-4 left-1/2 -translate-x-1/2',
  'top-right': 'top-4 right-4',
  'top-left': 'top-4 left-4',
  'bottom-center': 'bottom-20 md:bottom-6 left-1/2 -translate-x-1/2',
  'bottom-right': 'bottom-20 md:bottom-6 right-4',
  'bottom-left': 'bottom-20 md:bottom-6 left-4',
};

const SIZE_CLASSES: Record<NotificationSize, { container: string; verse: string; meta: string }> = {
  sm: { container: 'max-w-sm p-3.5', verse: 'text-base leading-[1.9]', meta: 'text-[11px]' },
  md: { container: 'max-w-md p-4 sm:p-5', verse: 'text-lg sm:text-xl leading-[2.0]', meta: 'text-xs' },
  lg: { container: 'max-w-xl p-5 sm:p-6', verse: 'text-xl sm:text-2xl leading-[2.1]', meta: 'text-xs sm:text-sm' },
};

const COLOR_CLASSES: Record<NotificationColor, { box: string; sub: string; badge: string }> = {
  emerald: {
    box: 'bg-[#0D3B2E] text-white border-[#1E5B48]',
    sub: 'text-emerald-100/90',
    badge: 'text-[#E5C170]',
  },
  ivory: {
    box: 'bg-[#FFFDF7] text-[#1B221E] border-[#D8CCA9]',
    sub: 'text-stone-600',
    badge: 'text-[#9E1B32]',
  },
  lapis: {
    box: 'bg-[#14325C] text-white border-[#274F8A]',
    sub: 'text-blue-100/90',
    badge: 'text-[#F0CB79]',
  },
  gold: {
    box: 'bg-[#3C2B0E] text-[#FDF7E7] border-[#B6862C]',
    sub: 'text-amber-100/90',
    badge: 'text-[#F3CD74]',
  },
  night: {
    box: 'bg-[#111514] text-[#EBE4D5] border-[#2A3330]',
    sub: 'text-stone-300',
    badge: 'text-[#D4A853]',
  },
};

const SHAPE_CLASSES: Record<NotificationShape, string> = {
  card: 'rounded-2xl border shadow-xl',
  slim: 'rounded-xl border shadow-md',
  ornate: 'rounded-3xl border-2 shadow-2xl ring-1 ring-inset ring-amber-300/30',
  floating: 'rounded-[28px] border shadow-2xl backdrop-blur-md',
};

export const CustomNotificationBanner: React.FC<CustomNotificationBannerProps> = ({
  item,
  styleConfig,
  isPreview = false,
  onOpenStory,
  onPlayAyah,
  onDismiss,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!item || isPreview || styleConfig.durationSeconds <= 0) return;
    const t = window.setTimeout(onDismiss, styleConfig.durationSeconds * 1000);
    return () => window.clearTimeout(t);
  }, [item?.id, isPreview, styleConfig.durationSeconds, onDismiss]);

  if (!item) return null;

  const sizeCfg = SIZE_CLASSES[styleConfig.size];
  const colorCfg = COLOR_CLASSES[styleConfig.color];
  const shapeCls = SHAPE_CLASSES[styleConfig.shape];
  const fontCls = getQuranFontClass(styleConfig.font);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(
        `﴿${item.quranText}﴾ [${item.surahName}: آية ${toArabicIndic(item.ayahNumber)}]`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const cardInner = (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpenStory(item)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onOpenStory(item);
      }}
      className={`w-full ${sizeCfg.container} ${colorCfg.box} ${shapeCls} transition-all duration-200 cursor-pointer text-right space-y-2.5`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className={`flex items-center gap-1.5 font-semibold ${sizeCfg.meta} ${colorCfg.badge}`}>
          <Bell className="w-3.5 h-3.5 shrink-0" />
          <span>
            {item.surahName} · آية {toArabicIndic(item.ayahNumber)}
          </span>
        </div>

        {/* Small 3D Audio Button directly on the Notification + Copy + Dismiss */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPlayAyah(item);
            }}
            aria-label="فتح الصوت وسماع الآية"
            title="فتح الصوت وسماع الآية (يُحفظ تلقائياً)"
            className="btn-3d-accent px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>صوت</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            aria-label="نسخ الآية"
            className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          </button>

          {!isPreview && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDismiss();
              }}
              aria-label="إغلاق التنبيه"
              className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <p className={`${fontCls} ${sizeCfg.verse}`}>
        ﴿ {item.quranText} ﴾
      </p>

      {styleConfig.shape !== 'slim' && (
        <p className={`${sizeCfg.meta} ${colorCfg.sub} line-clamp-2`}>
          <strong className="font-semibold">{item.storyTitle}: </strong>
          {item.storyHook}
        </p>
      )}
    </div>
  );

  if (isPreview) {
    return cardInner;
  }

  return (
    <AnimatePresence>
      <motion.div
        key={`toast-${item.id}`}
        initial={{ opacity: 0, y: styleConfig.position.startsWith('top') ? -24 : 24, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: styleConfig.position.startsWith('top') ? -24 : 24, scale: 0.94 }}
        transition={{ type: 'spring', damping: 24, stiffness: 320 }}
        className={`fixed z-50 w-[calc(100vw-2rem)] sm:w-auto ${POSITION_CLASSES[styleConfig.position]}`}
      >
        {cardInner}
      </motion.div>
    </AnimatePresence>
  );
};
