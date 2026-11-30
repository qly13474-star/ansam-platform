import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Download,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import logoImg from '../../assets/images/ansam_platform_logo_1796072991537.jpg';

interface PWAInstallButtonProps {
  /** Compact header pill vs prominent glowing CTA button */
  variant?: 'header' | 'banner' | 'drawer';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  useEffect(() => {
    if (!showGuideModal || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuideModal(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showGuideModal]);

  // Automatically hidden when already running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      {variant === 'drawer' ? (
        <button
          type="button"
          onClick={handleClick}
          className={`w-full flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs font-extrabold text-[#0d1f22] bg-gradient-to-l from-[#d4a373] via-[#c7935f] to-[#b57f4b] border border-[#f3d8b8]/45 shadow-[0_8px_24px_-6px_rgba(212,163,115,0.45)] hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer ${className}`}
        >
          <span className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0d1f22]/15 border border-[#0d1f22]/15">
              <Download className="h-4 w-4 text-[#0d1f22]" />
            </span>
            <span className="text-right">
              <span className="block text-xs font-black">تثبيت التطبيق</span>
              <span className="block text-[10px] font-semibold text-[#0d1f22]/80">
                وصول فوري من الشاشة الرئيسية
              </span>
            </span>
          </span>
          <Sparkles className="h-4 w-4 text-[#0d1f22] shrink-0" />
        </button>
      ) : variant === 'banner' ? (
        <button
          type="button"
          onClick={handleClick}
          className={`inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-black text-[#0d1f22] bg-gradient-to-l from-[#d4a373] via-[#c7935f] to-[#b57f4b] border border-[#f3d8b8]/45 shadow-[0_8px_24px_-6px_rgba(212,163,115,0.45)] hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap ${className}`}
        >
          <Download className="h-4 w-4 shrink-0" />
          <span>تثبيت التطبيق</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          aria-label="تثبيت التطبيق على جهازك"
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black text-[#0d1f22] bg-gradient-to-l from-[#d4a373] via-[#c7935f] to-[#b57f4b] border border-[#f3d8b8]/45 shadow-[0_6px_18px_-4px_rgba(212,163,115,0.45)] hover:brightness-105 active:scale-95 transition-all cursor-pointer shrink-0 whitespace-nowrap ${className}`}
        >
          <Download className="h-3.5 w-3.5 shrink-0" />
          <span>تثبيت التطبيق</span>
        </button>
      )}

      {/* Petrol-Green & Warm Gold Install Guide Modal rendered via Portal into document.body */}
      {showGuideModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            onClick={() => setShowGuideModal(false)}
            role="dialog"
            aria-modal="true"
            aria-label="تثبيت تطبيق منصة الأستاذة أنسام الشريفي"
          >
            <div
              className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#132a2e] border border-[#d4a373]/40 shadow-[0_24px_80px_-16px_rgba(5,14,16,0.9)] relative"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Ambient emerald top glow */}
              <div
                className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-48 w-72 rounded-full bg-[#1f5c59]/40 blur-3xl"
                aria-hidden="true"
              />

              {/* Header */}
              <div className="relative px-5 pt-5 pb-4 border-b border-[#d4a373]/20 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={logoImg}
                    alt="أيقونة تطبيق الأستاذة أنسام الشريفي"
                    className="h-12 w-12 rounded-2xl border border-[#d4a373]/55 shadow-[0_0_20px_-4px_rgba(212,163,115,0.45)] object-cover shrink-0"
                  />
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-white">
                      تثبيت التطبيق على جهازك
                    </h3>
                    <p className="text-[11px] font-semibold text-[#d4a373] mt-0.5">
                      {isIOS
                        ? 'خطوات التثبيت السريع لأجهزة الآيفون والآيباد (Safari)'
                        : 'منصة الأستاذة أنسام الشريفي — وصول مباشر بضغطة واحدة'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  aria-label="إغلاق نافذة التثبيت"
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 border border-[#d4a373]/25 text-slate-300 hover:text-white hover:border-[#d4a373]/60 transition-colors cursor-pointer shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Steps */}
              <div className="relative p-5 space-y-3 text-xs sm:text-sm text-slate-200 leading-relaxed">
                {isIOS ? (
                  <>
                    <div className="flex items-start gap-3 rounded-2xl bg-[#0d1f22]/75 border border-[#d4a373]/20 p-3.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#d4a373] to-[#b57f4b] text-xs font-black text-[#0d1f22] shadow-md">
                        1
                      </span>
                      <div className="flex-1">
                        <p className="font-bold text-white flex items-center gap-1.5 flex-wrap">
                          <span>اضغطي على زر المشاركة (Share)</span>
                          <span className="inline-flex items-center justify-center rounded-lg bg-[#1f5c59]/40 border border-[#d4a373]/35 px-1.5 py-0.5 text-[#e8c396]">
                            <Share className="h-3.5 w-3.5" />
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-300 mt-0.5">
                          يوجد أسفل شاشة متصفح Safari في المنتصف.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 rounded-2xl bg-[#0d1f22]/75 border border-[#d4a373]/20 p-3.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#d4a373] to-[#b57f4b] text-xs font-black text-[#0d1f22] shadow-md">
                        2
                      </span>
                      <div className="flex-1">
                        <p className="font-bold text-white flex items-center gap-1.5 flex-wrap">
                          <span>اختاري «إضافة إلى الشاشة الرئيسية»</span>
                          <span className="inline-flex items-center justify-center rounded-lg bg-[#1f5c59]/40 border border-[#d4a373]/35 px-1.5 py-0.5 text-[#e8c396]">
                            <PlusSquare className="h-3.5 w-3.5" />
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-300 mt-0.5">
                          مرّري القائمة للأسفل واضغطي على Add to Home Screen.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 rounded-2xl bg-[#0d1f22]/75 border border-[#d4a373]/20 p-3.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#d4a373] to-[#b57f4b] text-xs font-black text-[#0d1f22] shadow-md">
                        3
                      </span>
                      <div className="flex-1">
                        <p className="font-bold text-white flex items-center gap-1.5">
                          <span>اضغطي «إضافة» ليظهر التطبيق على شاشتكِ</span>
                          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                        </p>
                        <p className="text-[11px] text-slate-300 mt-0.5">
                          سيظهر بأيقونة «الأستاذة أنسام الشريفي» ويعمل كتطبيق مستقل بالكامل.
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-start gap-3 rounded-2xl bg-[#0d1f22]/75 border border-[#d4a373]/20 p-3.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#d4a373] to-[#b57f4b] text-xs font-black text-[#0d1f22] shadow-md">
                        1
                      </span>
                      <div className="flex-1">
                        <p className="font-bold text-white flex items-center gap-1.5 flex-wrap">
                          <span>افتحي قائمة المتصفح (Chrome / Edge)</span>
                          <span className="inline-flex items-center justify-center rounded-lg bg-[#1f5c59]/40 border border-[#d4a373]/35 px-1.5 py-0.5 text-[#e8c396]">
                            <MoreVertical className="h-3.5 w-3.5" />
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-300 mt-0.5">
                          اضغطي على أيقونة النقاط الثلاث أعلى المتصفح أو أيقونة التثبيت في شريط العنوان.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 rounded-2xl bg-[#0d1f22]/75 border border-[#d4a373]/20 p-3.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#d4a373] to-[#b57f4b] text-xs font-black text-[#0d1f22] shadow-md">
                        2
                      </span>
                      <div className="flex-1">
                        <p className="font-bold text-white flex items-center gap-1.5 flex-wrap">
                          <span>اختاري «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»</span>
                          <Smartphone className="h-4 w-4 text-[#d4a373] shrink-0" />
                        </p>
                        <p className="text-[11px] text-slate-300 mt-0.5">
                          وعلى أجهزة الآيفون استخدمي زر المشاركة (Share) في متصفح Safari ثم «إضافة إلى الشاشة الرئيسية».
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 rounded-2xl bg-[#0d1f22]/75 border border-[#d4a373]/20 p-3.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#d4a373] to-[#b57f4b] text-xs font-black text-[#0d1f22] shadow-md">
                        3
                      </span>
                      <div className="flex-1">
                        <p className="font-bold text-white flex items-center gap-1.5">
                          <span>اضغطي «تثبيت» للاستمتاع بتجربة تطبيق كاملة</span>
                          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                        </p>
                        <p className="text-[11px] text-slate-300 mt-0.5">
                          ستظهر أيقونة «الأستاذة أنسام الشريفي» مباشرة على شاشة هاتفكِ الرئيسية.
                        </p>
                      </div>
                    </div>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  className="w-full mt-2 rounded-2xl bg-gradient-to-l from-[#d4a373] via-[#c7935f] to-[#b57f4b] py-3 text-sm font-black text-[#0d1f22] shadow-[0_8px_24px_-6px_rgba(212,163,115,0.45)] hover:brightness-105 transition-all cursor-pointer"
                >
                  فهمت، شكراً
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
