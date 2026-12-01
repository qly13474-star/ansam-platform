import React, { memo, useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  Lightbulb,
  Megaphone,
  MessageCircle,
  Phone,
  Save,
} from 'lucide-react';
import { BreakingAnnouncement, TrackId, TrackOption } from '../../types';
import { formatWhatsappCleanNumber } from '../../utils/whatsapp';

/* -------------------------------------------------------------------------- */
/* 1. Isolated Support WhatsApp Form Card (Zero AdminDashboardShell re-render)*/
/* -------------------------------------------------------------------------- */
interface SupportWhatsappFormCardProps {
  initialNumber: string;
  onSave: (phone: string) => Promise<{ success: boolean; error?: string }>;
}

export const SupportWhatsappFormCard: React.FC<SupportWhatsappFormCardProps> = memo(
  ({ initialNumber, onSave }) => {
    const [draft, setDraft] = useState(initialNumber);
    const [saving, setSaving] = useState(false);
    const [savedMsg, setSavedMsg] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    useEffect(() => {
      if (initialNumber) setDraft(initialNumber);
    }, [initialNumber]);

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (saving) return;
      setErrorMsg(null);
      setSavedMsg(null);
      setSaving(true);
      try {
        const res = await onSave(draft);
        if (!res.success) {
          setErrorMsg(res.error ?? 'يرجى إدخال رقم واتساب صحيح.');
        } else {
          setSavedMsg(
            res.error
              ? `تم حفظ الرقم (${draft.trim()}). ${res.error}`
              : `تم حفظ رقم الدعم الفني (${draft.trim()}) في قاعدة البيانات وتحديث أزرار الواتساب فوراً.`
          );
          window.setTimeout(() => setSavedMsg(null), 5000);
        }
      } finally {
        setSaving(false);
      }
    };

    return (
      <section
        aria-label="إعدادات الدعم الفني (واتساب)"
        className="rounded-2xl bg-[#132a2e] border border-emerald-500/25 overflow-hidden"
      >
        <div className="px-5 py-3.5 bg-[#132a2e] text-white flex flex-wrap items-center justify-between gap-3 border-b border-[#d4a373]/20">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-400">
              <MessageCircle className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-white">إعدادات الدعم الفني (واتساب)</h2>
              <p className="text-[11px] text-slate-400">
                يتحدّث تلقائياً في شاشة تسجيل الدخول ولوحة تحكم الطلاب عبر Cloud Firestore
              </p>
            </div>
          </div>
          <span
            dir="ltr"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/10 border border-emerald-400/30 px-3 py-1 font-mono text-xs font-bold text-emerald-300"
          >
            wa.me/{formatWhatsappCleanNumber(draft)}
          </span>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-3">
          {savedMsg && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-3.5 py-2.5 text-xs font-bold text-emerald-200"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{savedMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-rose-500/15 border border-rose-400/35 px-3.5 py-2.5 text-xs font-bold text-rose-200"
            >
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
            <div className="lg:col-span-9">
              <label
                htmlFor="admin-support-whatsapp-input"
                className="block text-xs font-bold text-slate-200 mb-1.5"
              >
                رقم هاتف الدعم الفني على واتساب (مثال: 07819881629 أو 9647819881629)
              </label>
              <div className="relative">
                <input
                  id="admin-support-whatsapp-input"
                  type="tel"
                  dir="ltr"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="07819881629"
                  className="w-full min-h-[46px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] pl-11 pr-4 text-left font-mono text-sm font-bold text-white tabular-nums placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                />
                <Phone className="h-4 w-4 text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div className="lg:col-span-3">
              <button
                type="submit"
                disabled={saving}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] px-5 text-xs sm:text-sm font-extrabold text-white hover:brightness-110 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>{saving ? 'جاري الحفظ...' : 'حفظ الرقم'}</span>
              </button>
            </div>
          </div>
        </form>
      </section>
    );
  }
);
SupportWhatsappFormCard.displayName = 'SupportWhatsappFormCard';

/* -------------------------------------------------------------------------- */
/* 2. Isolated Breaking Announcement Banner Form Card                         */
/* -------------------------------------------------------------------------- */
interface BreakingBannerFormCardProps {
  announcement: BreakingAnnouncement;
  tracks: TrackOption[];
  onSave: (input: { message: string; targetTrack: 'all' | TrackId; isActive?: boolean }) => void;
  onToggle: () => void;
}

