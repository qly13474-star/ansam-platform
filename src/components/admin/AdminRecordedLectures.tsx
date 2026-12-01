import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Video,
  Plus,
  Trash2,
  Radio,
  ExternalLink,
  Link2,
  BookOpen,
  Play,
  Lock,
  Unlock,
  Clock,
  Save,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { ExternalBroadcastSettings, RecordedLecture, TrackId, TrackOption } from '../../types';
import { parseVideoEmbedUrl } from '../../utils/videoEmbed';

/* -------------------------------------------------------------------------- */
/* Isolated External Broadcast Form (Typing never re-renders lecture catalog) */
/* -------------------------------------------------------------------------- */
interface ExternalBroadcastFormCardProps {
  initialBroadcast: ExternalBroadcastSettings;
  onSave: (
    updates: Partial<Omit<ExternalBroadcastSettings, 'updatedAt'>>
  ) => Promise<boolean>;
}

const ExternalBroadcastFormCard: React.FC<ExternalBroadcastFormCardProps> = memo(
  ({ initialBroadcast, onSave }) => {
    const [extTitle, setExtTitle] = useState(initialBroadcast.title);
    const [extUrl, setExtUrl] = useState(initialBroadcast.url);
    const [extPlatform, setExtPlatform] = useState(
      initialBroadcast.platformName || 'تلكرام / Google Meet'
    );
    const [extActive, setExtActive] = useState(initialBroadcast.isActive);
    const [extSaving, setExtSaving] = useState(false);
    const [extFeedback, setExtFeedback] = useState<string | null>(null);

    useEffect(() => {
      setExtTitle(initialBroadcast.title);
      setExtUrl(initialBroadcast.url);
      setExtPlatform(initialBroadcast.platformName || 'تلكرام / Google Meet');
      setExtActive(initialBroadcast.isActive);
    }, [
      initialBroadcast.title,
      initialBroadcast.url,
      initialBroadcast.platformName,
      initialBroadcast.isActive,
    ]);

    const handleSaveExternal = async (e: React.FormEvent) => {
      e.preventDefault();
      setExtFeedback(null);
      const trimmedUrl = extUrl.trim();
      if (extActive && (!trimmedUrl || !/^https?:\/\//i.test(trimmedUrl))) {
        setExtFeedback('يرجى إدخال رابط بث صحيح يبدأ بـ https:// قبل تفعيل الزر للطالبات.');
        return;
      }
      setExtSaving(true);
      const ok = await onSave({
        isActive: extActive,
        title: extTitle.trim() || 'بث مباشر مع الأستاذة أنسام الشريفي',
        url: trimmedUrl,
        platformName: extPlatform.trim() || 'تلكرام / Google Meet',
      });
      setExtSaving(false);
      setExtFeedback(
        ok
          ? extActive
            ? 'تم تفعيل البث الخارجي بنجاح — سيظهر زر «انضمي للبث المباشر الآن» فوراً في أعلى شاشة الطالبات.'
            : 'تم حفظ الإعدادات وإخفاء شريط البث الخارجي من شاشة الطالبات.'
          : 'تم الحفظ محلياً، تأكدي من اتصال الإنترنت لمزامنة Firestore.'
      );
    };

    const handleToggleExternalQuick = async () => {
      const nextActive = !extActive;
      const trimmedUrl = extUrl.trim();
      if (nextActive && (!trimmedUrl || !/^https?:\/\//i.test(trimmedUrl))) {
        setExtFeedback('أدخلي رابط البث الخارجي (https://...) أولاً ثم فعّلي الزر.');
        return;
      }
      setExtActive(nextActive);
      setExtSaving(true);
      await onSave({
        isActive: nextActive,
        title: extTitle.trim() || 'بث مباشر مع الأستاذة أنسام الشريفي',
        url: trimmedUrl,
        platformName: extPlatform.trim() || 'تلكرام / Google Meet',
      });
      setExtSaving(false);
      setExtFeedback(
        nextActive
          ? 'تم تفعيل شريط البث الخارجي فوراً للطالبات!'
          : 'تم إيقاف البث الخارجي وإخفاؤه من شاشة الطالبات.'
      );
    };

    return (
      <section className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/30 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#d4a373]/20 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#d4a373]">
              <Radio className="h-4 w-4" />
              <span>بث خارجي عند الحاجة (تلكرام / Google Meet)</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-white">
              شريط الانضمام للبث الخارجي المباشر
            </h2>
            <p className="text-xs text-slate-300">
              عند التفعيل فقط، يظهر للطالبات شريط بارز أعلى الصفحة الرئيسية يحتوي على زر «انضمي للبث المباشر الآن» يفتح رابطكِ الخارجي مباشرة.
            </p>
          </div>

          <button
            type="button"
            disabled={extSaving}
            onClick={() => void handleToggleExternalQuick()}
            className={`min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl px-5 text-xs sm:text-sm font-black transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              extActive
                ? 'bg-emerald-500 text-[#0d1f22] hover:bg-emerald-400'
                : 'bg-[#0d1f22] text-slate-200 border border-[#d4a373]/35 hover:border-[#d4a373]'
            }`}
          >
            <Radio className="h-4 w-4" />
            <span>{extActive ? 'مفعّل الآن (اضغطي للإيقاف)' : 'متوقف حالياً (اضغطي للتفعيل)'}</span>
          </button>
        </div>

        <form onSubmit={(e) => void handleSaveExternal(e)} className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-4">
            <label className="block text-xs font-bold text-slate-200 mb-1.5">
              عنوان البث الخارجي
            </label>
            <input
              type="text"
              value={extTitle}
              onChange={(e) => setExtTitle(e.target.value)}
              placeholder="مثال: مراجعة الفصل الثاني — مادة التغذية"
              className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/30 bg-[#0d1f22] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
            />
          </div>

          <div className="md:col-span-5">
            <label className="block text-xs font-bold text-slate-200 mb-1.5">
              رابط البث (تلكرام أو Google Meet)
            </label>
            <input
              type="url"
              dir="ltr"
              value={extUrl}
              onChange={(e) => setExtUrl(e.target.value)}
              placeholder="https://meet.google.com/xxx-xxxx-xxx أو https://t.me/..."
              className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/30 bg-[#0d1f22] px-3.5 text-left font-mono text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-slate-200 mb-1.5">
              المنصة (اختياري)
            </label>
            <input
              type="text"
              value={extPlatform}
              onChange={(e) => setExtPlatform(e.target.value)}
              placeholder="تلكرام / Google Meet"
              className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/30 bg-[#0d1f22] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
            />
          </div>

          <div className="md:col-span-12 flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2.5 text-xs font-bold text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={extActive}
                onChange={(e) => setExtActive(e.target.checked)}
                className="h-4 w-4 rounded accent-[#d4a373]"
              />
              <span>إظهار شريط البث الخارجي للطالبات الآن</span>
            </label>

            <button
              type="submit"
              disabled={extSaving}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#d4a373] to-[#b57e49] px-5 text-xs sm:text-sm font-black text-[#0d1f22] hover:brightness-105 cursor-pointer disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>{extSaving ? 'جاري الحفظ...' : 'حفظ إعدادات البث الخارجي'}</span>
            </button>
          </div>
        </form>

        {extFeedback && (
          <div className="rounded-xl bg-[#0d1f22] border border-[#d4a373]/30 px-4 py-2.5 text-xs font-bold text-[#e8c396]">
            {extFeedback}
          </div>
        )}
      </section>
    );
  }
);
ExternalBroadcastFormCard.displayName = 'ExternalBroadcastFormCard';

/* -------------------------------------------------------------------------- */
/* Isolated Add Recorded Lecture Form (Typing never re-renders lecture list)  */
/* -------------------------------------------------------------------------- */
interface AddRecordedLectureFormCardProps {
  tracks: TrackOption[];
  onAdd: (input: {
    subjectId: TrackId;
    chapter: string;
    title: string;
    description: string;
    videoUrl: string;
    durationLabel?: string;
    isFreePreview?: boolean;
  }) => void;
}

const AddRecordedLectureFormCard: React.FC<AddRecordedLectureFormCardProps> = memo(
  ({ tracks, onAdd }) => {
    const [subjectId, setSubjectId] = useState<TrackId>(tracks[0]?.id ?? 'nutrition');
    const [chapter, setChapter] = useState('الفصل الأول');
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [videoUrl, setVideoUrl] = useState('');
    const [durationLabel, setDurationLabel] = useState('');
    const [isFreePreview, setIsFreePreview] = useState(false);
    const [formFeedback, setFormFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
      null
    );

    const parsedPreview = useMemo(() => parseVideoEmbedUrl(videoUrl), [videoUrl]);

    const handleAddLecture = (e: React.FormEvent) => {
      e.preventDefault();
      setFormFeedback(null);

      if (!title.trim()) {
        setFormFeedback({ type: 'err', text: 'يرجى كتابة عنوان المحاضرة.' });
        return;
      }
      const parsed = parseVideoEmbedUrl(videoUrl);
      if (parsed.kind === 'invalid') {
        setFormFeedback({
          type: 'err',
          text: 'يرجى إدخال رابط فيديو صحيح يبدأ بـ https:// (YouTube غير مدرج أو Google Drive أو رابط مباشر).',
        });
        return;
      }

      onAdd({
        subjectId,
        chapter: chapter.trim() || 'الفصل الأول',
        title: title.trim(),
        description: description.trim() || 'محاضرة مسجلة ضمن منهج المراجعة المركزة.',
        videoUrl: videoUrl.trim(),
        durationLabel: durationLabel.trim() || undefined,
        isFreePreview,
      });

      setTitle('');
      setDescription('');
      setVideoUrl('');
      setDurationLabel('');
      setIsFreePreview(false);
      setFormFeedback({
        type: 'ok',
        text: 'تمت إضافة المحاضرة المسجلة ومزامنتها فوراً في Cloud Firestore!',
      });
    };

    return (
      <section className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/25 p-5 sm:p-6 space-y-5">
        <div className="space-y-1 border-b border-[#d4a373]/15 pb-4">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#d4a373]">
            <Video className="h-4 w-4" />
            <span>قسم المحاضرات المسجلة (بديل البث المباشر الداخلي)</span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-white">إضافة محاضرة مسجلة جديدة</h2>
          <p className="text-xs text-slate-300">
            يدعم روابط YouTube غير المدرج (Unlisted)، وروابط Google Drive، وروابط الفيديو المباشرة، مع عرض نظيف ومضمّن داخل التطبيق.
          </p>
        </div>

        <form onSubmit={handleAddLecture} className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-4">
            <label className="block text-xs font-bold text-slate-200 mb-1.5">المادة الدراسية</label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/30 bg-[#0d1f22] px-3.5 text-sm font-bold text-white focus:border-[#d4a373] focus:outline-none"
            >
              {tracks.map((track) => (
                <option key={track.id} value={track.id}>
                  {track.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-bold text-slate-200 mb-1.5">الفصل</label>
            <input
              type="text"
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              placeholder="مثال: الفصل الأول"
              className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/30 bg-[#0d1f22] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-bold text-slate-200 mb-1.5">
              المدة (اختياري)
            </label>
            <input
              type="text"
              value={durationLabel}
              onChange={(e) => setDurationLabel(e.target.value)}
              placeholder="مثال: 35 دقيقة"
              className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/30 bg-[#0d1f22] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
            />
          </div>

          <div className="md:col-span-6">
            <label className="block text-xs font-bold text-slate-200 mb-1.5">عنوان المحاضرة</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: المحاضرة الأولى — شرح العناصر الغذائية وحل المرشحات"
              className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/30 bg-[#0d1f22] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
            />
          </div>

          <div className="md:col-span-6">
            <label className="block text-xs font-bold text-slate-200 mb-1.5">
              رابط الفيديو (YouTube غير مدرج / Google Drive / مباشر)
            </label>
            <div className="relative">
              <input
                type="url"
                dir="ltr"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://youtu.be/... أو https://drive.google.com/file/d/..."
                className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/30 bg-[#0d1f22] pl-10 pr-3.5 text-left font-mono text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
              />
              <Link2 className="h-4 w-4 text-[#d4a373] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            {videoUrl.trim() && (
              <p
                className={`mt-1.5 text-[11px] font-bold ${
                  parsedPreview.kind === 'invalid' ? 'text-rose-300' : 'text-emerald-300'
                }`}
              >
                {parsedPreview.kind === 'invalid'
                  ? 'تأكدي أن الرابط يبدأ بـ https://'
                  : `تم التعرف تلقائياً على مصدر الفيديو: ${parsedPreview.providerLabel} — سيعمل داخل المشغّل النظيف`}
              </p>
            )}
          </div>

          <div className="md:col-span-12">
            <label className="block text-xs font-bold text-slate-200 mb-1.5">
              وصف مختصر للمحاضرة
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="ملخص سريع لأهم النقاط والأسئلة الوزارية التي تشرحها هذه المحاضرة..."
              className="w-full rounded-xl border border-[#d4a373]/30 bg-[#0d1f22] p-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
            />
          </div>

          <div className="md:col-span-12 flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2.5 text-xs font-bold text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={isFreePreview}
                onChange={(e) => setIsFreePreview(e.target.checked)}
                className="h-4 w-4 rounded accent-[#d4a373]"
              />
              <span>إتاحة هذه المحاضرة كمعاينة مجانية لجميع الطالبات (بدون الحاجة لكود تفعيل)</span>
            </label>

            <button
              type="submit"
              className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#1f5c59] to-[#26736f] border border-[#d4a373]/50 px-6 text-xs sm:text-sm font-black text-white hover:brightness-110 cursor-pointer"
            >
              <Plus className="h-4 w-4 text-[#d4a373]" />
              <span>حفظ وإضافة المحاضرة</span>
            </button>
          </div>
        </form>

        {formFeedback && (
          <div
            className={`rounded-xl px-4 py-3 text-xs font-bold border ${
              formFeedback.type === 'ok'
                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
            }`}
          >
            {formFeedback.text}
          </div>
        )}
      </section>
    );
  }
);
AddRecordedLectureFormCard.displayName = 'AddRecordedLectureFormCard';

/* -------------------------------------------------------------------------- */
/* Memoized Lecture Item Card (Local preview toggle isolates iframe renders)  */
/* -------------------------------------------------------------------------- */
interface AdminLectureRowCardProps {
  lecture: RecordedLecture;
  subjectLabel: string;
  canDelete: boolean;
  onDelete: (id: string) => void;
}

const AdminLectureRowCard: React.FC<AdminLectureRowCardProps> = memo(
  ({ lecture, subjectLabel, canDelete, onDelete }) => {
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const parsed = useMemo(() => parseVideoEmbedUrl(lecture.videoUrl), [lecture.videoUrl]);

    return (
      <div className="rounded-xl bg-[#0d1f22] border border-[#d4a373]/20 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span className="text-[#d4a373]">{subjectLabel}</span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-300 flex items-center gap-1">
                <BookOpen className="h-3 w-3 text-[#d4a373]" />
                {lecture.chapter}
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-emerald-300">{parsed.providerLabel}</span>
              {lecture.durationLabel && (
                <>
                  <span className="text-slate-600">·</span>
                  <span className="text-slate-300 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {lecture.durationLabel}
                  </span>
                </>
              )}
              <span className="text-slate-600">·</span>
              <span
                className={`inline-flex items-center gap-1 ${
                  lecture.isFreePreview ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {lecture.isFreePreview ? (
                  <>
                    <Unlock className="h-3 w-3" /> معاينة مجانية
                  </>
                ) : (
                  <>
                    <Lock className="h-3 w-3" /> بكود تفعيل المادة
                  </>
                )}
              </span>
            </div>

            <h4 className="text-sm sm:text-base font-black text-white">{lecture.title}</h4>
            {lecture.description && (
              <p className="text-xs text-slate-300 leading-relaxed">{lecture.description}</p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsPreviewOpen((prev) => !prev)}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#1f5c59] px-3.5 text-xs font-extrabold text-white hover:bg-[#27706c] cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 text-[#d4a373]" />
              <span>{isPreviewOpen ? 'إغلاق المعاينة' : 'معاينة الفيديو'}</span>
            </button>

            <a
              href={lecture.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[38px] inline-flex items-center justify-center rounded-xl border border-[#d4a373]/30 px-2.5 text-slate-300 hover:text-white"
              title="فتح الرابط الأصلي"
            >
              <ExternalLink className="h-4 w-4" />
            </a>

            {canDelete && (
              <button
                type="button"
                onClick={() => onDelete(lecture.id)}
                className="min-h-[38px] inline-flex items-center justify-center rounded-xl border border-rose-500/35 bg-rose-500/10 px-2.5 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                title="حذف المحاضرة"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {isPreviewOpen && parsed.kind !== 'invalid' && (
          <div className="rounded-xl overflow-hidden border border-[#d4a373]/30 bg-black aspect-video">
            {parsed.kind === 'direct' ? (
              <video
                src={parsed.embedUrl}
                controls
                controlsList="nodownload"
                className="w-full h-full object-contain"
              />
            ) : (
              <iframe
                src={parsed.embedUrl}
                title={lecture.title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
              />
            )}
          </div>
        )}
      </div>
    );
  }
);
AdminLectureRowCard.displayName = 'AdminLectureRowCard';

/* -------------------------------------------------------------------------- */
/* Main AdminRecordedLectures Container                                       */
/* -------------------------------------------------------------------------- */
export const AdminRecordedLectures: React.FC = memo(() => {
  const {
    db,
    canDelete,
    addRecordedLecture,
    deleteRecordedLecture,
    updateExternalBroadcast,
    getTrackName,
  } = usePlatform();

  const [filterSubject, setFilterSubject] = useState<'all' | TrackId>('all');

  const countsBySubject = useMemo(() => {
    const map: Record<string, number> = {};
    for (const l of db.recordedLectures) {
      map[l.subjectId] = (map[l.subjectId] ?? 0) + 1;
    }
    return map;
  }, [db.recordedLectures]);

  const filteredLectures = useMemo(() => {
    if (filterSubject === 'all') return db.recordedLectures;
    return db.recordedLectures.filter((l) => l.subjectId === filterSubject);
  }, [db.recordedLectures, filterSubject]);

  const handleDelete = useCallback(
    (id: string) => {
      deleteRecordedLecture(id);
    },
    [deleteRecordedLecture]
  );

  return (
    <div className="space-y-6">
      <ExternalBroadcastFormCard
        initialBroadcast={db.externalBroadcast}
        onSave={updateExternalBroadcast}
      />

      <AddRecordedLectureFormCard tracks={db.tracks} onAdd={addRecordedLecture} />

      <section className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/25 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-black text-white">
              المحاضرات المسجلة المنشورة ({filteredLectures.length})
            </h3>
            <p className="text-xs text-slate-400">
              مقسّمة حسب مواد الفنون التطبيقية الأربع ومزامنة فورياً مع جميع الطالبات
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterSubject('all')}
              className={`min-h-[36px] rounded-xl px-3 text-xs font-bold cursor-pointer ${
                filterSubject === 'all'
                  ? 'bg-[#d4a373] text-[#0d1f22]'
                  : 'bg-[#0d1f22] text-slate-300 border border-[#d4a373]/25'
              }`}
            >
              الكل ({db.recordedLectures.length})
            </button>
            {db.tracks.map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => setFilterSubject(track.id)}
                className={`min-h-[36px] rounded-xl px-3 text-xs font-bold cursor-pointer ${
                  filterSubject === track.id
                    ? 'bg-[#d4a373] text-[#0d1f22]'
                    : 'bg-[#0d1f22] text-slate-300 border border-[#d4a373]/25'
                }`}
              >
                {track.shortLabel} ({countsBySubject[track.id] ?? 0})
              </button>
            ))}
          </div>
        </div>

        {filteredLectures.length === 0 ? (
          <div className="rounded-xl bg-[#0d1f22] border border-[#d4a373]/15 p-8 text-center space-y-2">
            <Video className="h-8 w-8 text-[#d4a373]/60 mx-auto" />
            <p className="text-sm font-bold text-slate-200">
              لا توجد محاضرات مسجلة في هذا التصنيف حالياً
            </p>
            <p className="text-xs text-slate-400">
              أضيفي أول محاضرة مسجلة من النموذج أعلاه لتظهر فوراً للطالبات.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredLectures.map((lecture) => (
              <AdminLectureRowCard
                key={lecture.id}
                lecture={lecture}
                subjectLabel={lecture.subjectLabel || getTrackName(lecture.subjectId)}
                canDelete={canDelete}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
});
AdminRecordedLectures.displayName = 'AdminRecordedLectures';
