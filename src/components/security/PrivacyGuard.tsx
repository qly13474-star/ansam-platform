import React, { useEffect, useState } from 'react';
import { ShieldAlert, Eye } from 'lucide-react';

interface PrivacyGuardProps {
  children: React.ReactNode;
  active?: boolean;
  className?: string;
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

/**
 * PrivacyGuard — Capacitor PrivacyScreen & Anti-Capture Wrapper
 *
 * On Android APK (via Capacitor + @capacitor-community/privacy-screen):
 * automatically enables Android FLAG_SECURE so screenshots & screen recordings
 * render a solid black screen.
 *
 * On Web preview:
 * disables right-click context menu, blocks PrintScreen / Ctrl+S / Ctrl+P,
 * and raises an immediate black privacy curtain if capture shortcuts are pressed.
 */
export const PrivacyGuard: React.FC<PrivacyGuardProps> = React.memo(({
  children,
  active = true,
  className = '',
}) => {
  const [shieldTriggered, setShieldTriggered] = useState(false);

  useEffect(() => {
    if (!active) return;

    // When the global StudentSecurityShield is mounted on StudentShell, it owns
    // native PrivacyScreen (FLAG_SECURE), full-screen blackout, and keyboard blocking.
    const isGlobalShieldActive = () => document.body.classList.contains('student-protected-mode');
    if (isGlobalShieldActive()) return;

    const capWin = window as CapacitorPrivacyWindow;
    const enableNativePrivacy = async () => {
      try {
        if (capWin.Capacitor?.isNativePlatform?.() && capWin.Capacitor?.Plugins?.PrivacyScreen) {
          await capWin.Capacitor.Plugins.PrivacyScreen.enable();
        }
      } catch {
        // Ignore when running outside Capacitor native shell
      }
    };

    const disableNativePrivacy = async () => {
      try {
        if (
          !isGlobalShieldActive() &&
          capWin.Capacitor?.isNativePlatform?.() &&
          capWin.Capacitor?.Plugins?.PrivacyScreen
        ) {
          await capWin.Capacitor.Plugins.PrivacyScreen.disable();
        }
      } catch {
        // Ignore
      }
    };

    void enableNativePrivacy();

    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const isCaptureCombo =
        event.key === 'PrintScreen' ||
        ((event.ctrlKey || event.metaKey) && (key === 'p' || key === 's')) ||
        ((event.ctrlKey || event.metaKey) && event.shiftKey && (key === 's' || key === '3' || key === '4'));

      if (isCaptureCombo) {
        event.preventDefault();
        setShieldTriggered(true);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setShieldTriggered(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      void disableNativePrivacy();
    };
  }, [active]);

  const handleContextMenu = (e: React.MouseEvent) => {
    if (active) {
      e.preventDefault();
    }
  };

  return (
    <div
      onContextMenu={handleContextMenu}
      onDragStart={(e) => active && e.preventDefault()}
      className={`relative protected-surface ${className}`}
    >
      {children}

      {active && shieldTriggered && (
        <div
          role="alertdialog"
          aria-modal="true"
          className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#0d1f22]/98 px-6 text-center text-white"
        >
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#132a2e] border border-[#d4a373]/40 text-[#d4a373]">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h3 className="text-lg font-black text-white">حماية المحتوى مفعّلة</h3>
          <p className="mt-2 max-w-md text-sm text-slate-300 leading-relaxed">
            يُمنع التقاط الشاشة أو تسجيل الفيديو لحفظ حقوق الأستاذة أنسام الشريفي. تم تعتيم العرض تلقائياً لحماية المحتوى التعليمي.
          </p>
          <button
            type="button"
            onClick={() => setShieldTriggered(false)}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] px-5 py-2.5 text-sm font-black text-white transition-colors hover:brightness-110 cursor-pointer"
          >
            <Eye className="h-4 w-4" />
            <span>العودة إلى المشاهدة</span>
          </button>
        </div>
      )}
    </div>
  );
});

PrivacyGuard.displayName = 'PrivacyGuard';
