import React, { memo, useCallback, useDeferredValue, useMemo, useState } from 'react';
import { FileText, Plus, Trash2, Sparkles, Search, CheckCircle2 } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { MinisterialQuestion, TrackId, TrackOption } from '../../types';

/* -------------------------------------------------------------------------- */
/* Isolated Add Ministerial Question Form (Zero list re-renders on typing)    */
/* -------------------------------------------------------------------------- */
interface AddMinisterialQuestionFormProps {
  tracks: TrackOption[];
  onAdd: (input: {
    subjectId: TrackId;
    yearTerm: string;
    questionText: string;
    modelAnswer: string;
    isCandidate?: boolean;
  }) => void;
}

const AddMinisterialQuestionForm: React.FC<AddMinisterialQuestionFormProps> = memo(
  ({ tracks, onAdd }) => {
    const [subjectId, setSubjectId] = useState<TrackId>(tracks[0]?.id ?? 'nutrition');
    const [yearTerm, setYearTerm] = useState('2024 الدور الأول');
    const [questionText, setQuestionText] = useState('');
    const [modelAnswer, setModelAnswer] = useState('');
    const [isCandidate, setIsCandidate] = useState(true);
    const [feedback, setFeedback] = useState<string | null>(null);

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      setFeedback(null);
      if (!questionText.trim() || !modelAnswer.trim()) {
        setFeedback('يرجى كتابة نص السؤال الوزاري والجواب النموذجي.');
        return;
      }

      onAdd({
        subjectId,
        yearTerm: yearTerm.trim() || 'وزاري مكرر',
        questionText: questionText.trim(),
        modelAnswer: modelAnswer.trim(),
        isCandidate,
      });

      setQuestionText('');
      setModelAnswer('');
      setFeedback('تمت إضافة السؤال الوزاري وحفظه في Cloud Firestore بنجاح!');
    };

    return (
      <section className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/30 p-5 sm:p-6 space-y-5">
        <div className="space-y-1 border-b border-[#d4a373]/20 pb-4">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#d4a373]">
            <FileText className="h-4 w-4" />
            <span>بنك الأسئلة الوزارية والمرشحات</span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-white">
            إضافة سؤال وزاري أو مرشح مع الجواب النموذجي
          </h2>
          <p className="text-xs text-slate-300">
            تظهر هذه البطاقات للطالبات في تبويب «الأسئلة الوزارية» مع زر إخفاء وإظهار الجواب النموذجي للمراجعة الذاتية.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5">
            <label className="block text-xs font-bold text-slate-200 mb-1.5">المادة</label>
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
            <label className="block text-xs font-bold text-slate-200 mb-1.5">السنة / الدور</label>
            <input
              type="text"
              value={yearTerm}
              onChange={(e) => setYearTerm(e.target.value)}
              placeholder="مثال: 2024 الدور الأول"
              className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/30 bg-[#0d1f22] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3 flex items-end pb-2">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#e8c396] cursor-pointer">
              <input
                type="checkbox"
                checked={isCandidate}
                onChange={(e) => setIsCandidate(e.target.checked)}
                className="h-4 w-4 rounded accent-[#d4a373]"
              />
              <span>وسم كـ «مرشح مهم»</span>
            </label>
          </div>

          <div className="md:col-span-12">
            <label className="block text-xs font-bold text-slate-200 mb-1.5">نص السؤال الوزاري</label>
            <textarea
              rows={2}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="اكتبي نص السؤال الوزاري هنا..."
              className="w-full rounded-xl border border-[#d4a373]/30 bg-[#0d1f22] p-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
            />
          </div>

          <div className="md:col-span-12">
            <label className="block text-xs font-bold text-slate-200 mb-1.5">الجواب النموذجي</label>
            <textarea
              rows={4}
              value={modelAnswer}
              onChange={(e) => setModelAnswer(e.target.value)}
              placeholder="اكتبي الجواب النموذجي المرتّب بنقاط واضحة..."
              className="w-full rounded-xl border border-[#d4a373]/30 bg-[#0d1f22] p-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
            />
          </div>

          <div className="md:col-span-12 flex justify-end">
            <button
              type="submit"
              className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#d4a373] to-[#b57e49] px-6 text-xs sm:text-sm font-black text-[#0d1f22] hover:brightness-105 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>إضافة السؤال إلى البنك الوزاري</span>
            </button>
          </div>
        </form>

        {feedback && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-4 py-2.5 text-xs font-bold text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}
      </section>
    );
  }
);
AddMinisterialQuestionForm.displayName = 'AddMinisterialQuestionForm';