export const BreakingBannerFormCard: React.FC<BreakingBannerFormCardProps> = memo(
  ({ announcement, tracks, onSave, onToggle }) => {
    const [bannerDraft, setBannerDraft] = useState(announcement.message);
    const [bannerTarget, setBannerTarget] = useState<'all' | TrackId>(announcement.targetTrack);
    const [savedMsg, setSavedMsg] = useState<string | null>(null);

    useEffect(() => {
      setBannerDraft(announcement.message);
      setBannerTarget(announcement.targetTrack);
    }, [announcement.message, announcement.targetTrack]);

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!bannerDraft.trim()) return;
      onSave({
        message: bannerDraft.trim(),
        targetTrack: bannerTarget,
        isActive: true,
      });
      setSavedMsg('تم نشر شريط الإعلان العاجل وسيظهر فوراً أعلى شاشة الطلاب المستهدفين.');
      window.setTimeout(() => setSavedMsg(null), 4000);
    };

    return (
      <section className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 overflow-hidden">
        <div className="px-5 py-3.5 bg-[#132a2e] text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-[#d4a373]" />
            <h2 className="text-sm font-extrabold">
              شريط الإعلانات العاجلة (يظهر أعلى الصفحة الرئيسية للطلاب)
            </h2>
          </div>

          <button
            type="button"
            onClick={onToggle}
            className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
              announcement.isActive
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 hover:bg-emerald-500/30'
                : 'bg-white/[0.06] text-slate-300 border border-[#d4a373]/20 hover:bg-[#1f5c59]/35'
            }`}
          >
            {announcement.isActive ? (
              <>
                <Eye className="h-3.5 w-3.5" />
                <span>ظاهر للطلاب حالياً — اضغطي للإخفاء</span>
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                <span>مخفي حالياً — اضغطي للإظهار</span>
              </>
            )}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3">
          {savedMsg && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-3.5 py-2.5 text-xs font-bold text-emerald-200"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{savedMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-7">
              <label className="block text-xs font-bold text-slate-200 mb-1">
                نص الإعلان العاجل
              </label>
              <input
                type="text"
                value={bannerDraft}
                onChange={(e) => setBannerDraft(e.target.value)}
                placeholder="مثال: تنبيه عاجل — محاضرة مراجعة مركّزة جديدة مضافة اليوم!"
                className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-3.5 text-sm font-semibold text-white focus:border-[#d4a373] focus:outline-none"
              />
            </div>

            <div className="lg:col-span-3">
              <label className="block text-xs font-bold text-slate-200 mb-1">
                الفئة المستهدفة
              </label>
              <select
                value={bannerTarget}
                onChange={(e) => setBannerTarget(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-3 text-xs sm:text-sm font-bold text-white"
              >
                <option value="all">جميع الطلاب والمراحل</option>
                {tracks.map((trk) => (
                  <option key={trk.id} value={trk.id}>
                    {trk.label} فقط
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2 flex items-end">
              <button
                type="submit"
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] px-4 text-xs font-extrabold text-white hover:brightness-105 whitespace-nowrap cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                <span>حفظ ونشر</span>
              </button>
            </div>
          </div>
        </form>
      </section>
    );
  }
);
BreakingBannerFormCard.displayName = 'BreakingBannerFormCard';

/* -------------------------------------------------------------------------- */
/* 3. Isolated Exam Countdown & Daily Tip Editor Form Card                    */
/* -------------------------------------------------------------------------- */
interface ExamCountdownTipFormCardProps {
  examCountdownTitle: string;
  examTargetDate: string;
  dailyTipText: string;
  onSave: (updates: {
    examTargetDate?: string;
    examCountdownTitle?: string;
    dailyTipText?: string;
  }) => Promise<boolean>;
}

const formatDateForInput = (raw: string) => {
  if (!raw) return '2026-06-15T08:00';
  return raw.length >= 16 ? raw.slice(0, 16) : `${raw}T08:00`;
};

export const ExamCountdownTipFormCard: React.FC<ExamCountdownTipFormCardProps> = memo(
  ({ examCountdownTitle, examTargetDate, dailyTipText, onSave }) => {
    const [examTitleDraft, setExamTitleDraft] = useState(
      examCountdownTitle || 'العد التنازلي للامتحانات الوزارية'
    );
    const [examDateDraft, setExamDateDraft] = useState(formatDateForInput(examTargetDate));
    const [dailyTipDraft, setDailyTipDraft] = useState(dailyTipText || '');
    const [saving, setSaving] = useState(false);
    const [savedMsg, setSavedMsg] = useState<string | null>(null);

    useEffect(() => {
      setExamTitleDraft(examCountdownTitle || 'العد التنازلي للامتحانات الوزارية');
      setExamDateDraft(formatDateForInput(examTargetDate));
      setDailyTipDraft(dailyTipText || '');
    }, [examCountdownTitle, examTargetDate, dailyTipText]);

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (saving) return;
      setSaving(true);
      setSavedMsg(null);
      try {
        const normalizedTarget = examDateDraft.trim()
          ? examDateDraft.trim().length === 16
            ? `${examDateDraft.trim()}:00`
            : examDateDraft.trim()
          : examTargetDate;
        await onSave({
          examCountdownTitle: examTitleDraft.trim() || 'العد التنازلي للامتحانات الوزارية',
          examTargetDate: normalizedTarget,
          dailyTipText: dailyTipDraft.trim(),
        });
        setSavedMsg(
          'تم حفظ موعد الامتحانات الوزارية ونصيحة اليوم في السحابة وتحديث شاشة الطالبات فوراً.'
        );
        window.setTimeout(() => setSavedMsg(null), 4500);
      } finally {
        setSaving(false);
      }
    };

    return (
      <section
        aria-label="إعدادات العداد التنازلي للامتحانات الوزارية ونصيحة اليوم"
        className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/25 overflow-hidden"
      >
        <div className="px-5 py-3.5 bg-[#132a2e] text-white flex flex-wrap items-center justify-between gap-3 border-b border-[#d4a373]/20">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#d4a373]/15 border border-[#d4a373]/35 text-[#d4a373]">
              <Calendar className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-white">
                العداد التنازلي للامتحانات الوزارية ونصيحة اليوم
              </h2>
              <p className="text-[11px] text-slate-400">
                يظهران بشكل مباشر في أعلى الصفحة الرئيسية للطالبات ويتم حفظهما في Cloud Firestore
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-4">
          {savedMsg && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-3.5 py-2.5 text-xs font-bold text-emerald-200"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{savedMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="admin-exam-countdown-title"
                className="block text-xs font-bold text-slate-200 mb-1.5"
              >
                عنوان العداد التنازلي
              </label>
              <input
                id="admin-exam-countdown-title"
                type="text"
                value={examTitleDraft}
                onChange={(e) => setExamTitleDraft(e.target.value)}
                placeholder="العد التنازلي للامتحانات الوزارية — الدور الأول"
                className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-3.5 text-sm font-semibold text-white focus:border-[#d4a373] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-exam-target-date"
                className="block text-xs font-bold text-slate-200 mb-1.5"
              >
                تاريخ ووقت بدء الامتحانات الوزارية
              </label>
              <input
                id="admin-exam-target-date"
                type="datetime-local"
                dir="ltr"
                value={examDateDraft}
                onChange={(e) => setExamDateDraft(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-3.5 font-mono text-sm font-bold text-white focus:border-[#d4a373] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-daily-tip"
              className="flex items-center gap-1.5 text-xs font-bold text-slate-200 mb-1.5"
            >
              <Lightbulb className="h-3.5 w-3.5 text-[#d4a373]" />
              <span>نصيحة الأستاذة اليوم (توجيه يومي أو رسالة تحفيزية للطالبات)</span>
            </label>
            <textarea
              id="admin-daily-tip"
              rows={2}
              value={dailyTipDraft}
              onChange={(e) => setDailyTipDraft(e.target.value)}
              placeholder="مثال: ركّزي اليوم على مراجعة الأسئلة الوزارية المكررة لفصل التغذية مع كتابة النقاط بيدك..."
              className="w-full rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] p-3.5 text-sm font-semibold text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] px-5 text-xs sm:text-sm font-extrabold text-white hover:brightness-110 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'جاري الحفظ...' : 'حفظ العداد ونصيحة اليوم'}</span>
            </button>
          </div>
        </form>
      </section>
    );
  }
);
ExamCountdownTipFormCard.displayName = 'ExamCountdownTipFormCard';
