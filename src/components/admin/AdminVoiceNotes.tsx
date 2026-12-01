import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Globe,
  Lock,
  Mic,
  RotateCcw,
  Send,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { TrackId, TrackOption, VoiceNote } from '../../types';
import { ProtectedAudioPlayer } from '../security/ProtectedAudioPlayer';
import { SecurityPinModal } from './SecurityPinModal';

const MAX_RECORD_SECONDS = 120; // 2 minutes max
const MAX_BASE64_BYTES = 750 * 1024; // 750KB Firestore free-tier safe limit
const SPEECH_BITRATE_BPS = 20000; // 20kbps (within 16kbps-24kbps speech range)

function formatTimer(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function pickSupportedAudioMimeType(): string {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return 'audio/webm';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/ogg;codecs=opus',
    'audio/webm',
    'audio/mp4',
  ];
  for (const mime of candidates) {
    if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('تعذر قراءة التسجيل الصوتي.'));
      }
    };
    reader.onerror = () => reject(new Error('حدث خطأ أثناء تحويل التسجيل الصوتي.'));
    reader.readAsDataURL(blob);
  });
}

interface RecordedDraft {
  dataUrl: string;
  mimeType: string;
  durationSeconds: number;
  sizeBytes: number;
}

interface VoiceNoteRecorderCardProps {
  tracks: TrackOption[];
  onPublish: (input: {
    title?: string;
    subjectId: 'general' | TrackId;
    isPublicForAll: boolean;
    audioDataUrl: string;
    mimeType: string;
    durationSeconds: number;
    sizeBytes: number;
  }) => Promise<{ success: boolean; error?: string }>;
}

