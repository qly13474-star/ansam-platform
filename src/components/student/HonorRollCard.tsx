import React, { memo, useMemo } from 'react';
import { Crown, Trophy, Medal, Award } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';

const ARABIC_RANKS = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة'];

interface HonorRollEntry {
  studentId: string;
  studentName: string;
  trackLabel: string;
  totalScore: number;
  totalPossible: number;
  quizCount: number;
  avgPercentage: number;
}

export const HonorRollCard: React.FC = memo(() => {
  const { db, currentUser, getTrackName } = usePlatform();

  const topFive = useMemo<HonorRollEntry[]>(() => {
    // Keep highest score per (studentId, quizId) so retakes don't inflate total
    const bestByStudentQuiz = new Map<
      string,
      { studentId: string; studentName: string; track: string; score: number; total: number; percentage: number }
    >();

    for (const attempt of db.quizAttempts) {
      const key = `${attempt.studentId}__${attempt.quizId}`;
      const existing = bestByStudentQuiz.get(key);
      if (!existing || attempt.score > existing.score) {
        bestByStudentQuiz.set(key, {
          studentId: attempt.studentId,
          studentName: attempt.studentName || 'طالبة متفوقة',
          track: attempt.track,
          score: attempt.score,
          total: attempt.total,
          percentage: attempt.percentage,
        });
      }
    }

    const grouped = new Map<
      string,
      {
        studentId: string;
        studentName: string;
        track: string;
        totalScore: number;
        totalPossible: number;
        quizCount: number;
      }
    >();

    for (const entry of bestByStudentQuiz.values()) {
      const prev = grouped.get(entry.studentId);
      if (!prev) {
        grouped.set(entry.studentId, {
          studentId: entry.studentId,
          studentName: entry.studentName,
          track: entry.track,
          totalScore: entry.score,
          totalPossible: entry.total,
          quizCount: 1,
        });
      } else {
        prev.totalScore += entry.score;
        prev.totalPossible += entry.total;
        prev.quizCount += 1;
      }
    }

    return Array.from(grouped.values())
      .map((item) => ({
        studentId: item.studentId,
        studentName: item.studentName,
        trackLabel: getTrackName(item.track),
        totalScore: item.totalScore,
        totalPossible: item.totalPossible,
        quizCount: item.quizCount,
        avgPercentage:
          item.totalPossible > 0
            ? Math.round((item.totalScore / item.totalPossible) * 100)
            : 0,
      }))
      .sort((a, b) => {
        if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
        if (b.avgPercentage !== a.avgPercentage) return b.avgPercentage - a.avgPercentage;
        return b.quizCount - a.quizCount;
      })
      .slice(0, 5);
  }, [db.quizAttempts, getTrackName]);

  return (
    <section className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/30 p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#d4a373]/20 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#d4a373] to-[#b57e49] text-[#0d1f22] shrink-0">
            <Crown className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-white">
              لوحة الشرف — المتفوقات الخمس الأوائل
            </h2>
            <p className="text-xs text-slate-300">
              أعلى مجموع درجات في الكوزات الإلكترونية على مستوى المنصة
            </p>
          </div>
        </div>
        <span className="text-[11px] font-extrabold text-[#d4a373]">
          تتحدث تلقائياً بعد كل كوز
        </span>
      </div>

      {topFive.length === 0 ? (
        <div className="rounded-xl bg-[#0d1f22] border border-[#d4a373]/15 p-6 text-center space-y-1.5">
          <Trophy className="h-7 w-7 text-[#d4a373]/70 mx-auto" />
          <p className="text-sm font-bold text-slate-200">
            كوني أول متفوقة في لوحة الشرف!
          </p>
          <p className="text-xs text-slate-400">
            أتمّي أول كوز إلكتروني في دوراتكِ ليظهر اسمكِ ومجموع درجاتكِ هنا.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {topFive.map((student, idx) => {
            const isFirst = idx === 0;
            const isMe = currentUser?.id === student.studentId;
            const RankIcon = idx === 0 ? Crown : idx === 1 ? Trophy : idx === 2 ? Medal : Award;
            return (
              <div
                key={student.studentId}
                className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition-all ${
                  isFirst
                    ? 'bg-gradient-to-b from-[#d4a373]/20 to-[#0d1f22] border-[#d4a373]'
                    : isMe
                      ? 'bg-[#1f5c59]/35 border-emerald-400/50'
                      : 'bg-[#0d1f22] border-[#d4a373]/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-black ${
                      isFirst ? 'text-[#f3d8b8]' : 'text-[#d4a373]'
                    }`}
                  >
                    <RankIcon className="h-4 w-4 shrink-0" />
                    <span>المرتبة {ARABIC_RANKS[idx] || idx + 1}</span>
                  </span>
                  <span className="text-[11px] font-black text-emerald-300 tabular-nums">
                    {student.avgPercentage}%
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-black text-white truncate">
                    {student.studentName}
                    {isMe ? ' (أنتِ)' : ''}
                  </h3>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">
                    {student.trackLabel}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-[#d4a373]/15 pt-2 text-[11px] font-bold">
                  <span className="text-slate-300">{student.quizCount} كوزات</span>
                  <span className="text-[#d4a373] font-black tabular-nums">
                    {student.totalScore} / {student.totalPossible}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
});

HonorRollCard.displayName = 'HonorRollCard';
