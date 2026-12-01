import React, { memo, useCallback, useDeferredValue, useMemo, useState } from 'react';
import {
  KeyRound,
  Copy,
  Check,
  PlusCircle,
  Search,
  CheckCircle2,
  Clock,
  Trash2,
  Wallet,
  BookOpen,
  Video,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { ActivationCode, ActivationCodeScope, Course, TrackId, TrackOption } from '../../types';
import { formatIqd } from '../../utils/subscription';
import { SecurityPinModal } from './SecurityPinModal';

/* -------------------------------------------------------------------------- */
/* Isolated Generator Form Card (Typing price/scope never re-renders table)   */
/* -------------------------------------------------------------------------- */
interface CodeGeneratorFormCardProps {
  tracks: TrackOption[];
  courses: Course[];
  getTrackName: (trackId: TrackId) => string;
  onGenerate: (input: {
    scope?: ActivationCodeScope;
    subjectId?: TrackId;
    courseId?: string;
    lessonId?: string;
    count: number;
    priceIqd: number;
  }) => ActivationCode[];
  onBanner: (msg: string) => void;
}

const CodeGeneratorFormCard: React.FC<CodeGeneratorFormCardProps> = memo(
  ({ tracks, courses, getTrackName, onGenerate, onBanner }) => {
    const initialCourse = courses[0];
    const [codeScope, setCodeScope] = useState<ActivationCodeScope>('subject');
    const [selectedSubjectId, setSelectedSubjectId] = useState(tracks[0]?.id ?? 'nutrition');
    const [selectedCourseId, setSelectedCourseId] = useState(initialCourse?.id ?? '');
    const [selectedLessonId, setSelectedLessonId] = useState(
      initialCourse?.lessons[0]?.id ?? ''
    );
    const [codePriceIqd, setCodePriceIqd] = useState<number>(50000);
    const [quantity, setQuantity] = useState<number>(1);

    const selectedCourse = useMemo(
      () => courses.find((c) => c.id === selectedCourseId) ?? courses[0],
      [courses, selectedCourseId]
    );
    const availableLessons = selectedCourse?.lessons ?? [];

    const handleSelectCourse = (courseId: string) => {
      setSelectedCourseId(courseId);
      const course = courses.find((c) => c.id === courseId);
      if (!course) return;
      if (codeScope === 'lesson') {
        const firstLesson = course.lessons[0];
        setSelectedLessonId(firstLesson?.id ?? '');
        setCodePriceIqd(firstLesson?.priceIqd ?? 10000);
      } else {
        setCodePriceIqd(course.priceIqd ?? 50000);
      }
    };

    const handleSwitchScope = (nextScope: ActivationCodeScope) => {
      setCodeScope(nextScope);
      if (nextScope === 'all_subjects') {
        setCodePriceIqd(150000);
      } else if (nextScope === 'subject') {
        setCodePriceIqd(50000);
      } else if (nextScope === 'lesson' && selectedCourse) {
        const firstLesson = selectedCourse.lessons[0];
        setSelectedLessonId(firstLesson?.id ?? '');
        setCodePriceIqd(firstLesson?.priceIqd ?? 10000);
      } else if (nextScope === 'course' && selectedCourse) {
        setCodePriceIqd(selectedCourse.priceIqd ?? 50000);
      }
    };

    const handleSelectLesson = (lessonId: string) => {
      setSelectedLessonId(lessonId);
      const lesson = availableLessons.find((l) => l.id === lessonId);
      if (lesson) setCodePriceIqd(lesson.priceIqd ?? 0);
    };

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if ((codeScope === 'course' || codeScope === 'lesson') && !selectedCourse) return;
      if (codeScope === 'lesson' && !selectedLessonId) return;

      const created = onGenerate({
        scope: codeScope,
        subjectId: codeScope === 'subject' ? selectedSubjectId : undefined,
        courseId:
          codeScope === 'course' || codeScope === 'lesson' ? selectedCourse?.id : undefined,
        lessonId: codeScope === 'lesson' ? selectedLessonId : undefined,
        count: quantity,
        priceIqd: codePriceIqd,
      });

      const targetLabel =
        codeScope === 'all_subjects'
          ? 'جميع المواد الأربع'
          : codeScope === 'subject'
            ? getTrackName(selectedSubjectId)
            : codeScope === 'lesson'
              ? selectedCourse?.lessons.find((l) => l.id === selectedLessonId)?.title ||
                'المحاضرة المختارة'
              : selectedCourse?.title || 'الدورة المختارة';

      onBanner(
        `تم توليد ${created.length} كود بصيغة ANSAM-XXXX-XXXX لـ «${targetLabel}» ومزامنتها فوراً مع Cloud Firestore.`
      );
    };

    return (
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#d4a373]" />
            <h2 className="text-sm font-extrabold text-white">مولّد أكواد تفعيل جديد</h2>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white/[0.06]">
            {(
              [
                { id: 'subject', label: 'لمادة محددة' },
                { id: 'all_subjects', label: 'لجميع المواد الأربع' },
                { id: 'course', label: 'لدورة كاملة' },
                { id: 'lesson', label: 'لمحاضرة محددة' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSwitchScope(opt.id)}
                className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors cursor-pointer ${
                  codeScope === opt.id
                    ? 'bg-[#d4a373] text-[#0d1f22]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {opt.id === 'lesson' ? (
                  <Video className="h-3.5 w-3.5" />
                ) : (
                  <BookOpen className="h-3.5 w-3.5" />
                )}
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          {codeScope === 'subject' && (
            <div className="md:col-span-5">
              <label htmlFor="code-subject" className="block text-xs font-bold text-slate-200 mb-1.5">
                اختاري المادة المستهدفة
              </label>
              <select
                id="code-subject"
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-3 text-sm font-bold text-white"
              >
                {tracks.map((track) => (
                  <option key={track.id} value={track.id}>
                    {track.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {codeScope === 'all_subjects' && (
            <div className="md:col-span-5">
              <span className="block text-xs font-bold text-slate-200 mb-1.5">نطاق التفعيل</span>
              <div className="min-h-[44px] rounded-xl border border-[#d4a373]/40 bg-[#0d1f22] px-3.5 flex items-center text-xs sm:text-sm font-black text-[#e8c396]">
                يفتح جميع مواد الفنون التطبيقية الأربع + كل الدورات
              </div>
            </div>
          )}

          {(codeScope === 'course' || codeScope === 'lesson') && (
            <div className={codeScope === 'lesson' ? 'md:col-span-6' : 'md:col-span-5'}>
              <label htmlFor="code-course" className="block text-xs font-bold text-slate-200 mb-1.5">
                اختاري الدورة
              </label>
              <select
                id="code-course"
                value={selectedCourse?.id ?? ''}
                onChange={(e) => handleSelectCourse(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-3 text-sm font-medium text-white"
              >
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.title} ({getTrackName(course.track)})
                  </option>
                ))}
              </select>
            </div>
          )}

          {codeScope === 'lesson' && (
            <div className="md:col-span-6">
              <label htmlFor="code-lesson" className="block text-xs font-bold text-slate-200 mb-1.5">
                اختاري المحاضرة المحددة
              </label>
              <select
                id="code-lesson"
                value={selectedLessonId}
                onChange={(e) => handleSelectLesson(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-3 text-sm font-medium text-white"
              >
                {availableLessons.length === 0 ? (
                  <option value="">لا توجد محاضرات في هذه الدورة بعد</option>
                ) : (
                  availableLessons.map((lesson) => (
                    <option key={lesson.id} value={lesson.id}>
                      {lesson.title}
                    </option>
                  ))
                )}
              </select>
            </div>
          )}

          <div className={codeScope === 'lesson' ? 'md:col-span-4' : 'md:col-span-2'}>
            <label htmlFor="code-price" className="block text-xs font-bold text-slate-200 mb-1.5">
              سعر البطاقة (د.ع)
            </label>
            <input
              id="code-price"
              type="number"
              min={0}
              step={1000}
              dir="ltr"
              value={codePriceIqd}
              onChange={(e) => setCodePriceIqd(Math.max(0, Number(e.target.value)))}
              className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-3 text-left font-mono text-sm font-bold text-white tabular-nums"
            />
          </div>

          <div className={codeScope === 'lesson' ? 'md:col-span-4' : 'md:col-span-3'}>
            <span className="block text-xs font-bold text-slate-200 mb-1.5">عدد الأكواد</span>
            <div className="flex items-center gap-1">
              {[1, 5, 10, 25].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setQuantity(preset)}
                  className={`flex-1 min-h-[44px] rounded-xl border font-mono text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                    quantity === preset
                      ? 'bg-[#1f5c59] text-white border-[#d4a373]'
                      : 'bg-white/[0.04] text-slate-200 border-[#d4a373]/20 hover:border-[#d4a373]/50'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className={codeScope === 'lesson' ? 'md:col-span-4' : 'md:col-span-2'}>
            <button
              type="submit"
              disabled={codeScope === 'lesson' && availableLessons.length === 0}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] px-3 text-xs sm:text-sm font-bold text-white hover:brightness-110 disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
            >
              <PlusCircle className="h-4 w-4 text-[#d4a373]" />
              <span>
                توليد {quantity} {quantity === 1 ? 'كود' : 'أكواد'}
              </span>
            </button>
          </div>
        </div>
      </form>
    );
  }
);
CodeGeneratorFormCard.displayName = 'CodeGeneratorFormCard';

/* -------------------------------------------------------------------------- */
/* Memoized Activation Code Table Row                                         */
/* -------------------------------------------------------------------------- */
interface ActivationCodeRowProps {
  entry: ActivationCode;
  courseTitle?: string;
  trackLabel: string;
  effectivePrice: number;
  isCopied: boolean;
  onCopy: (code: string, id: string) => void;
  onRequestDelete: (item: { id: string; code: string }) => void;
}

const ActivationCodeRow: React.FC<ActivationCodeRowProps> = memo(
  ({ entry, courseTitle, trackLabel, effectivePrice, isCopied, onCopy, onRequestDelete }) => (
    <tr className="hover:bg-white/[0.06]">
      <td
        className="py-3 px-4 font-mono text-xs font-bold text-white tabular-nums whitespace-nowrap"
        dir="ltr"
      >
        {entry.code}
      </td>
      <td className="py-3 px-4">
        <p className="text-xs font-bold text-white">
          {entry.scope === 'all_subjects'
            ? 'جميع المواد الأربع (اشتراك شامل)'
            : entry.scope === 'subject'
              ? entry.subjectLabel || trackLabel
              : courseTitle ?? entry.subjectLabel ?? 'اشتراك مادة'}
        </p>
        {entry.targetType === 'lesson' && entry.lessonTitle ? (
          <p className="text-[11px] font-bold text-[#d4a373] mt-0.5">
            محاضرة فردية: {entry.lessonTitle}
          </p>
        ) : (
          <p className="text-[11px] text-slate-400">
            {entry.scope === 'all_subjects'
              ? 'كود شامل لكل المواد'
              : entry.scope === 'subject'
                ? 'كود مادة كاملة'
                : `دورة · ${trackLabel}`}{' '}
            · أُنشئ {entry.createdAt}
          </p>
        )}
      </td>
      <td className="py-3 px-4 font-mono text-xs font-extrabold text-white tabular-nums whitespace-nowrap">
        {effectivePrice === 0 ? 'مجاني' : formatIqd(effectivePrice)}
      </td>
      <td className="py-3 px-4 whitespace-nowrap">
        {entry.isUsed ? (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-400">
            <CheckCircle2 className="h-3.5 w-3.5 text-slate-400" />
            <span>مستخدم</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
            <Clock className="h-3.5 w-3.5 text-emerald-400" />
            <span>متاح</span>
          </span>
        )}
      </td>
      <td className="py-3 px-4 text-xs text-slate-300 whitespace-nowrap">
        {entry.isUsed ? (
          <div>
            <span className="block font-semibold text-slate-100">{entry.usedByStudentName}</span>
            <span className="font-mono text-[11px] text-slate-400 tabular-nums" dir="ltr">
              {entry.usedByPhone}
              {entry.usedAt ? ` · ${entry.usedAt}` : ''}
            </span>
          </div>
        ) : (
          <span className="text-slate-400">—</span>
        )}
      </td>
      <td className="py-3 px-4 text-left whitespace-nowrap">
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onCopy(entry.code, entry.id)}
            className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-[#d4a373]/20 bg-[#132a2e] px-2.5 text-xs font-bold text-slate-200 hover:border-[#d4a373]/60 hover:text-white cursor-pointer"
          >
            {isCopied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span>تم</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>نسخ</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onRequestDelete({ id: entry.id, code: entry.code })}
            aria-label={`حذف الكود ${entry.code}`}
            className="min-h-[34px] inline-flex items-center justify-center rounded-lg border border-rose-400/35 bg-rose-500/15 px-2.5 text-xs font-bold text-rose-300 hover:bg-rose-500/25 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </td>
    </tr>
  )
);
ActivationCodeRow.displayName = 'ActivationCodeRow';

/* -------------------------------------------------------------------------- */
/* Main AdminCodes Container                                                  */
/* -------------------------------------------------------------------------- */
export const AdminCodes: React.FC = memo(() => {
  const { db, getTrackName, generateCodes, deleteActivationCode } = usePlatform();

  const [statusFilter, setStatusFilter] = useState<'all' | 'unused' | 'used'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [generatedBanner, setGeneratedBanner] = useState<string | null>(null);
  const [codeToDelete, setCodeToDelete] = useState<{ id: string; code: string } | null>(null);

  const showBanner = useCallback((msg: string) => {
    setGeneratedBanner(msg);
    window.setTimeout(() => setGeneratedBanner(null), 5000);
  }, []);

  const handleCopy = useCallback(async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignored in restricted clipboard environments
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
  }, []);

  // Pre-index courses O(1) lookup (eliminates repeated db.courses.find in every row)
  const coursesById = useMemo(() => {
    const map = new Map<string, Course>();
    for (const c of db.courses) map.set(c.id, c);
    return map;
  }, [db.courses]);

  // Financial Sales & Value Summary
  const financialStats = useMemo(() => {
    let usedRevenue = 0;
    let unusedValue = 0;
    let usedCount = 0;
    let unusedCount = 0;

    for (const item of db.activationCodes) {
      const course = item.courseId ? coursesById.get(item.courseId) : undefined;
      const effectivePrice =
        item.priceIqd !== undefined ? item.priceIqd : course?.priceIqd ?? 0;
      if (item.isUsed) {
        usedCount += 1;
        usedRevenue += effectivePrice;
      } else {
        unusedCount += 1;
        unusedValue += effectivePrice;
      }
    }

    return {
      usedRevenue,
      unusedValue,
      totalValue: usedRevenue + unusedValue,
      usedCount,
      unusedCount,
    };
  }, [db.activationCodes, coursesById]);

  const filteredCodes = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return db.activationCodes.filter((item) => {
      if (statusFilter === 'unused' && item.isUsed) return false;
      if (statusFilter === 'used' && !item.isUsed) return false;
      if (!q) return true;
      const courseTitle = (item.courseId ? coursesById.get(item.courseId)?.title : '')?.toLowerCase() ?? '';
      return (
        item.code.toLowerCase().includes(q) ||
        courseTitle.includes(q) ||
        (item.lessonTitle ?? '').toLowerCase().includes(q) ||
        (item.usedByPhone ?? '').includes(q) ||
        (item.usedByStudentName ?? '').toLowerCase().includes(q)
      );
    });
  }, [db.activationCodes, coursesById, statusFilter, deferredSearch]);

  const handleCopyAllUnused = useCallback(() => {
    const unusedList = filteredCodes
      .filter((c) => !c.isUsed)
      .map((c) => c.code)
      .join('\n');
    if (unusedList) {
      void handleCopy(unusedList, 'bulk-unused');
    }
  }, [filteredCodes, handleCopy]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-white">
          إدارة وتوليد أكواد التفعيل والمبيعات
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          ولّدي أكواداً لدورة كاملة أو لمحاضرة فردية محددة مع ربط سعر الكود واحتساب إجمالي قيمة الأكواد المباعة والمستخدمة.
        </p>
      </div>

      {/* Revenue & Codes Value Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[#132a2e] text-white p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#d4a373] font-bold">
            <span>إجمالي قيمة الأكواد المباعة والمستخدمة</span>
            <Wallet className="h-4 w-4 text-[#d4a373]" />
          </div>
          <p className="font-mono text-2xl font-extrabold text-white tabular-nums">
            {formatIqd(financialStats.usedRevenue)}
          </p>
          <p className="text-xs text-slate-300 tabular-nums">
            {financialStats.usedCount} كود مستخدم ومفعّل لدى الطلبة
          </p>
        </div>

        <div className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 p-5 space-y-1.5">
          <span className="block text-xs font-bold text-slate-400">
            قيمة الأكواد المتاحة للتوزيع
          </span>
          <p className="font-mono text-2xl font-extrabold text-emerald-300 tabular-nums">
            {formatIqd(financialStats.unusedValue)}
          </p>
          <p className="text-xs text-slate-400 tabular-nums">
            {financialStats.unusedCount} كود جاهز للتفعيل
          </p>
        </div>

        <div className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 p-5 space-y-1.5">
          <span className="block text-xs font-bold text-slate-400">
            القيمة الإجمالية لجميع الأكواد
          </span>
          <p className="font-mono text-2xl font-extrabold text-white tabular-nums">
            {formatIqd(financialStats.totalValue)}
          </p>
          <p className="text-xs text-slate-400 tabular-nums">
            إجمالي {db.activationCodes.length} كود مسجّل في المنصة
          </p>
        </div>
      </div>

      <CodeGeneratorFormCard
        tracks={db.tracks}
        courses={db.courses}
        getTrackName={getTrackName}
        onGenerate={generateCodes}
        onBanner={showBanner}
      />

      {generatedBanner && (
        <div
          role="status"
          className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-4 py-2.5 text-xs font-semibold text-emerald-200"
        >
          {generatedBanner}
        </div>
      )}

      {/* Filters & Search */}
      <div className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 overflow-hidden">
        <div className="p-4 border-b border-[#d4a373]/20 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `الكل (${db.activationCodes.length})` },
                { id: 'unused', label: `غير مستخدم (${financialStats.unusedCount})` },
                { id: 'used', label: `مستخدم (${financialStats.usedCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`min-h-[40px] rounded-xl px-3.5 text-xs font-bold transition-colors tabular-nums whitespace-nowrap cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-[#1f5c59] text-white border border-[#d4a373]/40'
                    : 'bg-white/[0.06] text-slate-200 hover:bg-white/15'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث بالكود أو الدورة أو المحاضرة أو الطالب..."
                className="w-full sm:w-64 min-h-[40px] rounded-xl border border-[#d4a373]/25 bg-white/[0.04] pr-9 pl-3 text-xs text-white focus:border-[#d4a373] focus:bg-[#173439] focus:outline-none"
              />
              <Search className="h-4 w-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <button
              type="button"
              onClick={handleCopyAllUnused}
              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d4a373]/25 bg-[#132a2e] px-3.5 text-xs font-bold text-slate-200 hover:bg-white/[0.08] whitespace-nowrap cursor-pointer"
            >
              {copiedId === 'bulk-unused' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span>تم نسخ المتاحة</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>نسخ غير المستخدمة</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#d4a373]/20 bg-white/[0.04] text-xs font-bold text-slate-300">
                <th className="py-3 px-4">الكود</th>
                <th className="py-3 px-4">الدورة / المحاضرة</th>
                <th className="py-3 px-4">سعر الكود</th>
                <th className="py-3 px-4">الحالة</th>
                <th className="py-3 px-4">المستخدم</th>
                <th className="py-3 px-4 text-left">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d4a373]/15">
              {filteredCodes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-slate-400">
                    لا توجد أكواد مطابقة للبحث الحالي.
                  </td>
                </tr>
              ) : (
                filteredCodes.map((entry) => {
                  const course = entry.courseId ? coursesById.get(entry.courseId) : undefined;
                  const effectivePrice =
                    entry.priceIqd !== undefined ? entry.priceIqd : course?.priceIqd ?? 0;

                  return (
                    <ActivationCodeRow
                      key={entry.id}
                      entry={entry}
                      courseTitle={course?.title}
                      trackLabel={getTrackName(entry.subjectId || entry.track)}
                      effectivePrice={effectivePrice}
                      isCopied={copiedId === entry.id}
                      onCopy={handleCopy}
                      onRequestDelete={setCodeToDelete}
                    />
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mandatory Security PIN Confirmation Modal */}
      <SecurityPinModal
        isOpen={Boolean(codeToDelete)}
        title="حذف كود تفعيل"
        itemLabel={codeToDelete?.code ?? ''}
        warningDetail="سيتم إزالة هذا الكود من سجل الأكواد والمبيعات نهائياً ولن يتمكن أي طالب من استخدامه."
        onConfirm={() => {
          if (!codeToDelete) return;
          deleteActivationCode(codeToDelete.id);
          showBanner(`تم حذف الكود ${codeToDelete.code} نهائياً.`);
          setCodeToDelete(null);
        }}
        onCancel={() => setCodeToDelete(null)}
      />
    </div>
  );
});
AdminCodes.displayName = 'AdminCodes';