const VoiceNoteRecorderCard: React.FC<VoiceNoteRecorderCardProps> = memo(
  ({ tracks, onPublish }) => {
    const [title, setTitle] = useState('');
    const [subjectId, setSubjectId] = useState<'general' | TrackId>('general');
    const [isPublicForAll, setIsPublicForAll] = useState(true);
    const [isRecording, setIsRecording] = useState(false);
    const [elapsedSec, setElapsedSec] = useState(0);
    const [draft, setDraft] = useState<RecordedDraft | null>(null);
    const [isPublishing, setIsPublishing] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [successMsg, setSuccessMsg] = useState('');

    const recorderRef = useRef<MediaRecorder | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const chunksRef = useRef<Blob[]>([]);
    const timerRef = useRef<number | null>(null);
    const startedAtRef = useRef<number>(0);

    const stopTracksAndTimer = useCallback(() => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    }, []);

    useEffect(() => {
      return () => {
        if (recorderRef.current && recorderRef.current.state !== 'inactive') {
          try {
            recorderRef.current.stop();
          } catch {
            // Ignore cleanup stop errors
          }
        }
        stopTracksAndTimer();
      };
    }, [stopTracksAndTimer]);

    const handleSubjectChange = (nextSubject: 'general' | TrackId) => {
      setSubjectId(nextSubject);
      // Default: general notes open for all students; subject-specific notes for subscribed students (teacher can override)
      setIsPublicForAll(nextSubject === 'general');
    };

    const stopRecording = useCallback(() => {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          // Ignore stop error
        }
      }
      setIsRecording(false);
      stopTracksAndTimer();
    }, [stopTracksAndTimer]);

    const startRecording = useCallback(async () => {
      setErrorMsg('');
      setSuccessMsg('');
      setDraft(null);

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices?.getUserMedia ||
        typeof MediaRecorder === 'undefined'
      ) {
        setErrorMsg(
          'متصفحك الحالي لا يدعم تسجيل الصوت المباشر (MediaRecorder API). يرجى استخدام متصفح Chrome أو Safari الحديث.'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            channelCount: 1,
          },
        });
        streamRef.current = stream;

        const preferredMime = pickSupportedAudioMimeType();
        const options: MediaRecorderOptions = {
          audioBitsPerSecond: SPEECH_BITRATE_BPS,
        };
        if (preferredMime) {
          options.mimeType = preferredMime;
        }

        let recorder: MediaRecorder;
        try {
          recorder = new MediaRecorder(stream, options);
        } catch {
          // Fallback if browser ignores audioBitsPerSecond option
          recorder = preferredMime
            ? new MediaRecorder(stream, { mimeType: preferredMime })
            : new MediaRecorder(stream);
        }

        chunksRef.current = [];
        startedAtRef.current = Date.now();
        setElapsedSec(0);

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            chunksRef.current.push(ev.data);
          }
        };

        recorder.onstop = async () => {
          const finalSeconds = Math.max(
            1,
            Math.min(MAX_RECORD_SECONDS, Math.round((Date.now() - startedAtRef.current) / 1000))
          );
          const actualMime = recorder.mimeType || preferredMime || 'audio/webm';
          const blob = new Blob(chunksRef.current, { type: actualMime });
          chunksRef.current = [];
          stopTracksAndTimer();
          setIsRecording(false);

          if (blob.size < 200) {
            setErrorMsg('التسجيل الصوتي قصير جداً أو فارغ. يرجى المحاولة مجدداً.');
            return;
          }

          try {
            const dataUrl = await blobToDataUrl(blob);
            if (dataUrl.length > MAX_BASE64_BYTES) {
              setErrorMsg(
                `حجم التسجيل (${Math.round(dataUrl.length / 1024)} KB) يتجاوز الحد الأقصى المسموح (750 KB). يرجى تسجيل رسالة أقصر.`
              );
              return;
            }
            setDraft({
              dataUrl,
              mimeType: actualMime,
              durationSeconds: finalSeconds,
              sizeBytes: dataUrl.length,
            });
          } catch {
            setErrorMsg('تعذر تجهيز الملف الصوتي للمعاينة. يرجى إعادة التسجيل.');
          }
        };

        recorderRef.current = recorder;
        recorder.start(500);
        setIsRecording(true);

        timerRef.current = window.setInterval(() => {
          const secs = Math.floor((Date.now() - startedAtRef.current) / 1000);
          setElapsedSec(secs);
          if (secs >= MAX_RECORD_SECONDS) {
            stopRecording();
          }
        }, 250);
      } catch {
        stopTracksAndTimer();
        setIsRecording(false);
        setErrorMsg(
          'لم يتم منح إذن المايكروفون. يرجى السماح للمتصفح بالوصول إلى المايكروفون لتسجيل الفويز.'
        );
      }
    }, [stopRecording, stopTracksAndTimer]);

    const handlePublish = async (e: React.FormEvent) => {
      e.preventDefault();
      setErrorMsg('');
      setSuccessMsg('');

      if (!draft) {
        setErrorMsg('يرجى تسجيل الفويز الصوتي أولاً قبل الإرسال.');
        return;
      }

      if (draft.sizeBytes > MAX_BASE64_BYTES) {
        setErrorMsg('حجم الفويز يتجاوز 750 كيلوبايت. يرجى إعادة التسجيل بمدة أقصر.');
        return;
      }

      setIsPublishing(true);
      try {
        const res = await onPublish({
          title: title.trim() || undefined,
          subjectId,
          isPublicForAll,
          audioDataUrl: draft.dataUrl,
          mimeType: draft.mimeType,
          durationSeconds: draft.durationSeconds,
          sizeBytes: draft.sizeBytes,
        });

        if (!res.success) {
          setErrorMsg(res.error || 'تعذر نشر الفويز الصوتي حالياً.');
          return;
        }

        setTitle('');
        setDraft(null);
        setElapsedSec(0);
        setSuccessMsg('تم نشر الفويز الصوتي بنجاح وسيصل فوراً إلى غرفة الفويزات لدى الطالبات.');
        window.setTimeout(() => setSuccessMsg(''), 4500);
      } finally {
        setIsPublishing(false);
      }
    };

    const draftKb = draft ? Math.max(1, Math.round(draft.sizeBytes / 1024)) : 0;

    return (
      <section className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/25 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] text-white">
              <Mic className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">تسجيل فويز صوتي جديد للطالبات</h2>
              <p className="text-xs text-slate-400">
                ضغط تلقائي مخصص للحديث (20kbps) · الحد الأقصى دقيقتان · أقل من 750 كيلوبايت
              </p>
            </div>
          </div>

          <span className="rounded-xl bg-[#0d1f22] border border-[#d4a373]/25 px-3 py-1.5 text-xs font-mono font-bold text-[#d4a373] tabular-nums" dir="ltr">
            {formatTimer(isRecording ? elapsedSec : draft?.durationSeconds ?? 0)} / 02:00
          </span>
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2 rounded-xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-xs font-bold text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-4 py-3 text-xs font-bold text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handlePublish} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="voice-note-title"
                className="block text-xs font-extrabold text-slate-200 mb-1.5"
              >
                عنوان الفويز (اختياري)
              </label>
              <input
                id="voice-note-title"
                type="text"
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: نصيحة مهمة قبل امتحان مادة التغذية"
                className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="voice-note-subject"
                className="block text-xs font-extrabold text-slate-200 mb-1.5"
              >
                المادة أو القناة المستهدفة
              </label>
              <select
                id="voice-note-subject"
                value={subjectId}
                onChange={(e) => handleSubjectChange(e.target.value as 'general' | TrackId)}
                className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-3.5 text-sm font-bold text-white focus:border-[#d4a373] focus:outline-none"
              >
                <option value="general">عام لجميع الطالبات</option>
                {tracks.map((trk) => (
                  <option key={trk.id} value={trk.id}>
                    {trk.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Access Scope Toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setIsPublicForAll(true)}
              className={`min-h-[46px] rounded-xl border px-4 py-2.5 text-right flex items-center gap-3 transition-colors cursor-pointer ${
                isPublicForAll
                  ? 'border-[#d4a373] bg-[#1f5c59]/35 text-white'
                  : 'border-[#d4a373]/20 bg-[#0d1f22] text-slate-300 hover:border-[#d4a373]/45'
              }`}
            >
              <Globe className={`h-4 w-4 shrink-0 ${isPublicForAll ? 'text-[#d4a373]' : 'text-slate-400'}`} />
              <div>
                <span className="block text-xs font-extrabold">متاح لجميع الطالبات (عام)</span>
                <span className="block text-[11px] text-slate-400">
                  يمكن الاستماع له حتى قبل تفعيل كود الاشتراك
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setIsPublicForAll(false)}
              className={`min-h-[46px] rounded-xl border px-4 py-2.5 text-right flex items-center gap-3 transition-colors cursor-pointer ${
                !isPublicForAll
                  ? 'border-[#d4a373] bg-[#1f5c59]/35 text-white'
                  : 'border-[#d4a373]/20 bg-[#0d1f22] text-slate-300 hover:border-[#d4a373]/45'
              }`}
            >
              <Lock className={`h-4 w-4 shrink-0 ${!isPublicForAll ? 'text-[#d4a373]' : 'text-slate-400'}`} />
              <div>
                <span className="block text-xs font-extrabold">حصري للطالبات المشتركات فقط</span>
                <span className="block text-[11px] text-slate-400">
                  يفتح فقط لصاحبات كود الاشتراك المفعّل
                </span>
              </div>
            </button>
          </div>

          {/* Recorder Control Box */}
          <div className="rounded-2xl bg-[#0d1f22] border border-[#d4a373]/25 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-sm font-extrabold text-white">
                  {isRecording
                    ? 'جاري التسجيل الصوتي الآن...'
                    : draft
                      ? 'التسجيل جاهز للمعاينة والإرسال'
                      : 'اضغطي على زر التسجيل لبدء الرسالة الصوتية'}
                </p>
                <p className="text-xs text-slate-400">
                  {isRecording
                    ? 'تحدثي بوضوح بالقرب من المايك، وسيتوقف التسجيل تلقائياً عند دقيقتين.'
                    : draft
                      ? `المدة: ${formatTimer(draft.durationSeconds)} · الحجم المضغوط: ${draftKb} KB من أصل 750 KB`
                      : 'يُحفظ الفويز مضغوطاً مباشرة في Cloud Firestore بدون الحاجة لمساحة تخزين خارجية.'}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!isRecording ? (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] px-5 text-sm font-extrabold text-white hover:brightness-110 transition-all cursor-pointer"
                  >
                    <Mic className="h-4 w-4" />
                    <span>{draft ? 'تسجيل جديد' : 'ابدئي التسجيل'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 text-sm font-extrabold text-white hover:bg-rose-500 transition-colors cursor-pointer"
                  >
                    <Square className="h-4 w-4 fill-current" />
                    <span>إيقاف التسجيل ({formatTimer(elapsedSec)})</span>
                  </button>
                )}

                {draft && !isRecording && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(null);
                      setElapsedSec(0);
                    }}
                    className="min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d4a373]/25 px-3.5 text-xs font-bold text-slate-300 hover:bg-white/[0.06] hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>حذف المسودة</span>
                  </button>
                )}
              </div>
            </div>

            {isRecording && (
              <div className="h-2 w-full rounded-full bg-[#132a2e] overflow-hidden" dir="ltr">
                <div
                  className="h-full bg-gradient-to-r from-[#1f5c59] to-[#d4a373] transition-all duration-300"
                  style={{ width: `${Math.min(100, (elapsedSec / MAX_RECORD_SECONDS) * 100)}%` }}
                />
              </div>
            )}

            {draft && !isRecording && (
              <div className="space-y-3 pt-1">
                <p className="text-xs font-bold text-[#d4a373]">معاينة الفويز قبل الإرسال:</p>
                <ProtectedAudioPlayer
                  src={draft.dataUrl}
                  durationHintSeconds={draft.durationSeconds}
                  title={title || 'معاينة التسجيل'}
                />
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!draft || isRecording || isPublishing}
              className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] px-6 text-sm font-extrabold text-white hover:brightness-110 disabled:opacity-45 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              <span>{isPublishing ? 'جاري النشر إلى Firestore...' : 'إرسال الفويز للطالبات'}</span>
            </button>
          </div>
        </form>
      </section>
    );
  }
);

