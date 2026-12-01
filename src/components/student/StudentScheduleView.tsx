import React, { useMemo } from 'react';
import { CalendarDays, Clock, Radio, BookOpen, ExternalLink, Video } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { ARABIC_WEEKDAYS, isWeeklySlotForStudent } from '../../utils/parentReport';
import { PlatformSubPageBar } from '../common/PlatformThemeUI';

interface StudentScheduleViewProps {
  onBack: () => void;
  onOpenLectures: () => void;
}

export const StudentScheduleView: React.FC<StudentScheduleViewProps> = ({
  onBack,
  onOpenLectures,
}) => {
  const { db, currentUser, getTrackName } = usePlatform();

  const mySlots = useMemo(() => {
    if (!currentUser) return [];
    return db.weeklySchedule.filter((slot) => isWeeklySlotForStudent(slot, currentUser));
  }, [db.weeklySchedule, currentUser]);

  const groupedByDay = useMemo(() => {
    return ARABIC_WEEKDAYS.map((day) => ({
      day,
      slots: mySlots.filter((s) => s.dayOfWeek === day),
    })).filter((group) => group.slots.length > 0);
  }, [mySlots]);

  if (!currentUser) return null;

  const hasActiveExternalLive = Boolean(
    db.externalBroadcast.isActive && db.externalBroadcast.url.trim()
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PlatformSubPageBar onBack={onBack} sectionLabel="جدول المحاضرات والبث الأسبوعي" />

      {/* Emerald & Gold Header */}
      <section className="rounded-2xl bg-[#132a2e] text-white p-6 sm:p-7 border border-[#d4a373]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#d4a373]">
            <CalendarDays className="h-4 w-4" />
            <span>مواعيد المحاضرات والبث الخارجي الخاصة بمرحلتكِ</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white">
            الجدول الأسبوعي — {getTrackName(currentUser.track)}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            {currentUser.subStage}
            {currentUser.branch ? ` · فرع ${currentUser.branch}` : ''}
            {currentUser.department ? ` · قسم ${currentUser.department}` : ''}
            {' · '}جميع المواعيد بتوقيت بغداد
          </p>
        </div>

        {hasActiveExternalLive ? (
          <a
            href={db.externalBroadcast.url}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] px-5 text-xs sm:text-sm font-extrabold text-white hover:brightness-105 whitespace-nowrap shrink-0"
          >
            <Radio className="h-4 w-4" />
            <span>انضمي للبث المباشر الآن</span>
            <ExternalLink className="h-4 w-4" />
          </a>
        ) : (
          <button
            type="button"
            onClick={onOpenLectures}
            className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0d1f22] border border-[#d4a373]/40 px-5 text-xs sm:text-sm font-extrabold text-[#e8c396] hover:border-[#d4a373] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Video className="h-4 w-4 text-[#d4a373]" />
            <span>المحاضرات المسجلة</span>
          </button>
        )}
      </section>

      {/* Schedule Grouped by Weekday */}
      {groupedByDay.length === 0 ? (
        <div className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 p-8 text-center space-y-2">
          <CalendarDays className="h-8 w-8 text-slate-300 mx-auto" />
          <p className="text-sm font-extrabold text-slate-100">
            لا توجد مواعيد مجدولة لمرحلتكِ حالياً
          </p>
          <p className="text-xs text-slate-400 font-reading">
            فور إضافة الأستاذة أنسام للمواعيد الأسبوعية الخاصة بصفكِ، ستظهر لكِ هنا تلقائياً ومرتبة حسب الأيام.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByDay.map(({ day, slots }) => (
            <section
              key={day}
              className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 overflow-hidden"
            >
              <div className="bg-white/[0.04] border-b border-[#d4a373]/20 px-5 py-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0d1f22] text-[#d4a373]">
                    <CalendarDays className="h-4 w-4" />
                  </span>
                  <h2 className="text-sm sm:text-base font-extrabold text-white">يوم {day}</h2>
                </div>
                <span className="text-xs font-bold text-slate-400 tabular-nums">
                  {slots.length} {slots.length === 1 ? 'موعد' : 'مواعيد'}
                </span>
              </div>

              <div className="divide-y divide-[#d4a373]/15">
                {slots.map((slot) => (
                  <div
                    key={slot.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1 font-extrabold text-[#d4a373] tabular-nums">
                          <Clock className="h-3.5 w-3.5" />
                          <span>{slot.timeLabel}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-slate-200">{slot.subStage}</span>
                        {slot.branch && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-slate-200">{slot.branch}</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-[#d4a373] shrink-0" />
                        <span>{slot.subject}</span>
                      </h3>
                      {slot.note && (
                        <p className="text-xs sm:text-sm text-slate-300 font-reading">
                          {slot.note}
                        </p>
                      )}
                    </div>

                    {hasActiveExternalLive ? (
                      <a
                        href={db.externalBroadcast.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] px-4 text-xs font-extrabold text-white hover:brightness-110 whitespace-nowrap shrink-0"
                      >
                        <Radio className="h-3.5 w-3.5" />
                        <span>انضمي للبث المباشر الآن</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={onOpenLectures}
                        className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d4a373]/35 bg-[#0d1f22] px-4 text-xs font-extrabold text-[#e8c396] hover:border-[#d4a373] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Video className="h-3.5 w-3.5 text-[#d4a373]" />
                        <span>المحاضرات المسجلة</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
