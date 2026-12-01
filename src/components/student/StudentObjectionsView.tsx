import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Scale,
  Send,
  Shield,
  XCircle,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { ObjectionCategory, ObjectionStatus, StudentObjection } from '../../types';
import { PlatformSubPageBar } from '../common/PlatformThemeUI';

export const OBJECTION_CATEGORY_LABELS: Record<ObjectionCategory, string> = {
  quiz_grade: 'درجة كويز',
  subscription_code: 'اشتراك وكود',
  admin_decision: 'قرار إداري',
  other: 'أخرى',
};

export const OBJECTION_STATUS_META: Record<
  ObjectionStatus,
  { label: string; badgeClass: string; textClass: string }
> = {
  pending: {
    label: 'قيد المراجعة',
    badgeClass: 'bg-amber-500/15 border-amber-400/35 text-amber-200',
    textClass: 'text-[#d4a373]',
  },
  accepted: {
    label: 'تم القبول',
    badgeClass: 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200',
    textClass: 'text-emerald-300',
  },
  rejected: {
    label: 'تم الرفض',
    badgeClass: 'bg-rose-500/15 border-rose-400/35 text-rose-200',
    textClass: 'text-rose-300',
  },
};

interface ObjectionFormCardProps {
  onSubmitObjection: (input: {
    category: ObjectionCategory;
    title: string;
    details: string;
  }) => StudentObjection | null;
}

