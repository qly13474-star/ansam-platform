import React, { memo, useCallback, useMemo, useState } from 'react';
import {
  Palette,
  Lock,
  KeyRound,
  PlayCircle,
  Clock,
  ShieldCheck,
  FileText,
  Sparkles,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { DrawingVideo } from '../../types';
import { PlatformSubPageBar } from '../common/PlatformThemeUI';
import { ProtectedVideoFrame } from '../security/ProtectedVideoFrame';

interface StudentDrawingVideosViewProps {
  onBack: () => void;
  onOpenActivationModal: () => void;
}

interface DrawingPlaylistItemProps {
  video: DrawingVideo;
  index: number;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

const DrawingPlaylistItem: React.FC<DrawingPlaylistItemProps> = memo(
  ({ video, index, isSelected, onSelect }) => (
    <button
      type="button"
      onClick={() => onSelect(video.id)}
      className={`w-full rounded-xl border p-3 text-right transition-colors cursor-pointer flex items-start gap-3 ${
        isSelected
          ? 'bg-[#1f5c59]/60 border-[#d4a373] text-white'
          : 'bg-[#0d1f22] border-[#d4a373]/15 text-slate-200 hover:border-[#d4a373]/45'
      }`}
    >
      <div
        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-black ${
          isSelected
            ? 'bg-[#d4a373] text-[#0d1f22]'
            : 'bg-[#132a2e] text-[#d4a373] border border-[#d4a373]/30'
        }`}
      >
        <PlayCircle className="h-4 w-4" />
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#d4a373] font-bold">
          <span className="truncate">{video.subjectLabel || 'عام'}</span>
          <span className="font-mono text-slate-400 shrink-0">#{index + 1}</span>
        </div>
        <p className="text-xs sm:text-sm font-extrabold text-white line-clamp-2 leading-snug">
          {video.title}
        </p>
        {video.durationLabel && (
          <div className="flex items-center gap-1 text-[10px] text-slate-400">
            <Clock className="h-3 w-3" />
            <span>{video.durationLabel}</span>
          </div>
        )}
      </div>
    </button>
  )
);
DrawingPlaylistItem.displayName = 'DrawingPlaylistItem';

export const StudentDrawingVideosView: React.FC<StudentDrawingVideosViewProps> = memo(
  ({ onBack, onOpenActivationModal }) => {
    const { db, currentUser } = usePlatform();

    const [selectedSubject, setSelectedSubject] = useState<string>('all');
    const [activeVideoId, setActiveVideoId] = useState<string | null>(null);

    const hasActivatedCode = useMemo(() => {
      if (!currentUser) return false;
      if (currentUser.role === 'admin' || currentUser.isSuperAdmin) return true;
      return Boolean(
        (currentUser.unlockedSubjectIds?.length ?? 0) > 0 ||
          currentUser.enrolledCourseIds.length > 0 ||
          (currentUser.unlockedLessonIds?.length ?? 0) > 0 ||
          (currentUser.lastRedeemedCode && currentUser.lastRedeemedCode.trim().length > 0)
      );
    }, [currentUser]);

    const countsBySubject = useMemo(() => {
      const counts: Record<string, number> = { general: 0 };
      for (const v of db.drawingVideos) {
        counts[v.subjectId] = (counts[v.subjectId] ?? 0) + 1;
      }
      return counts;
    }, [db.drawingVideos]);

    const filteredVideos = useMemo(() => {
      if (selectedSubject === 'all') return db.drawingVideos;
      return db.drawingVideos.filter((v) => v.subjectId === selectedSubject);
    }, [db.drawingVideos, selectedSubject]);

    const activeVideo: DrawingVideo | null = useMemo(() => {
      if (filteredVideos.length === 0) return null;
      if (activeVideoId) {
        const found = filteredVideos.find((v) => v.id === activeVideoId);
        if (found) return found;
      }
      return filteredVideos[0];
    }, [filteredVideos, activeVideoId]);

    const handleSelectVideo = useCallback((id: string) => {
      setActiveVideoId(id);
    }, []);

    if (!currentUser) return null;

    const isStudentAccount = currentUser.role === 'student' && !currentUser.isSuperAdmin;

    // Locked view for non-subscribed students (no activated subscription code yet)
    if (!hasActivatedCode) {
      return (
        <div className="max-w-3xl mx-auto space-y-6">
          <PlatformSubPageBar onBack={onBack} sectionLabel="غرفة فيديوهات الرسومات" />

          <section
            aria-label="قفل غرفة فيديوهات الرسومات"
            className="rounded-2xl bg-[#132a2e] border-2 border-[#d4a373]/40 overflow-hidden"
          >
            <div className="bg-gradient-to-l from-[#173439] via-[#132a2e] to-[#0d1f22] px-6 py-8 text-center space-y-4 border-b border-[#d4a373]/20">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0d1f22] border border-[#d4a373]/45 text-[#d4a373]">
                <Lock className="h-8 w-8" />
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-extrabold text-[#d4a373] inline-flex items-center gap-1.5">
                  <Palette className="h-4 w-4" />
                  <span>محتوى حصري للطالبات المشتركات</span>
                </p>
                <h1 className="text-xl sm:text-2xl font-black text-white">
                  غرفة فيديوهات الرسومات مقفلة حالياً
                </h1>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-lg mx-auto">
                غرفة فيديوهات الرسومات متاحة للمشاهدة في أي وقت <strong className="text-white">بشرط أن تكوني مشتركة ولديكِ كود تفعيل مفعّل</strong> في المنصة. أدخلي كود الاشتراك الآن لفتح جميع فيديوهات الرسومات العملية فوراً.
              </p>
            </div>

            <div className="p-6 flex flex-col items-center gap-4">
              <button
                type="button"
                onClick={onOpenActivationModal}
                className="w-full sm:w-auto min-h-[50px] inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-[#d4a373] via-[#c6915c] to-[#b57e49] px-7 py-3 text-sm font-black text-[#0d1f22] hover:brightness-105 transition-colors cursor-pointer"
              >
                <KeyRound className="h-4 w-4" />
                <span>الانتقال لتفعيل كود الاشتراك الآن</span>
              </button>

              <p className="text-[11px] text-slate-400 text-center">
                بعد إدخال كود أي مادة أو كود جميع المواد ستفتح لكِ غرفة فيديوهات الرسومات تلقائياً بدون خطوات إضافية.
              </p>
            </div>
          </section>
        </div>
      );
    }

    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <PlatformSubPageBar onBack={onBack} sectionLabel="غرفة فيديوهات الرسومات" />

        {/* Header & Subject Filters */}
        <section className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/30 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#d4a373]">
                <Palette className="h-4 w-4" />
                <span>غرفة فيديوهات الرسومات — متاحة للمشتركات في أي وقت</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-white">
                غرفة فيديوهات الرسومات العملية
              </h1>
              <p className="text-xs sm:text-sm text-slate-300">
                شروحات مرئية خطوة بخطوة للرسومات والباترونات الوزارية مع حماية كاملة للمحتوى ومنع التحميل.
              </p>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-3.5 py-2 text-xs font-extrabold text-emerald-200 self-start sm:self-auto whitespace-nowrap">
              <Sparkles className="h-4 w-4 text-emerald-400" />
              <span>مفتوحة بالكامل ({db.drawingVideos.length} فيديو)</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedSubject('all');
                setActiveVideoId(null);
              }}
              className={`min-h-[38px] rounded-xl px-3.5 text-xs font-extrabold transition-colors cursor-pointer ${
                selectedSubject === 'all'
                  ? 'bg-gradient-to-l from-[#1f5c59] to-[#b57f4b] text-white'
                  : 'bg-[#0d1f22] border border-[#d4a373]/20 text-slate-200 hover:border-[#d4a373]/50'
              }`}
            >
              الكل ({db.drawingVideos.length})
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedSubject('general');
                setActiveVideoId(null);
              }}
              className={`min-h-[38px] rounded-xl px-3.5 text-xs font-extrabold transition-colors cursor-pointer ${
                selectedSubject === 'general'
                  ? 'bg-gradient-to-l from-[#1f5c59] to-[#b57f4b] text-white'
                  : 'bg-[#0d1f22] border border-[#d4a373]/20 text-slate-200 hover:border-[#d4a373]/50'
              }`}
            >
              عام ({countsBySubject.general ?? 0})
            </button>

            {db.tracks.map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => {
                  setSelectedSubject(track.id);
                  setActiveVideoId(null);
                }}
                className={`min-h-[38px] rounded-xl px-3.5 text-xs font-extrabold transition-colors cursor-pointer ${
                  selectedSubject === track.id
                    ? 'bg-gradient-to-l from-[#1f5c59] to-[#b57f4b] text-white'
                    : 'bg-[#0d1f22] border border-[#d4a373]/20 text-slate-200 hover:border-[#d4a373]/50'
                }`}
              >
                {track.shortLabel} ({countsBySubject[track.id] ?? 0})
              </button>
            ))}
          </div>
        </section>

        {/* Player + Playlist */}
        {filteredVideos.length === 0 ? (
          <div className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/25 p-10 text-center space-y-2.5">
            <Palette className="h-10 w-10 text-[#d4a373]/60 mx-auto" />
            <h2 className="text-base sm:text-lg font-black text-white">
              لا توجد فيديوهات رسومات مضافة في هذا القسم بعد
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto">
              فور قيام الأستاذة أنسام الشريفي بإضافة فيديوهات الرسومات ستظهر لكِ هنا فوراً للمشاهدة في أي وقت.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Protected Video Player Column */}
            <div className="lg:col-span-8 space-y-4">
              {activeVideo && (
                <div className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/30 overflow-hidden">
                  <div className="relative aspect-video bg-black">
                    <ProtectedVideoFrame
                      videoId={activeVideo.id}
                      videoUrl={activeVideo.videoUrl}
                      title={activeVideo.title}
                      studentName={currentUser.fullName}
                      studentPhone={currentUser.phone}
                      showWatermark={isStudentAccount}
                    />
                  </div>

                  <div className="p-5 space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#d4a373]">
                      <span>{activeVideo.subjectLabel || 'عام'}</span>
                      {activeVideo.durationLabel && (
                        <>
                          <span className="text-slate-600">·</span>
                          <span className="inline-flex items-center gap-1 text-slate-300">
                            <Clock className="h-3.5 w-3.5" />
                            {activeVideo.durationLabel}
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="text-lg sm:text-xl font-black text-white leading-snug">
                      {activeVideo.title}
                    </h2>

                    {activeVideo.notes && (
                      <div className="rounded-xl bg-[#0d1f22] border border-[#d4a373]/20 p-3.5 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#d4a373]">
                          <FileText className="h-3.5 w-3.5" />
                          <span>ملاحظات الأستاذة أنسام حول الرسمة</span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                          {activeVideo.notes}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-[11px] text-slate-400 border-t border-[#d4a373]/15 pt-3">
                      <ShieldCheck className="h-4 w-4 text-[#d4a373] shrink-0" />
                      <span>
                        هذا الفيديو محمي بالعلامة المائية ومقفل ضد التحميل والمشاركة والتصوير.
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Playlist Column */}
            <aside className="lg:col-span-4 rounded-2xl bg-[#132a2e] border border-[#d4a373]/25 p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[#d4a373]/15 pb-3">
                <h3 className="text-sm font-black text-white">
                  قائمة الرسومات ({filteredVideos.length})
                </h3>
                <span className="text-[11px] font-bold text-[#d4a373]">مشاهدة مفتوحة</span>
              </div>

              <div className="space-y-2 max-h-[540px] overflow-y-auto pl-1">
                {filteredVideos.map((video, idx) => (
                  <DrawingPlaylistItem
                    key={video.id}
                    video={video}
                    index={idx}
                    isSelected={activeVideo?.id === video.id}
                    onSelect={handleSelectVideo}
                  />
                ))}
              </div>
            </aside>
          </div>
        )}
      </div>
    );
  }
);

StudentDrawingVideosView.displayName = 'StudentDrawingVideosView';
