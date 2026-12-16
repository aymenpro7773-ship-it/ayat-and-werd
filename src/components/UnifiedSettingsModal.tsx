import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  BellOff,
  BookOpen,
  Check,
  FolderArchive,
  Headphones,
  Minus,
  Palette,
  Plus,
  Settings,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { ALL_CONTEMPLATION_ITEMS, THEME_CATEGORIES } from '../data/contemplationLibrary';
import {
  FONT_OPTIONS,
  MUSHAF_EDITION_PRESETS,
  ORNAMENT_OPTIONS,
  THEME_PRESETS,
  TOP_RECITERS,
} from '../data/reciters';
import { toArabicIndic } from '../hooks/useQuranData';
import type {
  AppearanceConfig,
  NotificationColor,
  NotificationPosition,
  NotificationShape,
  NotificationSize,
  NotificationStyleConfig,
  SettingsSectionId,
  ThemeCategory,
  UserProgress,
  WirdConfig,
} from '../types/ayat';
import { CustomNotificationBanner } from './CustomNotificationBanner';

interface UnifiedSettingsModalProps {
  open: boolean;
  initialSection: SettingsSectionId;
  config: WirdConfig;
  progress: UserProgress;
  onClose: () => void;
  onUpdateConfig: (patch: Partial<WirdConfig>) => void;
  onUpdateAppearance: (patch: Partial<AppearanceConfig>) => void;
  onUpdateNotificationStyle: (patch: Partial<NotificationStyleConfig>) => void;
  onSetFontSize: (size: UserProgress['mushafFontSize']) => void;
  onOpenApkTab: () => void;
  onTriggerTestNotification: () => void;
}

const SECTIONS: Array<{
  id: SettingsSectionId;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: 'appearance', label: 'المظهر والثيم الأبيض', icon: <Palette className="w-4 h-4" /> },
  { id: 'mushaf', label: 'المصحف والقراءة', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'notifications', label: 'الإشعارات والتنبيهات', icon: <Bell className="w-4 h-4" /> },
  { id: 'wird', label: 'الورد اليومي', icon: <Target className="w-4 h-4" /> },
  { id: 'audio', label: 'الصوت والقراء العشرة', icon: <Headphones className="w-4 h-4" /> },
  { id: 'apk', label: 'ملفات APK والتخزين', icon: <FolderArchive className="w-4 h-4" /> },
];

const DAILY_COUNT_OPTIONS = [10, 20, 30, 40, 50];

