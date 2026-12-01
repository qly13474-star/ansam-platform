import React, { memo, useMemo, useState } from 'react';
import { Globe, KeyRound, Lock, Mic, ShieldCheck, Volume2 } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { VoiceNote } from '../../types';
import { PlatformSubPageBar } from '../common/PlatformThemeUI';
import { ProtectedAudioPlayer } from '../security/ProtectedAudioPlayer';

interface StudentVoiceNotesViewProps {
  onBack?: () => void;
  onOpenActivationModal: () => void;
}

const StudentVoiceNoteCard: React.FC<{ note: VoiceNote }> = memo(({ note }) => (
  <article
    onContextMenu={(e) => e.preventDefault()}
    className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/25 p-4 sm:p-5 space-y-3.5"
  >
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-lg bg-[#1f5c59]/45 border border-[#d4a373]/35 px-2.5 py-0.5 font-extrabold text-[#d4a373]">
          {note.subjectLabel}
        </span>
        {note.isPublicForAll && (
          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 border border-emerald-400/35 px-2 py-0.5 text-[11px] font-bold text-emerald-200">
            <Globe className="h-3 w-3" />
            <span>رسالة عامة للجميع</span>
          </span>
        )}
      </div>
      <span className="font-mono text-[11px] text-slate-400 tabular-nums" dir="ltr">
        {note.createdAt}
      </span>
    </div>

    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1f5c59]/30 border border-[#d4a373]/30 text-[#d4a373] shrink-0">
        <Mic className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <h2 className="text-sm sm:text-base font-extrabold text-white break-words">
          {note.title}
        </h2>
        <p className="text-[11px] text-slate-400">الأستاذة أنسام الشريفي</p>
      </div>
    </div>

    <ProtectedAudioPlayer
      src={note.audioDataUrl}
      durationHintSeconds={note.durationSeconds}
      title={note.title}
    />
  </article>
));

StudentVoiceNoteCard.displayName = 'StudentVoiceNoteCard';

export const StudentVoiceNotesView: React.FC<StudentVoiceNotesViewProps> = memo(
  ({ onBack, onOpenActivationModal }) => {
    const { db, currentUser } = usePlatform();
    const [subjectFilter, setSubjectFilter] = useState<string>('all');

    const hasActiveSubscription = useMemo(() => {
      if (!currentUser) return false;
      if (currentUser.role === 'admin' || currentUser.isSuperAdmin) return true;
      return Boolean(
        currentUser.isActive &&
          ((currentUser.unlockedSubjectIds?.length ?? 0) > 0 ||
            currentUser.enrolledCourseIds.length > 0 ||
            (currentUser.unlockedLessonIds?.length ?? 0) > 0 ||
            (currentUser.lastRedeemedCode && currentUser.lastRedeemedCode.trim().length > 0))
      );
    }, [currentUser]);

    // Accessible notes: subscribed students hear all; unsubscribed students hear public general notes only
    const accessibleNotes = useMemo(() => {
      const sorted = [...db.voiceNotes].sort(
        (a, b) =>
          (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0) ||
          (b.createdAt || '').localeCompare(a.createdAt || '')
      );
      if (hasActiveSubscription) return sorted;
      return sorted.filter((n) => n.isPublicForAll);
    }, [db.voiceNotes, hasActiveSubscription]);

    const filteredNotes = useMemo(() => {
      if (subjectFilter === 'all') return accessibleNotes;
      return accessibleNotes.filter((n) => n.subjectId === subjectFilter);
    }, [accessibleNotes, subjectFilter]);

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        {onBack && <PlatformSubPageBar onBack={onBack} sectionLabel="غرفة الفويزات الصوتية" />}

        {/* Header Banner */}
        <section className="rounded-3xl bg-[#132a2e] text-white p-6 sm:p-8 border border-[#d4a373]/25">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1f5c59] via-[#266e6a] to-[#b57f4b] text-white shrink-0">
                <Mic className="h-6 w-6" />
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-extrabold text-[#d4a373]">
                  قناة الرسائل الصوتية · الأستاذة أنسام الشريفي
                </p>
                <h1 className="text-xl sm:text-2xl font-extrabold text-white">
                  غرفة الفويزات الصوتية
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 font-reading leading-relaxed max-w-2xl">
                  استمعي لأحدث التوجيهات والملاحظات الصوتية والملخصات السريعة مباشرة من الأستاذة أنسام الشريفي مرتّبة من الأحدث للأقدم.
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-xl bg-[#0d1f22] border border-[#d4a373]/30 px-3 py-2 text-xs font-bold text-[#d4a373] shrink-0">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>استماع داخلي محمي</span>
            </div>
          </div>
        </section>

        {/* Unsubscribed student upgrade/activation banner */}
        {!hasActiveSubscription && (
          <section className="rounded-2xl bg-[#132a2e] border-2 border-[#d4a373]/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 border border-[#d4a373]/40 text-[#d4a373] shrink-0">
                <Lock className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-sm sm:text-base font-extrabold text-white">
                  فويزات المواد الخاصة محصورة بالطالبات المشتركات
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  يمكنكِ الاستماع للفويزات العامة المتاحة للجميع أدناه، ولفَتح جميع فويزات المواد الأربع يرجى تفعيل كود الاشتراك الخاص بكِ.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenActivationModal}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] px-5 text-xs sm:text-sm font-extrabold text-white hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <KeyRound className="h-4 w-4 text-[#d4a373]" />
              <span>تفعيل كود الاشتراك</span>
            </button>
          </section>
        )}

        {/* Subject Filter Strip */}
        {accessibleNotes.length > 0 && (
          <div className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 p-3.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSubjectFilter('all')}
              className={`min-h-[38px] rounded-xl px-3.5 text-xs font-extrabold transition-colors cursor-pointer ${
                subjectFilter === 'all'
                  ? 'bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] text-white'
                  : 'bg-white/[0.06] text-slate-300 hover:bg-white/10'
              }`}
            >
              الكل ({accessibleNotes.length})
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
              عام ({accessibleNotes.filter((n) => n.subjectId === 'general').length})
            </button>
            {hasActiveSubscription &&
              db.tracks.map((trk) => {
                const count = accessibleNotes.filter((n) => n.subjectId === trk.id).length;
                if (count === 0) return null;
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
        )}

        {/* Voice Notes Feed */}
        {filteredNotes.length === 0 ? (
          <section className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 p-10 text-center space-y-3">
            <Volume2 className="h-10 w-10 text-[#d4a373]/70 mx-auto" />
            <h2 className="text-base font-extrabold text-white">
              {hasActiveSubscription
                ? 'لا توجد فويزات صوتية مضافة حالياً'
                : 'لا توجد فويزات عامة حالياً — فعّلي اشتراككِ للاستماع لكامل القناة'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
              {hasActiveSubscription
                ? 'فور إرسال الأستاذة أنسام الشريفي لأي رسالة صوتية جديدة ستظهر هنا مباشرة.'
                : 'فعّلي كود الاشتراك الخاص بكِ لفتح جميع الفويزات الصوتية الخاصة بالمواد الأربع.'}
            </p>
            {!hasActiveSubscription && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onOpenActivationModal}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] px-5 text-xs sm:text-sm font-extrabold text-white hover:brightness-110 cursor-pointer"
                >
                  <KeyRound className="h-4 w-4 text-[#d4a373]" />
                  <span>إدخال كود التفعيل</span>
                </button>
              </div>
            )}
          </section>
        ) : (
          <div className="space-y-4">
            {filteredNotes.map((note) => (
              <StudentVoiceNoteCard key={note.id} note={note} />
            ))}
          </div>
        )}
      </div>
    );
  }
);

StudentVoiceNotesView.displayName = 'StudentVoiceNotesView';