VoiceNoteRecorderCard.displayName = 'VoiceNoteRecorderCard';

interface AdminVoiceNoteRowProps {
  note: VoiceNote;
  onDeleteRequest: (note: VoiceNote) => void;
}

const AdminVoiceNoteRow: React.FC<AdminVoiceNoteRowProps> = memo(({ note, onDeleteRequest }) => {
  const sizeKb = Math.max(1, Math.round((note.sizeBytes || note.audioDataUrl.length) / 1024));

  return (
    <article className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-lg bg-[#1f5c59]/40 border border-[#d4a373]/30 px-2.5 py-0.5 font-extrabold text-[#d4a373]">
              {note.subjectLabel}
            </span>
            {note.isPublicForAll ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 border border-emerald-400/35 px-2 py-0.5 text-[11px] font-bold text-emerald-200">
                <Globe className="h-3 w-3" />
                <span>متاح للجميع</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 border border-amber-400/35 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                <Lock className="h-3 w-3" />
                <span>للمشتركات فقط</span>
              </span>
            )}
            <span className="font-mono text-[11px] text-slate-400" dir="ltr">
              {note.createdAt}
            </span>
            <span className="font-mono text-[11px] text-slate-400" dir="ltr">
              {sizeKb} KB
            </span>
          </div>
          <h3 className="text-sm sm:text-base font-extrabold text-white break-words">
            {note.title}
          </h3>
        </div>

        <button
          type="button"
          onClick={() => onDeleteRequest(note)}
          aria-label="حذف الفويز الصوتي"
          className="self-start sm:self-center min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 text-xs font-extrabold text-rose-200 hover:bg-rose-500/25 transition-colors cursor-pointer shrink-0"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>حذف</span>
        </button>
      </div>

      <ProtectedAudioPlayer
        src={note.audioDataUrl}
        durationHintSeconds={note.durationSeconds}
        title={note.title}
      />
    </article>
  );
});

