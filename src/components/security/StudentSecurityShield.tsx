import React, { memo, useEffect, useState } from 'react';
import { Eye, ShieldAlert } from 'lucide-react';

interface StudentSecurityShieldProps {
  enabled: boolean;
  studentName: string;
  studentPhone: string;
}

interface CapacitorPrivacyWindow extends Window {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    Plugins?: {
      PrivacyScreen?: {
        enable: () => Promise<void>;
        disable: () => Promise<void>;
      };
    };
  };
}

interface WatermarkCoords {
  xVw: number;
  yVh: number;
  rotate: number;
}

function nextRandomCoords(prev?: WatermarkCoords): WatermarkCoords {
  // Safe viewport bounds (8vw..64vw, 10vh..78vh) so text never clips off small screens
  let xVw = 8 + Math.floor(Math.random() * 56);
  let yVh = 10 + Math.floor(Math.random() * 68);

  if (prev && Math.abs(prev.xVw - xVw) < 16 && Math.abs(prev.yVh - yVh) < 16) {
    xVw = prev.xVw > 36 ? 12 : 54;
    yVh = prev.yVh > 44 ? 14 : 68;
  }

  const rotate = Math.floor(Math.random() * 17) - 8; // -8deg to +8deg
  return { xVw, yVh, rotate };
}

/**
 * Isolated Global Moving Watermark (React.memo)
 * Moves smoothly across the entire viewport using GPU-composited transform (zero layout reflow)
 * so student name + phone remain visible over videos, PDFs, quizzes, and questions.
 */
const GlobalMovingWatermark: React.FC<{ studentName: string; studentPhone: string }> = memo(
  ({ studentName, studentPhone }) => {
    const [coords, setCoords] = useState<WatermarkCoords>(() => nextRandomCoords());

    useEffect(() => {
      const intervalId = window.setInterval(() => {
        setCoords((prev) => nextRandomCoords(prev));
      }, 6500);

      return () => window.clearInterval(intervalId);
    }, []);

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 z-[9000] overflow-hidden"
      >
        <div
          className="absolute top-0 left-0 will-change-transform transition-transform duration-[2200ms] ease-in-out"
          style={{
            transform: `translate3d(${coords.xVw}vw, ${coords.yVh}vh, 0) rotate(${coords.rotate}deg)`,
          }}
        >
          <div
            className="flex flex-col items-center text-center leading-tight px-2.5 py-1 rounded-lg bg-black/15"
            style={{
              opacity: 0.28,
              textShadow: '0 1px 3px rgba(0,0,0,0.9), 0 0 8px rgba(0,0,0,0.65)',
            }}
          >
            <span className="text-[11px] sm:text-xs font-black text-white whitespace-nowrap">
              {studentName}
            </span>
            <span
              className="font-mono text-[11px] sm:text-xs font-extrabold text-[#f3d8b8] tracking-wider tabular-nums"
              dir="ltr"
            >
              {studentPhone}
            </span>
          </div>
        </div>
      </div>
    );
  }
);
GlobalMovingWatermark.displayName = 'GlobalMovingWatermark';

/**
 * Global Student Security Shield
 * Active ONLY for student accounts (exempts Teacher / Admin completely):
 * 1. Instant Anti-Capture Blackout on window blur, visibilitychange (notification shade / app switch / screen recording), or PrintScreen
 * 2. Full-platform moving semi-transparent watermark (student name + phone)
 * 3. Blocks right-click contextmenu, text selection/copy, image/video drag, print, DevTools & screenshot shortcuts
 * 4. Enables Android FLAG_SECURE via Capacitor PrivacyScreen plugin when running as APK
 */
