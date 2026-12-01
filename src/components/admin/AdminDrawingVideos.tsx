import React, { memo, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  Palette,
  Plus,
  Trash2,
  Pencil,
  CheckCircle2,
  AlertTriangle,
  Eye,
  Clock,
  Search,
  X,
  Save,
  Video,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { DrawingVideo, TrackId, TrackOption } from '../../types';
import { parseVideoEmbedUrl } from '../../utils/videoEmbed';
import { ProtectedVideoFrame } from '../security/ProtectedVideoFrame';
import { SecurityPinModal } from './SecurityPinModal';

/* -------------------------------------------------------------------------- */
/* 1. Isolated Add / Edit Drawing Video Form Card (Zero list re-render)       */
/* -------------------------------------------------------------------------- */
interface DrawingVideoFormCardProps {
  tracks: TrackOption[];
  editingVideo: DrawingVideo | null;
  onCancelEdit: () => void;
  onAdd: (input: {
    title: string;
    subjectId: 'general' | TrackId;
    notes: string;
    videoUrl: string;
    durationLabel?: string;
  }) => void;
  onUpdate: (
    videoId: string,
    updates: {
      title: string;
      subjectId: 'general' | TrackId;
      notes: string;
      videoUrl: string;
      durationLabel?: string;
    }
  ) => void;
  onToast: (msg: string) => void;
}

const DrawingVideoFormCard: React.FC<DrawingVideoFormCardProps> = memo(
  ({ tracks, editingVideo, onCancelEdit, onAdd, onUpdate, onToast }) => {
    const [title, setTitle] = useState('');
    const [subjectId, setSubjectId] = useState<'general' | TrackId>('general');
    const [notes, setNotes] = useState('');
    const [videoUrl, setVideoUrl] = useState('');
    const [durationLabel, setDurationLabel] = useState('');
    const [formError, setFormError] = useState<string | null>(null);

    useEffect(() => {
      if (editingVideo) {
        setTitle(editingVideo.title);
        setSubjectId(editingVideo.subjectId || 'general');
        setNotes(editingVideo.notes || '');
        setVideoUrl(editingVideo.videoUrl);
        setDurationLabel(editingVideo.durationLabel || '');
        setFormError(null);
      } else {
        setTitle('');
        setSubjectId('general');
        setNotes('');
        setVideoUrl('');
        setDurationLabel('');
        setFormError(null);
      }
    }, [editingVideo]);

    const parsedPreview = useMemo(() => parseVideoEmbedUrl(videoUrl), [videoUrl]);

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      setFormError(null);

      if (!title.trim()) {
        setFormError('يرجى كتابة عنوان فيديو الرسمة.');
        return;
      }
      if (!videoUrl.trim() || parsedPreview.kind === 'invalid') {
        setFormError(
          'يرجى إدخال رابط فيديو صحيح (YouTube غير مدرج أو Google Drive أو رابط MP4 مباشر).'
        );
        return;
      }

      if (editingVideo) {
        onUpdate(editingVideo.id, {
          title: title.trim(),
          subjectId,
          notes: notes.trim(),
          videoUrl: videoUrl.trim(),
          durationLabel: durationLabel.trim() || undefined,
        });
        onToast(`تم تحديث فيديو الرسمة «${title.trim()}» وحفظه في Cloud Firestore بنجاح.`);
        onCancelEdit();
      } else {
        onAdd({
          title: title.trim(),
          subjectId,
          notes: notes.trim(),
          videoUrl: videoUrl.trim(),
          durationLabel: durationLabel.trim() || undefined,
        });
        setTitle('');
        setNotes('');
        setVideoUrl('');
        setDurationLabel('');
        onToast('تمت إضافة فيديو الرسمة وحفظه في مجموعة drawing_videos بنجاح.');
      }
    };

    return (
      <section className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/30 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1f5c59]/30 border border-[#d4a373]/35 text-[#d4a373]">
              {editingVideo ? <Pencil className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
            </div>
            <div>
              <h2 className="text-base font-black text-white">
                {editingVideo ? `تعديل فيديو الرسمة: ${editingVideo.title}` : 'إضافة فيديو رسمة جديد'}
              </h2>
              <p className="text-xs text-slate-300">
                يدعم روابط YouTube غير المدرج، Google Drive، أو روابط MP4 المباشرة — متاح للطالبات المشتركات فقط
              </p>
            </div>
          </div>

          {editingVideo && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-white/[0.06] border border-[#d4a373]/25 px-3.5 text-xs font-bold text-slate-200 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span>إلغاء التعديل</span>
            </button>
          )}
        </div>

        {formError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-xs font-bold text-rose-200"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label
                htmlFor="drawing-title-input"
                className="block text-xs font-bold text-slate-200 mb-1.5"
              >
                عنوان الرسمة
              </label>
              <input
                id="drawing-title-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: خطوات رسم الباترون الأساسي — القياسات الوزارية"
                className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-3.5 text-sm font-semibold text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="drawing-subject-select"
                className="block text-xs font-bold text-slate-200 mb-1.5"
              >
                المادة الدراسية
              </label>
              <select
                id="drawing-subject-select"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-3.5 text-sm font-bold text-white focus:border-[#d4a373] focus:outline-none"
              >
                <option value="general">عام (لجميع المواد)</option>
                {tracks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-3">
              <label
                htmlFor="drawing-url-input"
                className="block text-xs font-bold text-slate-200 mb-1.5"
              >
                رابط الفيديو (YouTube غير مدرج / Google Drive / MP4 مباشر)
              </label>
              <input
                id="drawing-url-input"
                type="url"
                dir="ltr"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://youtu.be/... أو https://drive.google.com/file/d/.../view"
                className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-3.5 font-mono text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
              />
              {videoUrl.trim() && (
                <p
                  className={`mt-1.5 text-[11px] font-bold ${
                    parsedPreview.kind === 'invalid' ? 'text-rose-300' : 'text-emerald-300'
                  }`}
                >
                  {parsedPreview.kind === 'invalid'
                    ? 'الرابط غير مكتمل — تأكدي من بدء الرابط بـ https://'
                    : `تم التعرف تلقائياً على المشغّل: ${parsedPreview.providerLabel} (محمي ضد التحميل والمشاركة)`}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="drawing-duration-input"
                className="block text-xs font-bold text-slate-200 mb-1.5"
              >
                المدة (اختياري)
              </label>
              <input
                id="drawing-duration-input"
                type="text"
                value={durationLabel}
                onChange={(e) => setDurationLabel(e.target.value)}
                placeholder="مثال: 15 دقيقة"
                className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-3.5 text-sm font-semibold text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="drawing-notes-textarea"
              className="block text-xs font-bold text-slate-200 mb-1.5"
            >
              ملاحظات الأستاذة حول الرسمة (اختياري)
            </label>
            <textarea
              id="drawing-notes-textarea"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="أهم الأدوات أو النقاط الوزارية التي يجب على الطالبة الانتباه لها أثناء التطبيق..."
              className="w-full rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] p-3 text-sm text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] px-6 text-sm font-black text-white hover:brightness-110 transition-colors cursor-pointer"
            >
              {editingVideo ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              <span>{editingVideo ? 'حفظ التعديلات' : 'إضافة فيديو الرسمة'}</span>
            </button>
          </div>
        </form>
      </section>
    );
  }
);
DrawingVideoFormCard.displayName = 'DrawingVideoFormCard';

/* -------------------------------------------------------------------------- */
/* 2. Memoized Drawing Video Row Card                                         */
/* -------------------------------------------------------------------------- */
interface AdminDrawingVideoRowProps {
  video: DrawingVideo;
  canDelete: boolean;
  onEdit: (video: DrawingVideo) => void;
  onRequestDelete: (video: DrawingVideo) => void;
}

const AdminDrawingVideoRowCard: React.FC<AdminDrawingVideoRowProps> = memo(
  ({ video, canDelete, onEdit, onRequestDelete }) => {
    const [showPreview, setShowPreview] = useState(false);
    const parsed = useMemo(() => parseVideoEmbedUrl(video.videoUrl), [video.videoUrl]);

    return (
      <article className="rounded-xl bg-[#0d1f22] border border-[#d4a373]/20 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span className="text-[#d4a373]">{video.subjectLabel || 'عام'}</span>
              <span className="text-slate-600">·</span>
              <span className="text-emerald-300">{parsed.providerLabel}</span>
              {video.durationLabel && (
                <>
                  <span className="text-slate-600">·</span>
                  <span className="inline-flex items-center gap-1 text-slate-300">
                    <Clock className="h-3 w-3" />
                    {video.durationLabel}
                  </span>
                </>
              )}
              <span className="text-slate-600">·</span>
              <span className="font-mono text-slate-400 tabular-nums" dir="ltr">
                {video.createdAt}
              </span>
            </div>

            <h3 className="text-sm sm:text-base font-black text-white">{video.title}</h3>
            {video.notes && (
              <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                {video.notes}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-white/[0.06] border border-[#d4a373]/25 px-3 text-xs font-bold text-slate-200 hover:text-white cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5 text-[#d4a373]" />
              <span>{showPreview ? 'إغلاق المعاينة' : 'معاينة'}</span>
            </button>

            <button
              type="button"
              onClick={() => onEdit(video)}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#1f5c59]/30 border border-[#d4a373]/30 px-3 text-xs font-bold text-[#e8c396] hover:bg-[#1f5c59]/50 cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>تعديل</span>
            </button>

            {canDelete && (
              <button
                type="button"
                onClick={() => onRequestDelete(video)}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-rose-500/15 border border-rose-400/35 px-3 text-xs font-bold text-rose-200 hover:bg-rose-500/25 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>حذف</span>
              </button>
            )}
          </div>
        </div>

        {showPreview && (
          <div className="aspect-video w-full max-w-2xl rounded-xl overflow-hidden border border-[#d4a373]/25 bg-black">
            <ProtectedVideoFrame
              videoId={video.id}
              videoUrl={video.videoUrl}
              title={video.title}
              showWatermark={false}
            />
          </div>
        )}
      </article>
    );
  }
);
AdminDrawingVideoRowCard.displayName = 'AdminDrawingVideoRowCard';

/* -------------------------------------------------------------------------- */
/* 3. Main AdminDrawingVideos Section                                         */
/* -------------------------------------------------------------------------- */
export const AdminDrawingVideos: React.FC = memo(() => {
  const { db, canDelete, addDrawingVideo, updateDrawingVideo, deleteDrawingVideo } = usePlatform();

  const [filterSubject, setFilterSubject] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [editingVideo, setEditingVideo] = useState<DrawingVideo | null>(null);
  const [videoToDelete, setVideoToDelete] = useState<DrawingVideo | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 4000);
  }, []);

  const handleEdit = useCallback((video: DrawingVideo) => {
    setEditingVideo(video);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleCancelEdit = useCallback(() => {
    setEditingVideo(null);
  }, []);

  const handleRequestDelete = useCallback((video: DrawingVideo) => {
    setVideoToDelete(video);
  }, []);

  const countsBySubject = useMemo(() => {
    const map: Record<string, number> = { general: 0 };
    for (const v of db.drawingVideos) {
      map[v.subjectId] = (map[v.subjectId] ?? 0) + 1;
    }
    return map;
  }, [db.drawingVideos]);

  const filteredVideos = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return db.drawingVideos.filter((v) => {
      if (filterSubject !== 'all' && v.subjectId !== filterSubject) return false;
      if (!q) return true;
      return (
        v.title.toLowerCase().includes(q) ||
        v.notes.toLowerCase().includes(q) ||
        v.subjectLabel.toLowerCase().includes(q)
      );
    });
  }, [db.drawingVideos, filterSubject, deferredSearch]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#d4a373]">
            <Palette className="h-4 w-4" />
            <span>غرفة فيديوهات الرسومات (Cloud Firestore: drawing_videos)</span>
          </div>
          <h1 className="mt-1 text-xl sm:text-2xl font-black text-white">
            إدارة فيديوهات الرسومات العملية
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-300">
            أضيفي وعدّلي فيديوهات الرسومات مع قفل تلقائي للتحميل وحصر المشاهدة بالطالبات المشتركات فقط.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#132a2e] border border-[#d4a373]/30 px-3.5 py-2 text-xs font-extrabold text-[#d4a373] tabular-nums self-start sm:self-auto">
          <Video className="h-4 w-4" />
          <span>إجمالي الرسومات: {db.drawingVideos.length}</span>
        </span>
      </div>

      {toastMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Isolated Form Card */}
      <DrawingVideoFormCard
        tracks={db.tracks}
        editingVideo={editingVideo}
        onCancelEdit={handleCancelEdit}
        onAdd={addDrawingVideo}
        onUpdate={updateDrawingVideo}
        onToast={showToast}
      />

      {/* Drawing Videos List + Filter + Search */}
      <section className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/25 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterSubject('all')}
              className={`min-h-[36px] rounded-xl px-3 text-xs font-extrabold transition-colors cursor-pointer ${
                filterSubject === 'all'
                  ? 'bg-gradient-to-l from-[#1f5c59] to-[#b57f4b] text-white'
                  : 'bg-[#0d1f22] border border-[#d4a373]/20 text-slate-300 hover:text-white'
              }`}
            >
              الكل ({db.drawingVideos.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterSubject('general')}
              className={`min-h-[36px] rounded-xl px-3 text-xs font-extrabold transition-colors cursor-pointer ${
                filterSubject === 'general'
                  ? 'bg-gradient-to-l from-[#1f5c59] to-[#b57f4b] text-white'
                  : 'bg-[#0d1f22] border border-[#d4a373]/20 text-slate-300 hover:text-white'
              }`}
            >
              عام ({countsBySubject.general ?? 0})
            </button>
            {db.tracks.map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => setFilterSubject(track.id)}
                className={`min-h-[36px] rounded-xl px-3 text-xs font-extrabold transition-colors cursor-pointer ${
                  filterSubject === track.id
                    ? 'bg-gradient-to-l from-[#1f5c59] to-[#b57f4b] text-white'
                    : 'bg-[#0d1f22] border border-[#d4a373]/20 text-slate-300 hover:text-white'
                }`}
              >
                {track.shortLabel} ({countsBySubject[track.id] ?? 0})
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-64">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحثي في عناوين الرسومات..."
              className="w-full min-h-[40px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] pr-9 pl-3 text-xs font-semibold text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
            />
            <Search className="h-4 w-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {filteredVideos.length === 0 ? (
          <div className="rounded-xl bg-[#0d1f22] border border-[#d4a373]/15 p-8 text-center space-y-1.5">
            <Palette className="h-8 w-8 text-[#d4a373]/60 mx-auto" />
            <p className="text-sm font-bold text-slate-200">
              لا توجد فيديوهات رسومات مطابقة حالياً.
            </p>
            <p className="text-xs text-slate-400">
              استخدمي النموذج أعلاه لإضافة أول فيديو رسمة وسيظهر فوراً لجميع الطالبات المشتركات.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredVideos.map((video) => (
              <AdminDrawingVideoRowCard
                key={video.id}
                video={video}
                canDelete={canDelete}
                onEdit={handleEdit}
                onRequestDelete={handleRequestDelete}
              />
            ))}
          </div>
        )}
      </section>

      <SecurityPinModal
        isOpen={Boolean(videoToDelete)}
        title="حذف فيديو رسمة نهائياً"
        itemLabel={videoToDelete ? `${videoToDelete.title} (${videoToDelete.subjectLabel})` : ''}
        warningDetail="سيتم حذف فيديو الرسمة نهائياً من غرفة الرسومات وقاعدة البيانات السحابية."
        onConfirm={() => {
          if (!videoToDelete) return;
          if (editingVideo?.id === videoToDelete.id) {
            setEditingVideo(null);
          }
          deleteDrawingVideo(videoToDelete.id);
          showToast(`تم حذف فيديو الرسمة «${videoToDelete.title}» بنجاح.`);
          setVideoToDelete(null);
        }}
        onCancel={() => setVideoToDelete(null)}
      />
    </div>
  );
});

AdminDrawingVideos.displayName = 'AdminDrawingVideos';