/* -------------------------------------------------------------------------- */
/* Memoized Question Card                                                     */
/* -------------------------------------------------------------------------- */
interface AdminMinisterialQuestionCardProps {
  question: MinisterialQuestion;
  subjectLabel: string;
  canDelete: boolean;
  onDelete: (id: string) => void;
}

const AdminMinisterialQuestionCard: React.FC<AdminMinisterialQuestionCardProps> = memo(
  ({ question, subjectLabel, canDelete, onDelete }) => (
    <article className="rounded-xl bg-[#0d1f22] border border-[#d4a373]/20 p-4 space-y-2.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
          <span className="text-[#d4a373]">{subjectLabel}</span>
          <span className="text-slate-600">·</span>
          <span className="text-slate-300">{question.yearTerm}</span>
          {question.isCandidate && (
            <>
              <span className="text-slate-600">·</span>
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <Sparkles className="h-3 w-3" /> مرشح وزاري
              </span>
            </>
          )}
        </div>

        {canDelete && (
          <button
            type="button"
            onClick={() => onDelete(question.id)}
            className="rounded-lg border border-rose-500/35 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20 cursor-pointer shrink-0"
            title="حذف السؤال"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <h3 className="text-sm sm:text-base font-black text-white leading-relaxed">
        {question.questionText}
      </h3>

      <div className="rounded-lg bg-[#132a2e] border border-[#1f5c59]/60 p-3 text-xs sm:text-sm text-slate-200 whitespace-pre-line leading-relaxed">
        <span className="block text-[11px] font-extrabold text-[#d4a373] mb-1">
          الجواب النموذجي:
        </span>
        {question.modelAnswer}
      </div>
    </article>
  )
);
AdminMinisterialQuestionCard.displayName = 'AdminMinisterialQuestionCard';

/* -------------------------------------------------------------------------- */
/* Main AdminMinisterialBank Container                                        */
/* -------------------------------------------------------------------------- */
export const AdminMinisterialBank: React.FC = memo(() => {
  const { db, canDelete, addMinisterialQuestion, deleteMinisterialQuestion, getTrackName } =
    usePlatform();

  const [filterSubject, setFilterSubject] = useState<'all' | TrackId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);

  const filteredQuestions = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return db.ministerialQuestions.filter((item) => {
      if (filterSubject !== 'all' && item.subjectId !== filterSubject) return false;
      if (!q) return true;
      return (
        item.questionText.toLowerCase().includes(q) ||
        item.modelAnswer.toLowerCase().includes(q) ||
        item.yearTerm.toLowerCase().includes(q)
      );
    });
  }, [db.ministerialQuestions, filterSubject, deferredSearch]);

  const handleDelete = useCallback(
    (id: string) => {
      deleteMinisterialQuestion(id);
    },
    [deleteMinisterialQuestion]
  );

  return (
    <div className="space-y-6">
      <AddMinisterialQuestionForm tracks={db.tracks} onAdd={addMinisterialQuestion} />

      <section className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/25 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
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
              الكل ({db.ministerialQuestions.length})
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
                {track.shortLabel}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث في الأسئلة..."
              className="w-full min-h-[38px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] pr-9 pl-3 text-xs text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
            />
            <Search className="h-4 w-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <div className="space-y-3">
          {filteredQuestions.map((q) => (
            <AdminMinisterialQuestionCard
              key={q.id}
              question={q}
              subjectLabel={q.subjectLabel || getTrackName(q.subjectId)}
              canDelete={canDelete}
              onDelete={handleDelete}
            />
          ))}
        </div>
      </section>
    </div>
  );
});
AdminMinisterialBank.displayName = 'AdminMinisterialBank';
