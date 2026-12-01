import React, { memo, useDeferredValue, useMemo, useState } from 'react';
import { FileText, Eye, EyeOff, Sparkles, Search, BookOpen } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { MinisterialQuestion, TrackId } from '../../types';
import { PlatformSubPageBar } from '../common/PlatformThemeUI';

interface StudentMinisterialBankViewProps {
  onBack: () => void;
}

/* -------------------------------------------------------------------------- */
/* Isolated Memoized Flashcard (Local reveal state — 0 sibling re-renders)    */
/* -------------------------------------------------------------------------- */
interface MinisterialFlashcardProps {
  item: MinisterialQuestion;
  index: number;
  subjectLabel: string;
}

const MinisterialFlashcard: React.FC<MinisterialFlashcardProps> = memo(
  ({ item, index, subjectLabel }) => {
    const [isRevealed, setIsRevealed] = useState(false);

    return (
      <article className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/25 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[#d4a373]">س{index + 1}</span>
            <span className="text-slate-600">·</span>
            <span className="text-white">{subjectLabel}</span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-300">{item.yearTerm}</span>
          </div>
          {item.isCandidate && (
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              مرشح وزاري مهم
            </span>
          )}
        </div>

        <h2 className="text-base sm:text-lg font-black text-white leading-relaxed">
          {item.questionText}
        </h2>

        <div>
          <button
            type="button"
            onClick={() => setIsRevealed((prev) => !prev)}
            className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl px-4 text-xs sm:text-sm font-black transition-colors cursor-pointer ${
              isRevealed
                ? 'bg-[#0d1f22] text-[#e8c396] border border-[#d4a373]/40'
                : 'bg-gradient-to-l from-[#1f5c59] to-[#26736f] text-white border border-[#d4a373]/45 hover:brightness-110'
            }`}
          >
            {isRevealed ? (
              <>
                <EyeOff className="h-4 w-4 text-[#d4a373]" />
                <span>إخفاء الجواب النموذجي</span>
              </>
            ) : (
              <>
                <Eye className="h-4 w-4 text-[#d4a373]" />
                <span>إظهار الجواب النموذجي</span>
              </>
            )}
          </button>
        </div>

        {isRevealed && (
          <div className="rounded-xl bg-[#0d1f22] border border-emerald-400/35 p-4 space-y-1.5">
            <div className="text-xs font-extrabold text-emerald-300">الجواب النموذجي المعتمد:</div>
            <p className="text-xs sm:text-sm text-slate-100 whitespace-pre-line leading-relaxed">
              {item.modelAnswer}
            </p>
          </div>
        )}
      </article>
    );
  }
);
MinisterialFlashcard.displayName = 'MinisterialFlashcard';

export const StudentMinisterialBankView: React.FC<StudentMinisterialBankViewProps> = memo(
  ({ onBack }) => {
    const { db, currentUser, getTrackName } = usePlatform();

    const [selectedSubject, setSelectedSubject] = useState<'all' | TrackId>(
      currentUser?.track || 'all'
    );
    const [onlyCandidates, setOnlyCandidates] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const deferredSearch = useDeferredValue(searchQuery);

    const subjectCounts = useMemo(() => {
      const counts: Record<string, number> = {};
      for (const q of db.ministerialQuestions) {
        counts[q.subjectId] = (counts[q.subjectId] ?? 0) + 1;
      }
      return counts;
    }, [db.ministerialQuestions]);

    const filteredQuestions = useMemo(() => {
      const q = deferredSearch.trim().toLowerCase();
      return db.ministerialQuestions.filter((item) => {
        if (selectedSubject !== 'all' && item.subjectId !== selectedSubject) return false;
        if (onlyCandidates && !item.isCandidate) return false;
        if (!q) return true;
        return (
          item.questionText.toLowerCase().includes(q) ||
          item.yearTerm.toLowerCase().includes(q)
        );
      });
    }, [db.ministerialQuestions, selectedSubject, onlyCandidates, deferredSearch]);

    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <PlatformSubPageBar onBack={onBack} sectionLabel="بنك الأسئلة الوزارية والمرشحات" />

        {/* Header */}
        <section className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/30 p-5 sm:p-6 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#d4a373]">
              <FileText className="h-4 w-4" />
              <span>المراجعة الذكية للأسئلة الوزارية والمرشحات</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white">
              بنك الأسئلة الوزارية والمرشحات — الفنون التطبيقية
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              اختبري نفسكِ أولاً في الإجابة عن كل سؤال وزاري، ثم اضغطي على «إظهار الجواب النموذجي» لمطابقة إجابتكِ مع الإجابة المعتمدة.
            </p>
          </div>

          {/* 4 Subjects Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedSubject('all')}
              className={`min-h-[40px] rounded-xl px-4 text-xs font-black cursor-pointer transition-colors ${
                selectedSubject === 'all'
                  ? 'bg-[#d4a373] text-[#0d1f22]'
                  : 'bg-[#0d1f22] text-slate-200 border border-[#d4a373]/25 hover:border-[#d4a373]/60'
              }`}
            >
              جميع المواد ({db.ministerialQuestions.length})
            </button>
            {db.tracks.map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => setSelectedSubject(track.id)}
                className={`min-h-[40px] rounded-xl px-4 text-xs font-black cursor-pointer transition-colors ${
                  selectedSubject === track.id
                    ? 'bg-[#d4a373] text-[#0d1f22]'
                    : 'bg-[#0d1f22] text-slate-200 border border-[#d4a373]/25 hover:border-[#d4a373]/60'
                }`}
              >
                {track.shortLabel} ({subjectCounts[track.id] ?? 0})
              </button>
            ))}
          </div>

          {/* Search & Candidates Filter */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
            <div className="relative flex-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحثي عن سؤال أو سنة وزارية (مثال: 2024)..."
                className="w-full min-h-[42px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] pr-10 pl-3.5 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
              />
              <Search className="h-4 w-4 text-[#d4a373] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <button
              type="button"
              onClick={() => setOnlyCandidates((v) => !v)}
              className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl px-4 text-xs font-black border cursor-pointer whitespace-nowrap ${
                onlyCandidates
                  ? 'bg-[#1f5c59] border-[#d4a373] text-white'
                  : 'bg-[#0d1f22] border-[#d4a373]/25 text-slate-300 hover:text-white'
              }`}
            >
              <Sparkles className="h-4 w-4 text-[#d4a373]" />
              <span>{onlyCandidates ? 'المرشحات المهمة فقط ✓' : 'تصفية: المرشحات المهمة'}</span>
            </button>
          </div>
        </section>

        {/* Interactive Flashcards */}
        {filteredQuestions.length === 0 ? (
          <div className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 p-10 text-center space-y-2">
            <BookOpen className="h-9 w-9 text-[#d4a373]/60 mx-auto" />
            <p className="text-sm font-black text-white">لا توجد أسئلة مطابقة لبحثكِ حالياً</p>
            <p className="text-xs text-slate-400">
              جرّبي اختيار «جميع المواد» أو مسح نص البحث.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredQuestions.map((item, idx) => (
              <MinisterialFlashcard
                key={item.id}
                item={item}
                index={idx}
                subjectLabel={item.subjectLabel || getTrackName(item.subjectId)}
              />
            ))}
          </div>
        )}
      </div>
    );
  }
);
StudentMinisterialBankView.displayName = 'StudentMinisterialBankView';
