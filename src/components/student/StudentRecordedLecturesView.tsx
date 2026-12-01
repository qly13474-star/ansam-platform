import React, { memo, useCallback, useMemo, useState } from 'react';
import {
  Video,
  CheckCircle2,
  Circle,
  Lock,
  KeyRound,
  PlayCircle,
  BookOpen,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { RecordedLecture, TrackId } from '../../types';
import { parseVideoEmbedUrl } from '../../utils/videoEmbed';
import { PlatformSubPageBar } from '../common/PlatformThemeUI';
import { ProtectedVideoFrame } from '../security/ProtectedVideoFrame';

interface StudentRecordedLecturesViewProps {
  onBack: () => void;
  onOpenActivationModal: () => void;
  initialSubjectId?: TrackId;
}

interface LecturePlaylistItemProps {
  lecture: RecordedLecture;
  index: number;
  isSelected: boolean;
  isWatched: boolean;
  unlocked: boolean;
  onSelect: (id: string) => void;
}

const LecturePlaylistItem: React.FC<LecturePlaylistItemProps> = memo(
  ({ lecture, index, isSelected, isWatched, unlocked, onSelect }) => (
    <button
      type="button"
      onClick={() => onSelect(lecture.id)}
      className={`w-full rounded-xl border p-3 text-right transition-colors cursor-pointer flex items-start gap-3 ${
        isSelected
          ? 'bg-[#1f5c59]/60 border-[#d4a373] text-white'
          : 'bg-[#0d1f22] border-[#d4a373]/15 text-slate-200 hover:border-[#d4a373]/45'
      }`}
    >
      <div
        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-black ${
          isWatched
            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
            : unlocked
              ? 'bg-[#132a2e] text-[#d4a373] border border-[#d4a373]/30'
              : 'bg-slate-800 text-slate-400 border border-slate-700'
        }`}
      >
        {isWatched ? (
          <CheckCircle2 className="h-4 w-4" />
        ) : unlocked ? (
          <PlayCircle className="h-4 w-4" />
        ) : (
          <Lock className="h-3.5 w-3.5" />
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#d4a373] font-bold">
          <span className="truncate">{lecture.chapter}</span>
          <span className="font-mono text-slate-400 shrink-0">#{index + 1}</span>
        </div>
        <p className="text-xs sm:text-sm font-extrabold text-white line-clamp-2 leading-snug">
          {lecture.title}
        </p>
        <div className="flex items-center gap-2 text-[10px] text-slate-400">
          {lecture.durationLabel && <span>{lecture.durationLabel}</span>}
          {lecture.isFreePreview && (
            <span className="text-emerald-300 font-bold">معاينة مجانية</span>
          )}
        </div>
      </div>
    </button>
  )
);
LecturePlaylistItem.displayName = 'LecturePlaylistItem';

export const StudentRecordedLecturesView: React.FC<StudentRecordedLecturesViewProps> = memo(
  ({ onBack, onOpenActivationModal, initialSubjectId }) => {
    const { db, currentUser, toggleRecordedLectureWatched } = usePlatform();

    const [selectedSubjectId, setSelectedSubjectId] = useState<TrackId>(
      initialSubjectId || currentUser?.track || db.tracks[0]?.id || 'nutrition'
    );
    const [activeLectureId, setActiveLectureId] = useState<string | null>(null);

    const watchedSet = useMemo(() => {
      if (!currentUser) return new Set<string>();
      return new Set<string>([
        ...(currentUser.watchedLectureIds ?? []),
        ...(db.watchedLessons[currentUser.id] ?? []),
      ]);
    }, [currentUser, db.watchedLessons]);

    const unlockedSubjectsSet = useMemo(() => {
      const set = new Set<string>();
      if (!currentUser) return set;
      if (currentUser.role === 'admin' || currentUser.isSuperAdmin) {
        for (const t of db.tracks) set.add(t.id);
        return set;
      }
      for (const sid of currentUser.unlockedSubjectIds ?? []) {
        set.add(sid);
      }
      const enrolledSet = new Set(currentUser.enrolledCourseIds);
      for (const course of db.courses) {
        if (enrolledSet.has(course.id)) {
          set.add(course.track);
        }
      }
      return set;
    }, [currentUser, db.tracks, db.courses]);

    const subjectSummaries = useMemo(() => {
      const countsByTrack: Record<string, { total: number; done: number }> = {};
      for (const l of db.recordedLectures) {
        const entry = countsByTrack[l.subjectId] ?? { total: 0, done: 0 };
        entry.total += 1;
        if (watchedSet.has(l.id)) entry.done += 1;
        countsByTrack[l.subjectId] = entry;
      }
      return db.tracks.map((track) => {
        const entry = countsByTrack[track.id] ?? { total: 0, done: 0 };
        const pct = entry.total > 0 ? Math.round((entry.done / entry.total) * 100) : 0;
        return {
          track,
          total: entry.total,
          done: entry.done,
          pct,
          unlocked: unlockedSubjectsSet.has(track.id),
        };
      });
    }, [db.tracks, db.recordedLectures, watchedSet, unlockedSubjectsSet]);

    const subjectLectures = useMemo(() => {
      return db.recordedLectures.filter((l) => l.subjectId === selectedSubjectId);
    }, [db.recordedLectures, selectedSubjectId]);

    const subjectStats = useMemo(() => {
      const total = subjectLectures.length;
      const watched = subjectLectures.filter((l) => watchedSet.has(l.id)).length;
      const percent = total > 0 ? Math.round((watched / total) * 100) : 0;
      return { total, watched, percent };
    }, [subjectLectures, watchedSet]);

    const activeLecture: RecordedLecture | null = useMemo(() => {
      if (subjectLectures.length === 0) return null;
      if (activeLectureId) {
        const found = subjectLectures.find((l) => l.id === activeLectureId);
        if (found) return found;
      }
      return subjectLectures[0];
    }, [subjectLectures, activeLectureId]);

    const selectedTrack = useMemo(
      () => db.tracks.find((t) => t.id === selectedSubjectId) ?? db.tracks[0],
      [db.tracks, selectedSubjectId]
    );
    const currentSubjectUnlocked = unlockedSubjectsSet.has(selectedSubjectId);
    const canWatchActiveLecture = Boolean(
      activeLecture && (activeLecture.isFreePreview || currentSubjectUnlocked)
    );
    const activeEmbed = useMemo(
      () => (activeLecture ? parseVideoEmbedUrl(activeLecture.videoUrl) : null),
      [activeLecture]
    );

    const handleSelectLecture = useCallback((id: string) => {
      setActiveLectureId(id);
    }, []);

    if (!currentUser) return null;

    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <PlatformSubPageBar onBack={onBack} sectionLabel="المحاضرات المسجلة" />

        {/* Header & Subject Completion Summary */}
        <section className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/30 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#d4a373]">
                <Video className="h-4 w-4" />
                <span>مكتبة المحاضرات المسجلة — تخصص الفنون التطبيقية</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-white">
                المحاضرات المسجلة — {selectedTrack?.label}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300">
                شاهدي محاضراتكِ بجودة مستقرة وبدون تقطيع، واضغطي على «تمت المشاهدة» بعد كل درس لمتابعة نسبة إنجازكِ.
              </p>
            </div>

            {!currentSubjectUnlocked && (
              <button
                type="button"
                onClick={onOpenActivationModal}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#d4a373] to-[#b57e49] px-5 text-xs sm:text-sm font-black text-[#0d1f22] hover:brightness-105 cursor-pointer whitespace-nowrap shrink-0"
              >
                <KeyRound className="h-4 w-4" />
                <span>تفعيل كود اشتراك</span>
              </button>
            )}
          </div>

          {/* 4 Subjects Tabs with Per-Subject Progress */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {subjectSummaries.map(({ track, total, pct, unlocked }) => {
              const isSelected = track.id === selectedSubjectId;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => {
                    setSelectedSubjectId(track.id);
                    setActiveLectureId(null);
                  }}
                  className={`rounded-xl border p-3.5 text-right transition-colors cursor-pointer space-y-2 ${
                    isSelected
                      ? 'bg-gradient-to-l from-[#1f5c59] to-[#1a4a48] border-[#d4a373] text-white'
                      : 'bg-[#0d1f22] border-[#d4a373]/20 text-slate-200 hover:border-[#d4a373]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-black truncate">
                      {track.shortLabel}
                    </span>
                    {unlocked ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-[#d4a373] shrink-0" />
                    )}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-300 tabular-nums">
                    <span>{total} محاضرة</span>
                    <span className="font-extrabold text-[#d4a373]">{pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-black/35 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-l from-[#d4a373] to-emerald-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Subject Progress Bar */}
          <div className="rounded-xl bg-[#0d1f22] border border-[#d4a373]/20 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs font-bold text-slate-200">
              نسبة إنجازكِ في <span className="text-[#d4a373]">{selectedTrack?.label}</span>:{' '}
              <span className="text-white tabular-nums">
                {subjectStats.watched} من {subjectStats.total} محاضرة
              </span>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-64">
              <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-[#d4a373] to-emerald-400"
                  style={{ width: `${subjectStats.percent}%` }}
                />
              </div>
              <span className="text-xs font-black text-[#d4a373] tabular-nums w-10 text-left">
                {subjectStats.percent}%
              </span>
            </div>
          </div>
        </section>

        {/* Main Content: Video Player + Lectures Playlist */}
        {subjectLectures.length === 0 ? (
          <div className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/25 p-10 text-center space-y-2.5">
            <Video className="h-10 w-10 text-[#d4a373]/60 mx-auto" />
            <h2 className="text-base sm:text-lg font-black text-white">
              لا توجد محاضرات مسجلة مضافة لـ {selectedTrack?.label} بعد
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto">
              فور قيام الأستاذة أنسام الشريفي برفع المحاضرات المسجلة لهذه المادة ستظهر لكِ هنا تلقائياً ومرتبة حسب الفصول.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Clean Embedded Video Player Column */}
            <div className="lg:col-span-8 space-y-4">
              {activeLecture && (
                <div className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/30 overflow-hidden">
                  <div
                    className="relative aspect-video bg-[#081315] select-none"
                    onContextMenu={(e) => e.preventDefault()}
                  >
                    {canWatchActiveLecture && activeEmbed && activeEmbed.kind !== 'invalid' ? (
                      <ProtectedVideoFrame
                        videoId={activeLecture.id}
                        videoUrl={activeLecture.videoUrl}
                        title={activeLecture.title}
                        studentName={currentUser.fullName}
                        studentPhone={currentUser.phone}
                        showWatermark={currentUser.role === 'student' && !currentUser.isSuperAdmin}
                      />
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-4 bg-[#0d1f22]">
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#132a2e] border border-[#d4a373]/40 text-[#d4a373]">
                          <Lock className="h-8 w-8" />
                        </div>
                        <div className="space-y-1.5 max-w-md">
                          <h3 className="text-base sm:text-lg font-black text-white">
                            هذه المحاضرة مخصصة للمشتركات في {selectedTrack?.label}
                          </h3>
                          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                            أدخلي كود التفعيل الخاص بالمادة أو كود جميع المواد لفتح جميع المحاضرات المسجلة فوراً.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={onOpenActivationModal}
                          className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#d4a373] to-[#b57e49] px-6 text-xs sm:text-sm font-black text-[#0d1f22] hover:brightness-105 cursor-pointer"
                        >
                          <KeyRound className="h-4 w-4" />
                          <span>أدخلي كود التفعيل الآن</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Lecture Meta & Mark as Watched Button */}
                  <div className="p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#d4a373]">
                          <span className="inline-flex items-center gap-1">
                            <BookOpen className="h-3.5 w-3.5" />
                            {activeLecture.chapter}
                          </span>
                          {activeLecture.durationLabel && (
                            <>
                              <span className="text-slate-600">·</span>
                              <span className="inline-flex items-center gap-1 text-slate-300">
                                <Clock className="h-3.5 w-3.5" />
                                {activeLecture.durationLabel}
                              </span>
                            </>
                          )}
                        </div>
                        <h2 className="text-lg sm:text-xl font-black text-white leading-snug">
                          {activeLecture.title}
                        </h2>
                        {activeLecture.description && (
                          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                            {activeLecture.description}
                          </p>
                        )}
                      </div>

                      {canWatchActiveLecture && (
                        <button
                          type="button"
                          onClick={() => toggleRecordedLectureWatched(activeLecture.id)}
                          className={`min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl px-5 text-xs sm:text-sm font-black transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            watchedSet.has(activeLecture.id)
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 hover:bg-emerald-500/30'
                              : 'bg-gradient-to-l from-[#1f5c59] to-[#26736f] text-white border border-[#d4a373]/50 hover:brightness-110'
                          }`}
                        >
                          {watchedSet.has(activeLecture.id) ? (
                            <>
                              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                              <span>تمت المشاهدة ✓</span>
                            </>
                          ) : (
                            <>
                              <Circle className="h-4 w-4 text-[#d4a373]" />
                              <span>تحديد: تمت المشاهدة</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-slate-400 border-t border-[#d4a373]/15 pt-3">
                      <ShieldCheck className="h-4 w-4 text-[#d4a373] shrink-0" />
                      <span>
                        يتم حفظ تقدمكِ تلقائياً في حسابكِ السحابي لمتابعة نسبة الإنجاز في كل مادة.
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
                  قائمة المحاضرات ({subjectLectures.length})
                </h3>
                <span className="text-[11px] font-bold text-[#d4a373]">
                  {subjectStats.watched} مكتملة
                </span>
              </div>

              <div className="space-y-2 max-h-[540px] overflow-y-auto pl-1">
                {subjectLectures.map((lecture, idx) => (
                  <LecturePlaylistItem
                    key={lecture.id}
                    lecture={lecture}
                    index={idx}
                    isSelected={activeLecture?.id === lecture.id}
                    isWatched={watchedSet.has(lecture.id)}
                    unlocked={Boolean(lecture.isFreePreview || currentSubjectUnlocked)}
                    onSelect={handleSelectLecture}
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
StudentRecordedLecturesView.displayName = 'StudentRecordedLecturesView';
