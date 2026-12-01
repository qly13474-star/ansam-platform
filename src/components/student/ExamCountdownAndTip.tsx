import React, { memo, useEffect, useState } from 'react';
import { CalendarClock, Sparkles } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';

interface RemainingTime {
  days: number;
  hours: number;
  minutes: number;
  isPast: boolean;
}

function computeRemaining(targetIso: string): RemainingTime {
  const targetMs = new Date(targetIso).getTime();
  if (!Number.isFinite(targetMs)) {
    return { days: 0, hours: 0, minutes: 0, isPast: false };
  }
  const diff = targetMs - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, isPast: true };
  }
  const totalMinutes = Math.floor(diff / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  return { days, hours, minutes, isPast: false };
}

export const ExamCountdownAndTip: React.FC = memo(() => {
  const { db } = usePlatform();
  const [remaining, setRemaining] = useState<RemainingTime>(() =>
    computeRemaining(db.examTargetDate)
  );

  useEffect(() => {
    setRemaining(computeRemaining(db.examTargetDate));
    const timer = window.setInterval(() => {
      setRemaining(computeRemaining(db.examTargetDate));
    }, 30000);
    return () => window.clearInterval(timer);
  }, [db.examTargetDate]);

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Ministerial Exam Countdown */}
      <div className="lg:col-span-5 rounded-2xl bg-[#132a2e] border border-[#d4a373]/30 p-4 sm:p-5 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#d4a373]">
            <CalendarClock className="h-4 w-4 shrink-0" />
            <span>العد التنازلي للامتحانات الوزارية</span>
          </div>
        </div>

        <p className="text-xs sm:text-sm font-bold text-slate-200 truncate">
          {db.examCountdownTitle || 'الامتحانات الوزارية — السادس فنون تطبيقية'}
        </p>

        {remaining.isPast ? (
          <div className="rounded-xl bg-[#0d1f22] border border-emerald-400/35 px-4 py-3 text-center text-xs sm:text-sm font-black text-emerald-300">
            انطلقت الامتحانات الوزارية — بالتوفيق والتفوق الدائم!
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-xl bg-[#0d1f22] border border-[#d4a373]/25 py-2.5 px-2">
              <div className="text-xl sm:text-2xl font-black text-[#d4a373] tabular-nums">
                {remaining.days}
              </div>
              <div className="text-[11px] font-bold text-slate-300 mt-0.5">يوم</div>
            </div>
            <div className="rounded-xl bg-[#0d1f22] border border-[#d4a373]/25 py-2.5 px-2">
              <div className="text-xl sm:text-2xl font-black text-white tabular-nums">
                {remaining.hours}
              </div>
              <div className="text-[11px] font-bold text-slate-300 mt-0.5">ساعة</div>
            </div>
            <div className="rounded-xl bg-[#0d1f22] border border-[#d4a373]/25 py-2.5 px-2">
              <div className="text-xl sm:text-2xl font-black text-emerald-300 tabular-nums">
                {remaining.minutes}
              </div>
              <div className="text-[11px] font-bold text-slate-300 mt-0.5">دقيقة</div>
            </div>
          </div>
        )}
      </div>

      {/* Teacher's Daily Tip */}
      <div className="lg:col-span-7 rounded-2xl bg-gradient-to-l from-[#132a2e] via-[#153539] to-[#1a4345] border border-[#d4a373]/35 p-4 sm:p-5 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#d4a373]">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>نصيحة الأستاذة اليوم</span>
          </div>
          {db.dailyTipUpdatedAt && (
            <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
              {db.dailyTipUpdatedAt}
            </span>
          )}
        </div>

        <p className="text-sm sm:text-base font-bold text-white leading-relaxed">
          «{db.dailyTipText}»
        </p>

        <div className="text-[11px] font-bold text-[#e8c396]">
          — الأستاذة أنسام الشريفي · تخصص الفنون التطبيقية
        </div>
      </div>
    </section>
  );
});

ExamCountdownAndTip.displayName = 'ExamCountdownAndTip';
