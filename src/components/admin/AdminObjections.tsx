import React, { memo, useCallback, useDeferredValue, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Scale,
  Search,
  Send,
  Trash2,
  XCircle,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { ObjectionStatus, StudentObjection } from '../../types';
import {
  OBJECTION_CATEGORY_LABELS,
  OBJECTION_STATUS_META,
} from '../student/StudentObjectionsView';
import { SecurityPinModal } from './SecurityPinModal';

interface AdminObjectionRowCardProps {
  objection: StudentObjection;
  onReview: (
    objectionId: string,
    updates: { status: ObjectionStatus; adminReply?: string },
    studentName: string
  ) => void;
  onDeleteRequest: (objection: StudentObjection) => void;
}

// Isolated per-card reply draft so typing in one objection never re-renders the entire list
const AdminObjectionRowCard: React.FC<AdminObjectionRowCardProps> = memo(
  ({ objection, onReview, onDeleteRequest }) => {
    const [replyDraft, setReplyDraft] = useState(objection.adminReply ?? '');
    const statusMeta = OBJECTION_STATUS_META[objection.status] ?? OBJECTION_STATUS_META.pending;

    const handleStatusChange = (nextStatus: ObjectionStatus) => {
      onReview(
        objection.id,
        {
          status: nextStatus,
          adminReply: replyDraft.trim() || objection.adminReply,
        },
        objection.studentName
      );
    };

    const handleSendReply = (e: React.FormEvent) => {
      e.preventDefault();
      if (!replyDraft.trim()) return;
      onReview(
        objection.id,
        {
          status: objection.status,
          adminReply: replyDraft.trim(),
        },
        objection.studentName
      );
    };

    return (
      <article className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/25 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#d4a373]/15 bg-white/[0.03] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-extrabold text-white text-sm">{objection.studentName}</span>
              <span className="font-mono text-xs text-[#d4a373] font-bold" dir="ltr">
                {objection.studentPhone}
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-300 font-semibold">
                {objection.trackLabel} ({objection.subStage})
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 text-[11px]">
              <span className="rounded-lg bg-[#1f5c59]/40 border border-[#d4a373]/30 px-2.5 py-0.5 font-extrabold text-[#d4a373]">
                {OBJECTION_CATEGORY_LABELS[objection.category] ?? objection.category}
              </span>
              <span className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-extrabold ${statusMeta.badgeClass}`}>
                {statusMeta.label}
              </span>
              <span className="font-mono text-slate-400" dir="ltr">
                {objection.createdAt}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleStatusChange('accepted')}
              className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold border transition-colors cursor-pointer ${
                objection.status === 'accepted'
                  ? 'bg-emerald-600 border-emerald-400 text-white'
                  : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/25'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>قبول</span>
            </button>

            <button
              type="button"
              onClick={() => handleStatusChange('rejected')}
              className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold border transition-colors cursor-pointer ${
                objection.status === 'rejected'
                  ? 'bg-rose-600 border-rose-400 text-white'
                  : 'bg-rose-500/15 border-rose-400/35 text-rose-200 hover:bg-rose-500/25'
              }`}
            >
              <XCircle className="h-3.5 w-3.5" />
              <span>رفض</span>
            </button>

            <button
              type="button"
              onClick={() => handleStatusChange('pending')}
              className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold border transition-colors cursor-pointer ${
                objection.status === 'pending'
                  ? 'bg-amber-600 border-amber-400 text-white'
                  : 'bg-amber-500/15 border-amber-400/35 text-amber-200 hover:bg-amber-500/25'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>قيد المراجعة</span>
            </button>

            <button
              type="button"
              onClick={() => onDeleteRequest(objection)}
              aria-label="حذف الاعتراض"
              className="min-h-[36px] w-9 inline-flex items-center justify-center rounded-xl border border-rose-400/35 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 transition-colors cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <h3 className="text-sm sm:text-base font-extrabold text-white">{objection.title}</h3>
            <p className="text-sm text-slate-200 font-reading leading-relaxed whitespace-pre-line">
              {objection.details}
            </p>
          </div>

          {objection.adminReply && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/35 p-4 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-emerald-200">الرد الرسمي الظاهر للطالبة</span>
                {objection.repliedAt && (
                  <span className="font-mono text-[11px] text-emerald-300" dir="ltr">
                    {objection.repliedAt}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-emerald-100 font-reading leading-relaxed whitespace-pre-line">
                {objection.adminReply}
              </p>
            </div>
          )}

          <form onSubmit={handleSendReply} className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <input
              type="text"
              value={replyDraft}
              onChange={(e) => setReplyDraft(e.target.value)}
              placeholder="اكتبي الرد الرسمي ليظهر فوراً في حساب الطالبة..."
              className="flex-1 min-h-[44px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-3.5 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!replyDraft.trim()}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] px-4 text-xs font-extrabold text-white hover:brightness-110 disabled:opacity-45 whitespace-nowrap cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>حفظ وإرسال الرد</span>
            </button>
          </form>
        </div>
      </article>
    );
  }
);

AdminObjectionRowCard.displayName = 'AdminObjectionRowCard';

export const AdminObjections: React.FC = memo(() => {
  const { db, reviewObjection, deleteObjection } = usePlatform();
  const [statusFilter, setStatusFilter] = useState<'all' | ObjectionStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [pendingDelete, setPendingDelete] = useState<StudentObjection | null>(null);

  const counts = useMemo(() => {
    let pending = 0;
    let accepted = 0;
    let rejected = 0;
    for (const o of db.objections) {
      if (o.status === 'accepted') accepted += 1;
      else if (o.status === 'rejected') rejected += 1;
      else pending += 1;
    }
    return { pending, accepted, rejected };
  }, [db.objections]);

  const filteredObjections = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return [...db.objections]
      .sort(
        (a, b) =>
          (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0) ||
          (b.createdAt || '').localeCompare(a.createdAt || '')
      )
      .filter((o) => {
        if (statusFilter !== 'all' && o.status !== statusFilter) return false;
        if (!q) return true;
        return (
          o.studentName.toLowerCase().includes(q) ||
          o.studentPhone.includes(q) ||
          o.title.toLowerCase().includes(q) ||
          o.details.toLowerCase().includes(q) ||
          (OBJECTION_CATEGORY_LABELS[o.category] ?? '').toLowerCase().includes(q)
        );
      });
  }, [db.objections, statusFilter, deferredSearch]);

  const handleReview = useCallback(
    (
      objectionId: string,
      updates: { status: ObjectionStatus; adminReply?: string },
      studentName: string
    ) => {
      reviewObjection(objectionId, updates);
      const statusText = OBJECTION_STATUS_META[updates.status].label;
      setFeedbackMsg(
        `تم تحديث اعتراض «${studentName}» إلى «${statusText}» وإرسال التحديث فوراً لحساب الطالبة.`
      );
      window.setTimeout(() => setFeedbackMsg(''), 4000);
    },
    [reviewObjection]
  );

  const handleDeleteRequest = useCallback((objection: StudentObjection) => {
    setPendingDelete(objection);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold text-[#d4a373]">مراجعة قرارات الدرجات والاشتراكات</p>
          <h1 className="mt-1 text-xl sm:text-2xl font-extrabold text-white">
            الاعتراضات الواردة ({db.objections.length})
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-400">
            راجعي اعتراضات الطالبات مع الاسم ورقم الهاتف وتاريخ الإرسال، وغيّري الحالة مع كتابة رد رسمي يظهر فوراً لدى الطالبة.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="rounded-xl bg-amber-500/15 border border-amber-400/35 px-3 py-1.5 text-amber-200 tabular-nums">
            قيد المراجعة: {counts.pending}
          </span>
          <span className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-3 py-1.5 text-emerald-200 tabular-nums">
            تم القبول: {counts.accepted}
          </span>
          <span className="rounded-xl bg-rose-500/15 border border-rose-400/35 px-3 py-1.5 text-rose-200 tabular-nums">
            تم الرفض: {counts.rejected}
          </span>
        </div>
      </div>

      {feedbackMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {(
            [
              { id: 'all', label: `الكل (${db.objections.length})` },
              { id: 'pending', label: `قيد المراجعة (${counts.pending})` },
              { id: 'accepted', label: `تم القبول (${counts.accepted})` },
              { id: 'rejected', label: `تم الرفض (${counts.rejected})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`min-h-[38px] rounded-xl px-3.5 text-xs font-extrabold transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] text-white'
                  : 'bg-white/[0.06] text-slate-300 hover:bg-white/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث باسم الطالبة أو الهاتف أو العنوان..."
            className="w-full min-h-[40px] rounded-xl border border-[#d4a373]/20 bg-[#0d1f22] pr-9 pl-3 text-xs text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
          />
        </div>
      </div>

      {/* Objections List */}
      {filteredObjections.length === 0 ? (
        <div className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 p-10 text-center space-y-2">
          <Scale className="h-9 w-9 text-[#d4a373]/60 mx-auto" />
          <p className="text-sm font-extrabold text-slate-200">
            لا توجد اعتراضات مطابقة للتصفية الحالية
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredObjections.map((obj) => (
            <AdminObjectionRowCard
              key={obj.id}
              objection={obj}
              onReview={handleReview}
              onDeleteRequest={handleDeleteRequest}
            />
          ))}
        </div>
      )}

      <SecurityPinModal
        isOpen={Boolean(pendingDelete)}
        title="تأكيد حذف الاعتراض"
        itemLabel={pendingDelete ? `${pendingDelete.title} — ${pendingDelete.studentName}` : ''}
        warningDetail="سيتم حذف هذا الاعتراض وسجل الرد الرسمي نهائياً من Cloud Firestore."
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            deleteObjection(pendingDelete.id);
            setPendingDelete(null);
            setFeedbackMsg('تم حذف الاعتراض بنجاح.');
            window.setTimeout(() => setFeedbackMsg(''), 3500);
          }
        }}
      />
    </div>
  );
});

AdminObjections.displayName = 'AdminObjections';