const ObjectionFormCard: React.FC<ObjectionFormCardProps> = memo(({ onSubmitObjection }) => {
  const [category, setCategory] = useState<ObjectionCategory>('quiz_grade');
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (title.trim().length < 3) {
      setErrorMsg('يرجى كتابة عنوان واضح للاعتراض (3 أحرف على الأقل).');
      return;
    }

    if (details.trim().length < 10) {
      setErrorMsg('يرجى كتابة تفاصيل الاعتراض بوضوح (10 أحرف على الأقل) لتتمكن الأستاذة من مراجعته.');
      return;
    }

    const created = onSubmitObjection({
      category,
      title,
      details,
    });

    if (created) {
      setTitle('');
      setDetails('');
      setSuccessMsg(
        'تم إرسال اعتراضكِ بنجاح بسرية تامة إلى الأستاذة أنسام الشريفي. سيظهر القرار والرد الرسمي هنا فور المراجعة.'
      );
      window.setTimeout(() => setSuccessMsg(''), 5000);
    }
  };

  return (
    <section className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/25 p-5 sm:p-7">
      <h2 className="text-base font-extrabold text-white mb-4">تقديم اعتراض جديد</h2>

      {errorMsg && (
        <div className="mb-4 flex items-center gap-2 rounded-xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-xs font-bold text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="mb-4 flex items-center gap-2 rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-4 py-3 text-xs font-bold text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-extrabold text-slate-200 mb-2">
            نوع الاعتراض
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {(Object.keys(OBJECTION_CATEGORY_LABELS) as ObjectionCategory[]).map((key) => {
              const selected = category === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCategory(key)}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-center text-xs font-extrabold transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#d4a373] bg-[#1f5c59]/40 text-[#d4a373]'
                      : 'border-[#d4a373]/20 bg-[#0d1f22] text-slate-200 hover:border-[#d4a373]/50'
                  }`}
                >
                  {OBJECTION_CATEGORY_LABELS[key]}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="objection-title"
            className="block text-xs font-extrabold text-slate-200 mb-2"
          >
            عنوان الاعتراض
          </label>
          <input
            id="objection-title"
            type="text"
            maxLength={180}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثال: اعتراض على درجة السؤال الثالث في كوز مادة التغذية"
            className="w-full min-h-[46px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-4 text-sm text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="objection-details"
            className="block text-xs font-extrabold text-slate-200 mb-2"
          >
            تفاصيل الاعتراض
          </label>
          <textarea
            id="objection-details"
            rows={4}
            maxLength={2400}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="اكتبي تفاصيل الاعتراض بوضوح (اسم الكويز أو رقم الكود أو القرار المعترض عليه وسبب الاعتراض)..."
            className="w-full rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none font-reading"
          />
        </div>

        <div className="pt-1">
          <button
            type="submit"
            className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] px-6 text-sm font-extrabold text-white hover:brightness-110 transition-all cursor-pointer"
          >
            <Send className="h-4 w-4" />
            <span>إرسال الاعتراض للأستاذة</span>
          </button>
        </div>
      </form>
    </section>
  );
});

ObjectionFormCard.displayName = 'ObjectionFormCard';

const StudentObjectionCard: React.FC<{ objection: StudentObjection }> = memo(({ objection }) => {
  const statusMeta = OBJECTION_STATUS_META[objection.status] ?? OBJECTION_STATUS_META.pending;

  return (
    <article className="p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-lg bg-[#1f5c59]/35 border border-[#d4a373]/30 px-2.5 py-0.5 font-extrabold text-[#d4a373]">
            {OBJECTION_CATEGORY_LABELS[objection.category] ?? objection.category}
          </span>
          <span className="font-mono text-[11px] text-slate-400" dir="ltr">
            {objection.createdAt}
          </span>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-extrabold ${statusMeta.badgeClass}`}
        >
          {objection.status === 'accepted' ? (
            <CheckCircle2 className="h-3.5 w-3.5" />
          ) : objection.status === 'rejected' ? (
            <XCircle className="h-3.5 w-3.5" />
          ) : (
            <Clock className="h-3.5 w-3.5" />
          )}
          <span>{statusMeta.label}</span>
        </span>
      </div>

      <h3 className="text-sm sm:text-base font-extrabold text-white">{objection.title}</h3>
      <p className="text-sm text-slate-200 font-reading leading-relaxed whitespace-pre-line">
        {objection.details}
      </p>

      {objection.adminReply ? (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/35 p-4 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-extrabold text-emerald-200">
              رد الأستاذة أنسام الشريفي الرسمي
            </span>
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
      ) : (
        <p className="text-xs text-slate-400">
          {objection.status === 'pending'
            ? 'اعتراضكِ قيد المراجعة حالياً من قبل الأستاذة أنسام الشريفي، وسيظهر الرد والقرار هنا فور تحديثه.'
            : 'تم تحديث حالة الاعتراض من قبل الإدارة.'}
        </p>
      )}
    </article>
  );
});

StudentObjectionCard.displayName = 'StudentObjectionCard';

export const StudentObjectionsView: React.FC<{ onBack?: () => void }> = memo(({ onBack }) => {
  const { db, currentUser, submitObjection, markObjectionRepliesRead } = usePlatform();

  const myObjections = useMemo(() => {
    if (!currentUser) return [];
    return db.objections
      .filter((o) => o.studentId === currentUser.id)
      .sort(
        (a, b) =>
          (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0) ||
          (b.createdAt || '').localeCompare(a.createdAt || '')
      );
  }, [db.objections, currentUser]);

  useEffect(() => {
    const unreadIds = myObjections
      .filter((o) => o.isReplyReadByStudent === false)
      .map((o) => o.id);
    if (unreadIds.length > 0) {
      markObjectionRepliesRead(unreadIds);
    }
  }, [myObjections, markObjectionRepliesRead]);

  const handleSubmit = useCallback(
    (input: { category: ObjectionCategory; title: string; details: string }) =>
      submitObjection(input),
    [submitObjection]
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {onBack && <PlatformSubPageBar onBack={onBack} sectionLabel="غرفة الاعتراضات" />}

      {/* Header Banner */}
      <section className="rounded-3xl bg-[#132a2e] text-white p-6 sm:p-8 border border-[#d4a373]/25">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1f5c59]/30 border border-[#d4a373]/35 text-[#d4a373] shrink-0">
            <Scale className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-extrabold text-[#d4a373]">
              غرفة الاعتراضات الرسمية · خصوصية تامة
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white">
              تقديم اعتراض على درجة أو قرار ومتابعة النتيجة
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 font-reading leading-relaxed max-w-2xl">
              اعتراضاتكِ خاصة بحسابكِ فقط ولا يمكن لأي طالبة أخرى رؤيتها. ستقوم الأستاذة أنسام الشريفي بمراجعة اعتراضكِ وإصدار القرار والرد الرسمي هنا مباشرة.
            </p>
          </div>
        </div>
      </section>

      {/* Isolated Objection Form */}
      <ObjectionFormCard onSubmitObjection={handleSubmit} />

      {/* Personal Objections History */}
      <section className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#d4a373]/15 flex items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-extrabold text-white">
            سجل اعتراضاتي الشخصية ({myObjections.length})
          </h2>
          <span className="text-xs text-slate-400">مرئية لكِ وللأستاذة فقط</span>
        </div>

        {myObjections.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <Shield className="h-8 w-8 text-slate-400 mx-auto" />
            <p className="text-sm font-bold text-slate-200">لم تقومي بإرسال أي اعتراض حتى الآن</p>
            <p className="text-xs text-slate-400">
              إذا كان لديكِ اعتراض على درجة كويز أو كود اشتراك أو أي قرار إداري يمكنكِ إرساله من النموذج أعلاه.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#d4a373]/15">
            {myObjections.map((obj) => (
              <StudentObjectionCard key={obj.id} objection={obj} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
});

StudentObjectionsView.displayName = 'StudentObjectionsView';
