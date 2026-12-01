import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Instant auto-update registration (Network-First + skipWaiting + clientsClaim)
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  let hasReloadedForUpdate = false;
  const SW_RELOAD_GUARD_KEY = 'ansam_sw_reloaded_ts';

  const triggerSafeReload = () => {
    if (hasReloadedForUpdate) return;
    try {
      const lastReload = Number(window.sessionStorage.getItem(SW_RELOAD_GUARD_KEY) || '0');
      if (Date.now() - lastReload < 5000) return;
      window.sessionStorage.setItem(SW_RELOAD_GUARD_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors
    }
    hasReloadedForUpdate = true;
    window.location.reload();
  };

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    triggerSafeReload();
  });

  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      void updateSW(true);
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;

      const checkForUpdate = () => {
        if (navigator.onLine) {
          registration.update().catch(() => {
            // Non-fatal offline check
          });
        }
      };

      // Check immediately on boot, whenever app returns to foreground (Web + Android APK), and every 60s
      checkForUpdate();

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          checkForUpdate();
        }
      });

      window.addEventListener('focus', checkForUpdate);
      window.addEventListener('online', checkForUpdate);
      window.setInterval(checkForUpdate, 60 * 1000);
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