export const StudentSecurityShield: React.FC<StudentSecurityShieldProps> = memo(
  ({ enabled, studentName, studentPhone }) => {
    const [blackoutActive, setBlackoutActive] = useState(false);

    useEffect(() => {
      if (!enabled) {
        document.body.classList.remove('student-protected-mode');
        setBlackoutActive(false);
        return;
      }

      document.body.classList.add('student-protected-mode');

      // Enable Android FLAG_SECURE when inside Capacitor APK
      const capWin = window as CapacitorPrivacyWindow;
      const enableNativePrivacy = async () => {
        try {
          if (capWin.Capacitor?.isNativePlatform?.() && capWin.Capacitor?.Plugins?.PrivacyScreen) {
            await capWin.Capacitor.Plugins.PrivacyScreen.enable();
          }
        } catch {
          // Non-Capacitor web environment
        }
      };

      const disableNativePrivacy = async () => {
        try {
          if (capWin.Capacitor?.isNativePlatform?.() && capWin.Capacitor?.Plugins?.PrivacyScreen) {
            await capWin.Capacitor.Plugins.PrivacyScreen.disable();
          }
        } catch {
          // Ignore
        }
      };

      void enableNativePrivacy();

      let blurCheckTimer: number | null = null;

      const triggerBlackout = () => {
        setBlackoutActive(true);
      };

      const handleVisibilityChange = () => {
        if (document.hidden || document.visibilityState === 'hidden') {
          triggerBlackout();
        }
      };

      const handleWindowBlur = () => {
        if (blurCheckTimer !== null) {
          window.clearTimeout(blurCheckTimer);
        }
        // Defer 1 tick so document.activeElement updates when clicking Play inside a video iframe
        blurCheckTimer = window.setTimeout(() => {
          blurCheckTimer = null;
          const activeTag = document.activeElement?.tagName;
          const isFocusedInsideVideoIframe =
            activeTag === 'IFRAME' && document.visibilityState === 'visible';
          if (!isFocusedInsideVideoIframe) {
            triggerBlackout();
          }
        }, 0);
      };

      const handleContextMenu = (e: MouseEvent) => {
        e.preventDefault();
      };

      const handleDragStart = (e: DragEvent) => {
        e.preventDefault();
      };

      const handleCopyOrCut = (e: ClipboardEvent) => {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          e.preventDefault();
        }
      };

      const isBlockedShortcut = (e: KeyboardEvent): boolean => {
        const key = (e.key || '').toLowerCase();
        const ctrlOrMeta = e.ctrlKey || e.metaKey;

        if (e.key === 'PrintScreen' || e.key === 'F12') return true;
        if (ctrlOrMeta && (key === 'p' || key === 's' || key === 'u')) return true;
        if (
          ctrlOrMeta &&
          e.shiftKey &&
          (key === 'i' || key === 'j' || key === 'c' || key === 's' || key === '3' || key === '4')
        ) {
          return true;
        }
        return false;
      };

      const handleKeyDown = (e: KeyboardEvent) => {
        if (!isBlockedShortcut(e)) return;
        e.preventDefault();
        e.stopPropagation();
        if (e.key === 'PrintScreen' || ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 's')) {
          triggerBlackout();
        }
      };

      const handleKeyUp = (e: KeyboardEvent) => {
        if (e.key === 'PrintScreen') {
          e.preventDefault();
          triggerBlackout();
          try {
            void navigator.clipboard?.writeText?.('');
          } catch {
            // Clipboard permission not required
          }
        }
      };

      document.addEventListener('visibilitychange', handleVisibilityChange);
      window.addEventListener('blur', handleWindowBlur);
      document.addEventListener('contextmenu', handleContextMenu);
      document.addEventListener('dragstart', handleDragStart);
      document.addEventListener('copy', handleCopyOrCut);
      document.addEventListener('cut', handleCopyOrCut);
      window.addEventListener('keydown', handleKeyDown, true);
      window.addEventListener('keyup', handleKeyUp, true);

      return () => {
        if (blurCheckTimer !== null) {
          window.clearTimeout(blurCheckTimer);
        }
        document.body.classList.remove('student-protected-mode');
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        window.removeEventListener('blur', handleWindowBlur);
        document.removeEventListener('contextmenu', handleContextMenu);
        document.removeEventListener('dragstart', handleDragStart);
        document.removeEventListener('copy', handleCopyOrCut);
        document.removeEventListener('cut', handleCopyOrCut);
        window.removeEventListener('keydown', handleKeyDown, true);
        window.removeEventListener('keyup', handleKeyUp, true);
        void disableNativePrivacy();
      };
    }, [enabled]);

    if (!enabled) return null;

    return (
      <>
        <GlobalMovingWatermark studentName={studentName} studentPhone={studentPhone} />

        {blackoutActive && (
          <div
            role="alertdialog"
            aria-modal="true"
            aria-label="المحتوى محمي — يمنع التصوير أو تسجيل الشاشة"
            className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black px-6 text-center text-white select-none"
            onContextMenu={(e) => e.preventDefault()}
          >
            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#132a2e] border border-[#d4a373]/50 text-[#d4a373]">
              <ShieldAlert className="h-8 w-8" />
            </div>
            <h2 className="text-lg sm:text-2xl font-black text-white leading-snug">
              المحتوى محمي — يمنع التصوير أو تسجيل الشاشة
            </h2>
            <p className="mt-2.5 max-w-md text-xs sm:text-sm text-slate-300 leading-relaxed">
              تم تعتيم الشاشة تلقائياً لحماية حقوق منصة الأستاذة أنسام الشريفي ومنع التقاط الشاشة أو التسجيل. يرجى العودة للمنصة لمتابعة الدراسة.
            </p>
            <button
              type="button"
              onClick={() => setBlackoutActive(false)}
              className="mt-6 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] px-6 py-3 text-sm font-black text-white hover:brightness-110 transition-colors cursor-pointer"
            >
              <Eye className="h-4 w-4" />
              <span>العودة إلى المنصة</span>
            </button>
          </div>
        )}
      </>
    );
  }
);

StudentSecurityShield.displayName = 'StudentSecurityShield';