AdminVoiceNoteRow.displayName = 'AdminVoiceNoteRow';

export const AdminVoiceNotes: React.FC = memo(() => {
  const { db, addVoiceNote, deleteVoiceNote } = usePlatform();
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [pendingDelete, setPendingDelete] = useState<VoiceNote | null>(null);
  const [statusToast, setStatusToast] = useState('');

  const filteredNotes = useMemo(() => {
    const sorted = [...db.voiceNotes].sort(
      (a, b) =>
        (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0) ||
        (b.createdAt || '').localeCompare(a.createdAt || '')
    );
    if (subjectFilter === 'all') return sorted;
    return sorted.filter((n) => n.subjectId === subjectFilter);
  }, [db.voiceNotes, subjectFilter]);

  const handleDeleteRequest = useCallback((note: VoiceNote) => {
    setPendingDelete(note);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold text-[#d4a373]">قناة الرسائل الصوتية المباشرة</p>
          <h1 className="mt-1 text-xl sm:text-2xl font-extrabold text-white">
            غرفة الفويزات الصوتية ({db.voiceNotes.length})
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-400">
            سجّلي رسائل صوتية سريعة وتوجيهات يومية للطالبات مباشرة من المايك، مع ضغط تلقائي وحماية كاملة ضد التحميل.
          </p>
        </div>
      </div>

      {statusToast && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{statusToast}</span>
        </div>
      )}

      {/* Isolated Recorder Form Card */}
      <VoiceNoteRecorderCard tracks={db.tracks} onPublish={addVoiceNote} />

      {/* Subject Filter Strip */}
      <div className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 p-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSubjectFilter('all')}
          className={`min-h-[38px] rounded-xl px-3.5 text-xs font-extrabold transition-colors cursor-pointer ${
            subjectFilter === 'all'
              ? 'bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] text-white'
              : 'bg-white/[0.06] text-slate-300 hover:bg-white/10'
          }`}
        >
          الكل ({db.voiceNotes.length})
        </button>
        <button
          type="button"
          onClick={() => setSubjectFilter('general')}
          className={`min-h-[38px] rounded-xl px-3.5 text-xs font-extrabold transition-colors cursor-pointer ${
            subjectFilter === 'general'
              ? 'bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] text-white'
              : 'bg-white/[0.06] text-slate-300 hover:bg-white/10'
          }`}
        >
          عام لجميع الطالبات ({db.voiceNotes.filter((n) => n.subjectId === 'general').length})
        </button>
        {db.tracks.map((trk) => {
          const count = db.voiceNotes.filter((n) => n.subjectId === trk.id).length;
          return (
            <button
              key={trk.id}
              type="button"
              onClick={() => setSubjectFilter(trk.id)}
              className={`min-h-[38px] rounded-xl px-3.5 text-xs font-extrabold transition-colors cursor-pointer ${
                subjectFilter === trk.id
                  ? 'bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] text-white'
                  : 'bg-white/[0.06] text-slate-300 hover:bg-white/10'
              }`}
            >
              {trk.shortLabel || trk.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Published Voice Notes List */}
      {filteredNotes.length === 0 ? (
        <div className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 p-10 text-center space-y-2">
          <Volume2 className="h-9 w-9 text-[#d4a373]/60 mx-auto" />
          <p className="text-sm font-extrabold text-slate-200">
            لا توجد رسائل صوتية في هذا التصنيف حالياً
          </p>
          <p className="text-xs text-slate-400">
            استخدمي المسجّل أعلاه لإرسال أول رسالة صوتية لطالباتكِ.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredNotes.map((note) => (
            <AdminVoiceNoteRow
              key={note.id}
              note={note}
              onDeleteRequest={handleDeleteRequest}
            />
          ))}
        </div>
      )}

      <SecurityPinModal
        isOpen={Boolean(pendingDelete)}
        title="تأكيد حذف الفويز الصوتي"
        itemLabel={pendingDelete ? pendingDelete.title : ''}
        warningDetail="سيتم حذف هذه الرسالة الصوتية نهائياً من قاعدة البيانات ولن تظهر للطالبات بعد الآن."
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            deleteVoiceNote(pendingDelete.id);
            setPendingDelete(null);
            setStatusToast('تم حذف الفويز الصوتي بنجاح.');
            window.setTimeout(() => setStatusToast(''), 3500);
          }
        }}
      />
    </div>
  );
});

AdminVoiceNotes.displayName = 'AdminVoiceNotes';