export const UnifiedSettingsModal: React.FC<UnifiedSettingsModalProps> = ({
  open,
  initialSection,
  config,
  progress,
  onClose,
  onUpdateConfig,
  onUpdateAppearance,
  onUpdateNotificationStyle,
  onSetFontSize,
  onOpenApkTab,
  onTriggerTestNotification,
}) => {
  const [section, setSection] = useState<SettingsSectionId>(initialSection);
  const [notifPermission, setNotifPermission] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  useEffect(() => {
    if (open) {
      setSection(initialSection);
    }
  }, [open, initialSection]);

  if (!open) return null;

  const previewItem = ALL_CONTEMPLATION_ITEMS[0];

  const toggleCategory = (cat: ThemeCategory) => {
    const exists = config.preferredCategories.includes(cat);
    const next = exists
      ? config.preferredCategories.filter((c) => c !== cat)
      : [...config.preferredCategories, cat];
    if (next.length > 0) {
      onUpdateConfig({ preferredCategories: next });
    }
  };

  const requestSystemNotification = async () => {
    if (typeof Notification === 'undefined') {
      setNotifPermission('unsupported');
      return;
    }
    const res = await Notification.requestPermission();
    setNotifPermission(res);
    if (res === 'granted') {
      onUpdateConfig({ notificationsEnabled: true });
      onTriggerTestNotification();
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        key="settings-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-md p-0 sm:p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="مركز الإعدادات الموحد"
      >
        <motion.div
          key="settings-panel"
          initial={{ y: 40, opacity: 0, scale: 0.96 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 40, opacity: 0, scale: 0.96 }}
          transition={{ type: 'spring', damping: 28, stiffness: 320 }}
          className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-t-[28px] sm:rounded-[28px] bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-tone)] shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
        {/* Top Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-tone)] bg-[var(--surface)] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="icon-3d-emerald w-10 h-10 rounded-2xl flex items-center justify-center shrink-0">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">مركز الإعدادات الشامل</h2>
              <p className="text-xs text-[var(--muted)]">
                جميع إعدادات التطبيق والمصحف والإشعارات والورد والقراء في مكان واحد منظم
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الإعدادات"
            className="btn-3d-surface w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Strip */}
        <div className="px-4 sm:px-6 py-3 border-b border-[var(--border-tone)] bg-[var(--surface-alt)]/70 flex items-center gap-2 overflow-x-auto shrink-0">
          {SECTIONS.map((s) => {
            const active = section === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSection(s.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'btn-3d-brand' : 'btn-3d-surface'
                }`}
              >
                {s.icon}
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
          {/* 1. Appearance & White Theme */}
          {section === 'appearance' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <div className="text-sm font-bold">اختر ثيم التطبيق (بما في ذلك الثيم الأبيض النقي المشرق)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {THEME_PRESETS.map((preset) => {
                    const active = config.appearance.themeId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onUpdateAppearance({ themeId: preset.id })}
                        className={`p-3.5 rounded-2xl border-2 text-right flex items-center justify-between gap-3 transition-all cursor-pointer ${
                          active
                            ? 'border-[var(--brand)] bg-[var(--surface-alt)] shadow-sm'
                            : 'border-[var(--border-tone)] hover:border-[var(--accent)]/60 bg-[var(--surface)]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-12 h-12 rounded-2xl border border-black/15 shrink-0 flex items-center justify-center shadow-sm"
                            style={{ background: preset.swatchGradient }}
                          >
                            <div
                              className="w-5 h-5 rounded-full border-2 shadow-xs"
                              style={{
                                backgroundColor: preset.swatchBrand,
                                borderColor: preset.swatchAccent,
                              }}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{preset.name}</div>
                            <div className="text-[11px] text-[var(--muted)] truncate">
                              {preset.subtitle}
                            </div>
                          </div>
                        </div>
                        {active && <Check className="w-4 h-4 text-[var(--brand)] dark:text-[var(--accent)] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-[var(--border-tone)]">
                <div className="text-sm font-bold">خط الآيات القرآنية</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {FONT_OPTIONS.map((f) => {
                    const active = config.appearance.quranFont === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => onUpdateAppearance({ quranFont: f.id })}
                        className={`p-3.5 rounded-2xl text-center space-y-1 cursor-pointer ${
                          active ? 'btn-3d-brand' : 'btn-3d-surface'
                        }`}
                      >
                        <div className={`${f.className} text-xl`}>بِسْمِ ٱللَّهِ</div>
                        <div className="text-xs font-bold">{f.label}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 2. Mushaf Settings */}
          {section === 'mushaf' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <div className="text-sm font-bold">اختر شكل وثيم صفحات المصحف (٨ إصدارات حقيقية متميزة)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {MUSHAF_EDITION_PRESETS.map((m) => {
                    const active = config.appearance.mushafView === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          onUpdateAppearance({ mushafView: m.id, ornament: m.ornament })
                        }
                        className={`p-4 rounded-2xl text-right flex items-center justify-between gap-3 cursor-pointer ${
                          active ? 'btn-3d-crimson' : 'btn-3d-surface'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-10 h-10 rounded-xl border-2 shrink-0 flex items-center justify-center text-xs font-bold"
                            style={{
                              backgroundColor: m.paperBg,
                              borderColor: m.borderHex,
                              color: m.accentHex,
                            }}
                          >
                            آ
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{m.name}</div>
                            <div className={`text-[11px] truncate ${active ? 'text-white/85' : 'text-[var(--muted)]'}`}>
                              {m.subtitle}
                            </div>
                          </div>
                        </div>
                        {active && <Check className="w-4 h-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-[var(--border-tone)]">
                <div className="text-sm font-bold flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[var(--accent)]" />
                  <span>زخرفة الإطار حول المصحف</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {ORNAMENT_OPTIONS.map((orn) => {
                    const active = config.appearance.ornament === orn.id;
                    return (
                      <button
                        key={orn.id}
                        type="button"
                        onClick={() => onUpdateAppearance({ ornament: orn.id })}
                        className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                          active ? 'btn-3d-brand' : 'btn-3d-surface'
                        }`}
                      >
                        {orn.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[var(--border-tone)]">
                <div className="space-y-2">
                  <div className="text-sm font-bold">حجم خط المصحف</div>
                  <div className="grid grid-cols-4 gap-2">
                    {(['sm', 'md', 'lg', 'xl'] as const).map((sz, i) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => onSetFontSize(sz)}
                        className={`min-h-[42px] rounded-xl text-xs font-bold cursor-pointer ${
                          progress.mushafFontSize === sz ? 'btn-3d-crimson' : 'btn-3d-surface'
                        }`}
                      >
                        {['صغير', 'متوسط', 'كبير', 'أكبر'][i]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-sm font-bold">طريقة عرض التفسير والشرح في المصحف</div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateAppearance({ showInlineTafsir: !config.appearance.showInlineTafsir })
                    }
                    className={`w-full min-h-[42px] px-4 rounded-xl text-xs font-bold cursor-pointer flex items-center justify-between ${
                      config.appearance.showInlineTafsir ? 'btn-3d-brand' : 'btn-3d-surface'
                    }`}
                  >
                    <span>
                      {config.appearance.showInlineTafsir
                        ? 'عرض التفسير أسفل الصفحة + نافذة الضغط المطول'
                        : 'مصحف نقي واسع (الشرح ينبثق بالضغط المطول)'}
                    </span>
                    <Check className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 3. Smart Notifications Customization */}
          {section === 'notifications' && (
            <div className="space-y-6">
              {/* Instant Master Switches: Daily Verses + Sequential Wird Ayahs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateConfig({ notificationsEnabled: !config.notificationsEnabled })
                  }
                  className={`p-4 rounded-2xl text-right flex items-center justify-between gap-3 cursor-pointer ${
                    config.notificationsEnabled ? 'btn-3d-brand' : 'btn-3d-surface'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold">إشعارات الآيات اليومية</div>
                    <div className={`text-[11px] ${config.notificationsEnabled ? 'text-white/85' : 'text-[var(--muted)]'}`}>
                      {config.notificationsEnabled ? 'مفعّلة حسب جدولك الذكي' : 'متوقفة حالياً'}
                    </div>
                  </div>
                  {config.notificationsEnabled ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateConfig({
                      wirdAyahNotificationsEnabled: !config.wirdAyahNotificationsEnabled,
                    })
                  }
                  className={`p-4 rounded-2xl text-right flex items-center justify-between gap-3 cursor-pointer ${
                    config.wirdAyahNotificationsEnabled ? 'btn-3d-accent' : 'btn-3d-surface'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold">إشعار الورد آية بعد آية</div>
                    <div className={`text-[11px] ${config.wirdAyahNotificationsEnabled ? 'text-amber-950/80' : 'text-[var(--muted)]'}`}>
                      {config.wirdAyahNotificationsEnabled
                        ? 'مفعّل بالتتابع من موضع التوقف'
                        : 'اضغط للتفعيل'}
                    </div>
                  </div>
                  {config.wirdAyahNotificationsEnabled ? (
                    <Bell className="w-5 h-5" />
                  ) : (
                    <BellOff className="w-5 h-5" />
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="space-y-2">
                  <label className="text-xs font-bold block">عدد الآيات اليومية (١٠ – ٥٠)</label>
                  <div className="flex flex-wrap gap-1.5">
                    {DAILY_COUNT_OPTIONS.map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => onUpdateConfig({ dailyNotificationCount: num })}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer tabular-nums ${
                          config.dailyNotificationCount === num ? 'btn-3d-brand' : 'btn-3d-surface'
                        }`}
                      >
                        {toArabicIndic(num)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold block">ساعات الهدوء والنوم</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={config.quietStart}
                      onChange={(e) => onUpdateConfig({ quietStart: e.target.value })}
                      className="flex-1 px-3 py-2 text-xs rounded-xl bg-[var(--surface-alt)] border border-[var(--border-tone)]"
                    />
                    <span className="text-xs text-[var(--muted)]">إلى</span>
                    <input
                      type="time"
                      value={config.quietEnd}
                      onChange={(e) => onUpdateConfig({ quietEnd: e.target.value })}
                      className="flex-1 px-3 py-2 text-xs rounded-xl bg-[var(--surface-alt)] border border-[var(--border-tone)]"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold block">مدة بقاء الإشعار وإذن الجهاز</label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { sec: 6, label: '٦ ث' },
                      { sec: 10, label: '١٠ ث' },
                      { sec: 15, label: '١٥ ث' },
                      { sec: 0, label: 'يدوي' },
                    ].map((d) => (
                      <button
                        key={d.sec}
                        type="button"
                        onClick={() => onUpdateNotificationStyle({ durationSeconds: d.sec })}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                          config.notificationStyle.durationSeconds === d.sec
                            ? 'btn-3d-brand'
                            : 'btn-3d-surface'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={requestSystemNotification}
                      className="btn-3d-accent px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      {notifPermission === 'granted' ? 'مفعّل' : 'تفعيل تنبيهات الجهاز'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-[var(--border-tone)]">
                <div className="space-y-2">
                  <div className="text-xs font-bold">الشكل</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'card', label: 'بطاقة' },
                        { id: 'slim', label: 'رشيق' },
                        { id: 'ornate', label: 'مذهّب' },
                        { id: 'floating', label: 'عائم' },
                      ] as Array<{ id: NotificationShape; label: string }>
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onUpdateNotificationStyle({ shape: s.id })}
                        className={`px-2.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                          config.notificationStyle.shape === s.id ? 'btn-3d-brand' : 'btn-3d-surface'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold">الحجم</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'sm', label: 'صغير' },
                        { id: 'md', label: 'وسط' },
                        { id: 'lg', label: 'كبير' },
                      ] as Array<{ id: NotificationSize; label: string }>
                    ).map((sz) => (
                      <button
                        key={sz.id}
                        type="button"
                        onClick={() => onUpdateNotificationStyle({ size: sz.id })}
                        className={`px-2 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                          config.notificationStyle.size === sz.id ? 'btn-3d-brand' : 'btn-3d-surface'
                        }`}
                      >
                        {sz.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold">اللون</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'emerald', label: 'زمردي' },
                        { id: 'ivory', label: 'عاجي' },
                        { id: 'lapis', label: 'أزرق' },
                        { id: 'gold', label: 'ذهبي' },
                        { id: 'night', label: 'ليلي' },
                      ] as Array<{ id: NotificationColor; label: string }>
                    ).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onUpdateNotificationStyle({ color: c.id })}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                          config.notificationStyle.color === c.id ? 'btn-3d-brand' : 'btn-3d-surface'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold">مكان الظهور والخط</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'top-center', label: 'أعلى الوسط' },
                        { id: 'top-right', label: 'أعلى اليمين' },
                        { id: 'bottom-center', label: 'أسفل الوسط' },
                        { id: 'bottom-left', label: 'أسفل اليسار' },
                      ] as Array<{ id: NotificationPosition; label: string }>
                    ).map((pos) => (
                      <button
                        key={pos.id}
                        type="button"
                        onClick={() => onUpdateNotificationStyle({ position: pos.id })}
                        className={`px-2 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer ${
                          config.notificationStyle.position === pos.id
                            ? 'btn-3d-brand'
                            : 'btn-3d-surface'
                        }`}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-[var(--border-tone)]">
                <div className="text-xs font-bold">الموضوعات المفضلة للتدبر</div>
                <div className="flex flex-wrap gap-1.5">
                  {THEME_CATEGORIES.map((cat) => {
                    const active = config.preferredCategories.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleCategory(cat)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                          active ? 'btn-3d-brand' : 'btn-3d-surface'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl bg-[var(--surface-alt)] border border-dashed border-[var(--border-tone)] p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold">معاينة حية لشكل ولون الإشعار</span>
                  <button
                    type="button"
                    onClick={() => {
                      onTriggerTestNotification();
                      onClose();
                    }}
                    className="btn-3d-brand px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    أرسل إشعار تجربة الآن
                  </button>
                </div>
                <div className="flex justify-center">
                  <CustomNotificationBanner
                    item={previewItem}
                    styleConfig={config.notificationStyle}
                    isPreview
                    onOpenStory={() => {}}
                    onPlayAyah={() => {}}
                    onDismiss={() => {}}
                  />
                </div>
              </div>
            </div>
          )}

          {/* 4. Daily Wird Settings */}
          {section === 'wird' && (
            <div className="space-y-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">مقدار الورد اليومي (كم صفحة تقرأ؟)</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateConfig({ dailyPagesGoal: Math.max(1, config.dailyPagesGoal - 1) })
                      }
                      className="btn-3d-surface w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="min-w-[70px] text-center text-sm font-bold tabular-nums">
                      {toArabicIndic(config.dailyPagesGoal)} صفحة
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateConfig({ dailyPagesGoal: Math.min(60, config.dailyPagesGoal + 1) })
                      }
                      className="btn-3d-surface w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {[1, 2, 4, 10, 20].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => onUpdateConfig({ dailyPagesGoal: p })}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold cursor-pointer ${
                        config.dailyPagesGoal === p ? 'btn-3d-brand' : 'btn-3d-surface'
                      }`}
                    >
                      {toArabicIndic(p)} {p === 1 ? 'صفحة' : 'صفحات'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-[var(--border-tone)]">
                <div className="text-sm font-bold">وقت التذكير اليومي بالورد</div>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="time"
                    value={config.wirdReminderTime}
                    onChange={(e) => onUpdateConfig({ wirdReminderTime: e.target.value })}
                    className="px-4 py-2.5 rounded-xl bg-[var(--surface-alt)] border border-[var(--border-tone)] text-sm font-mono font-bold"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateConfig({ wirdReminderEnabled: !config.wirdReminderEnabled })
                    }
                    className={`min-h-[44px] px-5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                      config.wirdReminderEnabled ? 'btn-3d-accent' : 'btn-3d-surface'
                    }`}
                  >
                    {config.wirdReminderEnabled ? 'التذكير اليومي مفعّل ✓' : 'تفعيل التذكير اليومي'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 5. Audio & Top 10 Reciters */}
          {section === 'audio' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <div className="text-sm font-bold">القارئ المعتمد للمصحف والإشعارات (أهم ١٠ قراء)</div>
                <p className="text-xs text-[var(--muted)]">
                  أي سورة أو آية تستمع إليها تُحفظ تلقائياً في ذاكرة الجهاز لتعمل معك بدون إنترنت لاحقاً.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {TOP_RECITERS.map((r) => {
                  const active = config.selectedReciterId === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onUpdateConfig({ selectedReciterId: r.id })}
                      className={`p-3.5 rounded-2xl text-right flex items-center justify-between gap-2 cursor-pointer ${
                        active ? 'btn-3d-brand' : 'btn-3d-surface'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{r.name}</div>
                        <div className={`text-[11px] truncate ${active ? 'text-white/80' : 'text-[var(--muted)]'}`}>
                          {r.style}
                        </div>
                      </div>
                      {active && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. APK Export & Storage */}
          {section === 'apk' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-tone)] p-5 space-y-3">
                <div className="text-sm font-bold">حزمة بناء Android APK الكاملة والبيانات المحفوظة</div>
                <p className="text-xs text-[var(--muted)] leading-relaxed">
                  يحتوي التطبيق محلياً على المصحف العثماني الكامل (٦٠٤ صفحات) والتفسير الميسّر والجلالين والأربعين النووية والقدسية وصحيح البخاري كاملاً، مع حزمة Capacitor + Gradle كاملة وجاهزة للبناء.
                </p>
                <div className="flex flex-wrap gap-3">
                  <a
                    href="/api/ayat/export-apk-project"
                    download="ayat-app-android-apk-source.zip"
                    className="btn-3d-brand min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2"
                  >
                    <FolderArchive className="w-4 h-4" />
                    <span>تنزيل حزمة APK المضغوطة (ZIP)</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenApkTab();
                    }}
                    className="btn-3d-surface min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    فتح مستعرض الملفات المفكوكة والروابط
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
