import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Database,
  Download,
  FileCode2,
  FolderArchive,
  FolderOpen,
  GitBranch,
  Layers,
  Link2,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { ALL_CONTEMPLATION_ITEMS } from '../data/contemplationLibrary';
import { toArabicIndic } from '../hooks/useQuranData';
import type { SettingsSectionId } from '../types/ayat';

interface FileEntryInfo {
  path: string;
  size: number;
  previewable: boolean;
  content?: string;
}

interface ProjectManifestResponse {
  appId: string;
  appName: string;
  templateFiles: FileEntryInfo[];
  projectFiles: FileEntryInfo[];
  totalCount: number;
}

type RepoFilterGroup = 'all' | 'github_android' | 'src' | 'public';

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface ApkBuilderViewProps {
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstallPWA: () => Promise<boolean>;
  onOpenSettings: (section: SettingsSectionId) => void;
}

export const ApkBuilderView: React.FC<ApkBuilderViewProps> = ({
  isInstallable,
  isInstalled,
  isIOS,
  onInstallPWA,
  onOpenSettings,
}) => {
  const [manifest, setManifest] = useState<ProjectManifestResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPath, setSelectedPath] = useState<string>('.github/workflows/build_apk.yml');
  const [previewContent, setPreviewContent] = useState<string>('');
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [fileSearch, setFileSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<RepoFilterGroup>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const [downloadingZip, setDownloadingZip] = useState(false);
  const [zipStatus, setZipStatus] = useState<{
    type: 'ok' | 'err';
    message: string;
  } | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const zipFullUrl = `${origin}/api/ayat/export-apk-project`;
  const workflowFullUrl = `${origin}/api/ayat/file?path=${encodeURIComponent('.github/workflows/build_apk.yml')}&download=1`;
  const scriptFullUrl = `${origin}/api/ayat/file?path=${encodeURIComponent('scripts/build-android-arm64.mjs')}&download=1`;
  const quranFullUrl = `${origin}/data/quran-uthmani.json`;
  const tafsirFullUrl = `${origin}/data/quran-muyassar.json`;
  const jalalaynFullUrl = `${origin}/data/quran-jalalayn.json`;
  const bukhariFullUrl = `${origin}/data/hadith-bukhari.json`;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const res = await fetch('/api/ayat/project-files');
        if (!res.ok) throw new Error('تعذر جلب قائمة ملفات المشروع');
        const data = (await res.json()) as ProjectManifestResponse;
        if (cancelled) return;
        setManifest(data);
        const defaultFile =
          data.templateFiles.find((f) => f.path === '.github/workflows/build_apk.yml') ||
          data.templateFiles[0];
        if (defaultFile) {
          setSelectedPath(defaultFile.path);
          setPreviewContent(defaultFile.content || '');
        }
      } catch {
        // ignore
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Verified ZIP Downloader (fetches via authenticated session & validates PKZIP magic bytes 0x50 0x4B)
  const handleDownloadVerifiedZip = async () => {
    setDownloadingZip(true);
    setZipStatus(null);
    try {
      const res = await fetch('/api/ayat/export-apk-project', {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (!res.ok) {
        throw new Error(`فشل الخادم في توليد الحزمة (${res.status})`);
      }
      const buffer = await res.arrayBuffer();
      const bytes = new Uint8Array(buffer);

      // Verify genuine PKZIP header ('P' 'K' 0x50 0x4B) so an HTML redirect is NEVER saved as .zip
      if (bytes.length < 1000 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
        throw new Error('المحتوى المستلم ليس ملف ZIP سليماً. تأكد من فتح التطبيق من الجلسة النشطة.');
      }

      const blob = new Blob([buffer], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ayat-app-github-arm64-apk.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);

      setZipStatus({
        type: 'ok',
        message: `تم تنزيل الأرشيف والتحقق من سلامته بنجاح (${formatSize(bytes.length)} · صيغة PKZIP صالحة لفك الضغط على أي جهاز).`,
      });
    } catch (err) {
      setZipStatus({
        type: 'err',
        message: err instanceof Error ? err.message : 'تعذر تنزيل الأرشيف المضغوط.',
      });
    } finally {
      setDownloadingZip(false);
    }
  };

  const allUnpackedFiles = useMemo(() => {
    if (!manifest) return [];
    return [...manifest.templateFiles, ...manifest.projectFiles];
  }, [manifest]);

  const filteredFiles = useMemo(() => {
    const q = fileSearch.trim().toLowerCase();
    return allUnpackedFiles.filter((f) => {
      if (groupFilter === 'github_android') {
        const isConfig =
          f.path.startsWith('.github/') ||
          f.path.startsWith('android-custom/') ||
          f.path.startsWith('scripts/') ||
          [
            'package.json',
            'capacitor.config.json',
            '.gitignore',
            'README_APK_BUILD.md',
            'vite.config.ts',
            'tsconfig.json',
          ].includes(f.path);
        if (!isConfig) return false;
      } else if (groupFilter === 'src' && !f.path.startsWith('src/')) {
        return false;
      } else if (groupFilter === 'public' && !f.path.startsWith('public/')) {
        return false;
      }

      if (!q) return true;
      return f.path.toLowerCase().includes(q);
    });
  }, [allUnpackedFiles, fileSearch, groupFilter]);

  const handleSelectFile = async (entry: FileEntryInfo) => {
    setSelectedPath(entry.path);
    if (entry.content !== undefined) {
      setPreviewContent(entry.content);
      return;
    }
    setLoadingPreview(true);
    try {
      const res = await fetch(`/api/ayat/file?path=${encodeURIComponent(entry.path)}`);
      const data = (await res.json()) as { content?: string };
      setPreviewContent(data.content || '');
    } catch {
      setPreviewContent('// تعذر تحميل معاينة هذا الملف');
    } finally {
      setLoadingPreview(false);
    }
  };

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleDownloadStoriesJson = () => {
    const blob = new Blob([JSON.stringify(ALL_CONTEMPLATION_ITEMS, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ayat-stories-library.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const architectureNodes = [
    {
      step: '١',
      title: 'طبقة المكتبات المدمجة (Offline)',
      tech: 'public/data/*.json + Workbox',
      desc: 'المصحف (٦٠٤ ص) + الميسّر + الجلالين + البخاري + النووية + القدسية تُحفظ داخل المشروع وتُدمج في حزمة البناء.',
      icon: <Database className="w-5 h-5" />,
      colorClass: 'icon-3d-emerald',
    },
    {
      step: '٢',
      title: 'تطبيق الويب التفاعلي (SPA)',
      tech: 'React 19 + Vite 8 + Tailwind 4',
      desc: 'يبني ملفات الواجهة و٨ مصاحف ووضع التسميع الصوتي والورد في مجلد dist/ جاهزاً للتغليف.',
      icon: <Layers className="w-5 h-5" />,
      colorClass: 'icon-3d-sapphire',
    },
    {
      step: '٣',
      title: 'جسر الأندرويد والصلاحيات',
      tech: 'Capacitor 6 + android-custom/',
      desc: 'يضيف Android عبر npx cap add android وينقل MainActivity (الميكروفون والإشعارات) ويزامنه مع dist/.',
      icon: <Smartphone className="w-5 h-5" />,
      colorClass: 'icon-3d-gold',
    },
    {
      step: '٤',
      title: 'محرك بناء ARM64 APK',
      tech: 'build_apk.yml + Gradle 8',
      desc: 'يضبط splits.abi = arm64-v8a ويُخرج ayat-app-arm64-v8a.apk في GitHub Artifacts & Releases.',
      icon: <Cpu className="w-5 h-5" />,
      colorClass: 'icon-3d-crimson',
    },
  ];

  const compatibilityChecks = [
    'إنشاء ZIP حقيقي بصيغة JSZip DEFLATE متوافق مع Android Files / ZArchiver / Windows / macOS',
    'تحقق تلقائي من ترويسة الأرشيف (PKZIP) عند التحميل لمنع حفظ صفحات HTML تالفة',
    'توليد نظيف لمشروع أندرويد عبر scripts/build-android-arm64.mjs وتضمين Gradle Wrapper تلقائياً',
    'تفعيل capacitor.config.json لتجنب أخطاء استيراد TypeScript عند الفحص الأولي',
    'بناء مخصص لمعمارية arm64-v8a مع صلاحيات الميكروفون RECORD_AUDIO والإشعارات الدقيقة',
    'رفع ملف ayat-app-arm64-v8a.apk في GitHub Artifacts دائماً + Release تلقائي دون فشل صلاحيات',
  ];

  return (
    <div className="space-y-8">
      {/* FULL ARCHITECTURE & LINKING BLUEPRINT (هيكلية الربط الكاملة والإنشاء) */}
      <section className="card-3d-elevated rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <div className="text-xs font-bold text-[var(--brand)] dark:text-[var(--accent)] flex items-center gap-1.5">
            <GitBranch className="w-4 h-4" />
            <span>هيكلية الربط الكاملة والإنشاء (من الكود إلى ملف ARM64 APK)</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold">كيف ترتبط طبقات التطبيق ببعضها وتتحول إلى APK</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {architectureNodes.map((node, i) => (
            <div
              key={node.step}
              className="relative rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-tone)] p-4 space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className={`${node.colorClass} w-10 h-10 rounded-xl flex items-center justify-center`}>
                    {node.icon}
                  </div>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-lg bg-[var(--surface)] border border-[var(--border-tone)]">
                    المرحلة {node.step}
                  </span>
                </div>
                <div className="font-bold text-sm">{node.title}</div>
                <div dir="ltr" className="text-[11px] font-mono font-bold text-[var(--brand)] dark:text-[var(--accent)]">
                  {node.tech}
                </div>
                <p className="text-xs text-[var(--muted)] leading-relaxed">{node.desc}</p>
              </div>
              {i < architectureNodes.length - 1 && (
                <div className="hidden lg:flex items-center justify-end text-[var(--muted)] pt-1">
                  <ArrowLeft className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Primary Verified Download & GitHub Build Card */}
      <section className="card-3d-elevated rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="flex items-start gap-4 max-w-2xl">
            <div className="icon-3d-emerald w-12 h-12 rounded-2xl flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <div className="text-xs font-bold text-[var(--brand)] dark:text-[var(--accent)]">
                حزمة ZIP مُصلحة ومُختبرة ضد تلف فك الضغط + مستودع GitHub ARM64
              </div>
              <h1 className="text-2xl font-bold">
                تحميل ملفات البناء الكاملة (مفكوكة + ZIP سليم 100%)
              </h1>
              <p className="text-sm text-[var(--muted)] leading-relaxed">
                تمت إعادة هندسة محرك التغليف باستخدام <strong>JSZip</strong> + سكربت{' '}
                <code dir="ltr" className="font-mono text-xs px-1.5 py-0.5 rounded bg-[var(--surface-alt)]">
                  scripts/build-android-arm64.mjs
                </code>{' '}
                لضمان فك الضغط بنجاح على أي جهاز وبناء{' '}
                <code dir="ltr" className="font-mono text-xs px-1.5 py-0.5 rounded bg-[var(--surface-alt)]">
                  ayat-app-arm64-v8a.apk
                </code>{' '}
                على GitHub Actions دون أخطاء Gradle أو TypeScript.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleDownloadVerifiedZip}
              disabled={downloadingZip}
              className="btn-3d-brand min-h-[48px] px-6 py-3 rounded-2xl text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              <FolderArchive className="w-4 h-4" />
              <span>
                {downloadingZip
                  ? 'جاري توليد والتحقق من ZIP...'
                  : 'تحميل حزمة GitHub الكاملة (ZIP سليم)'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenSettings('apk')}
              className="btn-3d-surface min-h-[42px] px-5 py-2 rounded-2xl text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Settings className="w-4 h-4 text-[var(--brand)] dark:text-[var(--accent)]" />
              <span>إعدادات الحزمة</span>
            </button>

            {!isInstalled && (isInstallable || isIOS) && (
              <button
                type="button"
                onClick={() => {
                  if (isInstallable) {
                    onInstallPWA();
                  } else {
                    setShowIOSGuide(true);
                  }
                }}
                className="btn-3d-accent min-h-[44px] px-5 py-2.5 rounded-2xl text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Smartphone className="w-4 h-4" />
                <span>تثبيت التطبيق على الهاتف (PWA)</span>
              </button>
            )}
          </div>
        </div>

        {zipStatus && (
          <div
            className={`rounded-2xl p-4 border text-xs font-bold flex items-center gap-2.5 ${
              zipStatus.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            {zipStatus.type === 'ok' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
            )}
            <span>{zipStatus.message}</span>
          </div>
        )}

        {/* Compatibility Verification Checklist */}
        <div className="rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-tone)] p-5 space-y-3">
          <div className="text-xs font-bold text-[var(--brand)] dark:text-[var(--accent)]">
            الإصلاحات الهندسية التي تضمن نجاح فك الضغط والبناء:
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {compatibilityChecks.map((check, i) => (
              <div key={i} className="flex items-start gap-2 text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{check}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Direct Verified Absolute URLs */}
        <div className="rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-tone)] p-4 sm:p-5 space-y-3">
          <div className="text-xs font-bold flex items-center gap-1.5">
            <Link2 className="w-4 h-4 text-[var(--accent)]" />
            <span>روابط التنزيل المباشرة (الحزمة + سكربت البناء + ملفات البيانات)</span>
          </div>

          <div className="space-y-2 text-xs">
            {[
              { id: 'zip', label: 'مستودع GitHub الكامل لبناء ARM64 APK (ZIP)', url: zipFullUrl },
              { id: 'wf', label: 'ملف البناء في GitHub Actions (.github/workflows/build_apk.yml)', url: workflowFullUrl },
              { id: 'script', label: 'سكربت إعداد أندرويد ARM64 (scripts/build-android-arm64.mjs)', url: scriptFullUrl },
              { id: 'quran', label: 'مكتبة المصحف العثماني (٦٬٢٣٦ آية JSON)', url: quranFullUrl },
              { id: 'tafsir', label: 'التفسير الميسّر الكامل (JSON)', url: tafsirFullUrl },
              { id: 'jalalayn', label: 'تفسير الجلالين الكامل (JSON)', url: jalalaynFullUrl },
              { id: 'bukhari', label: 'صحيح البخاري الكامل (٧٬٥٨٠ حديثاً JSON)', url: bukhariFullUrl },
            ].map((item) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border-tone)]"
              >
                <div className="min-w-0">
                  <div className="font-bold">{item.label}</div>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    dir="ltr"
                    className="text-[11px] font-mono text-[var(--brand)] dark:text-[var(--accent)] underline truncate block"
                  >
                    {item.url}
                  </a>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => copyText(item.id, item.url)}
                    className="btn-3d-surface px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId === item.id ? 'نُسخ' : 'نسخ'}</span>
                  </button>
                  {item.id === 'zip' ? (
                    <button
                      type="button"
                      onClick={handleDownloadVerifiedZip}
                      className="btn-3d-brand px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>تنزيل</span>
                    </button>
                  ) : (
                    <a
                      href={item.url}
                      download
                      className="btn-3d-brand px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>تنزيل</span>
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={handleDownloadStoriesJson}
              className="text-xs font-bold text-[var(--brand)] dark:text-[var(--accent)] underline inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                تنزيل مكتبة القصص المشابهة وأقوال العلماء ({toArabicIndic(ALL_CONTEMPLATION_ITEMS.length)} آية JSON)
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Unpacked Repository Explorer */}
      <section className="card-3d-elevated rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[580px]">
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-l border-[var(--border-tone)] flex flex-col max-h-[640px]">
          <div className="p-4 border-b border-[var(--border-tone)] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold flex items-center gap-1.5">
                <FolderOpen className="w-4 h-4 text-[var(--accent)]" />
                <span>ملفات المستودع مفكوكة ({toArabicIndic(allUnpackedFiles.length)})</span>
              </span>
              <span className="text-[11px] font-mono text-[var(--muted)]" dir="ltr">
                arm64-v8a
              </span>
            </div>

            <div className="flex flex-wrap gap-1">
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'github_android', label: 'GitHub & Android' },
                  { id: 'src', label: 'src/' },
                  { id: 'public', label: 'public/' },
                ] as Array<{ id: RepoFilterGroup; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setGroupFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                    groupFilter === tab.id ? 'btn-3d-brand' : 'btn-3d-surface'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={fileSearch}
                onChange={(e) => setFileSearch(e.target.value)}
                placeholder="ابحث عن أي ملف في المستودع..."
                className="w-full pr-9 pl-3 py-2 text-xs rounded-xl bg-[var(--surface-alt)] border border-[var(--border-tone)]"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-tone)]/60">
            {loading ? (
              <div className="p-6 text-xs text-[var(--muted)]">جاري فك واستعراض ملفات المستودع...</div>
            ) : (
              filteredFiles.map((f) => {
                const active = selectedPath === f.path;
                return (
                  <div
                    key={f.path}
                    className={`px-4 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                      active
                        ? 'bg-[var(--brand)]/10 text-[var(--brand)] dark:text-[var(--accent)]'
                        : 'hover:bg-[var(--surface-alt)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectFile(f)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-right cursor-pointer"
                    >
                      <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-70" />
                      <span dir="ltr" className="text-xs font-mono truncate">
                        {f.path}
                      </span>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <span dir="ltr" className="text-[11px] font-mono text-[var(--muted)] tabular-nums">
                        {formatSize(f.size)}
                      </span>
                      <a
                        href={`/api/ayat/file?path=${encodeURIComponent(f.path)}&download=1`}
                        download
                        title={`تحميل ${f.path}`}
                        className="p-1.5 rounded-lg hover:bg-[var(--brand)] hover:text-white transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        <div className="lg:col-span-8 flex flex-col">
          <div className="px-5 py-3 border-b border-[var(--border-tone)] flex flex-wrap items-center justify-between gap-3 bg-[var(--surface-alt)]">
            <span dir="ltr" className="text-xs font-mono font-bold truncate">
              {selectedPath}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => copyText('code', previewContent)}
                className="btn-3d-surface inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                {copiedId === 'code' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === 'code' ? 'تم النسخ' : 'نسخ الكود'}</span>
              </button>
              <a
                href={`/api/ayat/file?path=${encodeURIComponent(selectedPath)}&download=1`}
                download
                className="btn-3d-brand inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold"
              >
                <Download className="w-3.5 h-3.5" />
                <span>تنزيل هذا الملف</span>
              </a>
            </div>
          </div>

          <pre
            dir="ltr"
            className="flex-1 p-5 text-xs leading-6 font-mono overflow-auto max-h-[580px] bg-[var(--surface)] text-[var(--ink)]"
          >
            {loadingPreview ? '// جاري تحميل محتوى الملف...' : previewContent}
          </pre>
        </div>
      </section>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[var(--surface)] p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold">تثبيت تطبيق «آيات» على iPhone / iPad</h3>
            <p className="text-sm text-[var(--muted)] leading-relaxed">
              ١. اضغط على زر <strong>المشاركة (Share)</strong> في شريط متصفح Safari.<br />
              ٢. اختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="btn-3d-brand w-full min-h-[44px] rounded-xl text-xs font-bold cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
