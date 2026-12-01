import React, { useState } from 'react';
import { KeyRound, X, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { BackButton } from '../common/BackButton';

interface ActivationCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onActivated?: (courseTitle?: string) => void;
}

export const ActivationCodeModal: React.FC<ActivationCodeModalProps> = ({
  isOpen,
  onClose,
  onActivated,
}) => {
  const { currentUser, redeemCode } = usePlatform();
  const [codeInput, setCodeInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  if (!isOpen || !currentUser) return null;

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFeedback(null);
    setIsSubmitting(true);
    try {
      const res = await redeemCode(codeInput);
      if (res.success) {
        setFeedback({ type: 'success', text: res.message });
        setCodeInput('');
        if (onActivated) onActivated(res.courseTitle);
      } else {
        setFeedback({ type: 'error', text: res.message });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="activation-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#132a2e] border border-[#d4a373]/35 overflow-hidden">
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-[#1f5c59]/50" />
        </div>

        <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-[#d4a373]/20">
          <div className="flex items-center gap-2.5 min-w-0">
            <BackButton onClick={onClose} label="رجوع" variant="subtle" size="sm" />
            <div className="hidden sm:flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#1f5c59] to-[#b57f4b] text-white shrink-0">
              <KeyRound className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="activation-modal-title"
                className="text-sm sm:text-base font-black text-white truncate"
              >
                تفعيل كود اشتراك
              </h2>
              <p className="text-[11px] text-[#d4a373] truncate">
                أدخلي الكود المطبوع على بطاقة الاشتراك
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 border border-[#d4a373]/20 text-slate-300 hover:bg-[#1f5c59]/30 hover:text-white shrink-0 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleRedeem(e)} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="course-code-input"
              className="block text-sm font-bold text-slate-200 mb-1.5"
            >
              كود التفعيل (مثال: ANSAM-XXXX-XXXX)
            </label>
            <input
              id="course-code-input"
              type="text"
              dir="ltr"
              value={codeInput}
              onChange={(e) => {
                setCodeInput(e.target.value.toUpperCase());
                setFeedback(null);
              }}
              placeholder="ANSAM-XXXX-XXXX"
              className="w-full min-h-[48px] rounded-xl border border-[#d4a373]/30 bg-[#0d1f22] px-4 text-center font-mono text-base font-bold tracking-wider text-white uppercase placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none focus:ring-2 focus:ring-[#d4a373]/30"
            />
          </div>

          <div className="rounded-xl bg-[#0d1f22] border border-[#d4a373]/20 px-3.5 py-2.5 flex items-start gap-2 text-xs text-slate-300">
            <ShieldCheck className="h-4 w-4 text-[#d4a373] mt-0.5 shrink-0" />
            <span>
              يتم التحقق من الكود مباشرة عبر خادم المنصة (Cloud Firestore)، ويُفتح اشتراك المادة أو جميع المواد فوراً بعد التفعيل.
            </span>
          </div>

          {feedback && (
            <div
              role="status"
              className={`flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm ${
                feedback.type === 'success'
                  ? 'bg-emerald-500/15 border border-emerald-400/35 text-emerald-200'
                  : 'bg-rose-500/15 border border-rose-400/35 text-rose-200'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 text-rose-400 mt-0.5 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={isSubmitting || !codeInput.trim()}
              className="flex-1 min-h-[48px] rounded-2xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] px-5 py-3 text-sm font-black text-white hover:brightness-110 transition-all cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? 'جاري التحقق والتفعيل...' : 'تفعيل الكود فوراً'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] rounded-2xl border border-[#d4a373]/25 bg-white/5 px-4 py-3 text-sm font-bold text-slate-200 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
