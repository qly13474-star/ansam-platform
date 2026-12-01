import React, { lazy, Suspense } from 'react';
import { PlatformProvider, usePlatform } from './context/PlatformContext';
import { OfflineIndicator } from './components/common/OfflineIndicator';

const AuthScreen = lazy(() =>
  import('./components/auth/AuthScreen').then((m) => ({ default: m.AuthScreen }))
);
const StudentShell = lazy(() =>
  import('./components/student/StudentShell').then((m) => ({ default: m.StudentShell }))
);
const AdminDashboardShell = lazy(() =>
  import('./components/admin/AdminDashboardShell').then((m) => ({
    default: m.AdminDashboardShell,
  }))
);

const ShellLoader: React.FC = () => (
  <div className="min-h-[100dvh] bg-[#0d1f22] flex flex-col items-center justify-center gap-3 px-4 text-center">
    <div className="h-9 w-9 rounded-full border-2 border-[#d4a373]/30 border-t-[#d4a373] animate-spin" />
    <p className="text-xs font-bold text-slate-300">جاري تحميل منصة الأستاذة أنسام الشريفي...</p>
  </div>
);

const PlatformRouter: React.FC = () => {
  const { currentUser } = usePlatform();

  const renderMainContent = () => {
    if (!currentUser) {
      return <AuthScreen />;
    }

    if (currentUser.role === 'admin' || currentUser.isSuperAdmin) {
      return <AdminDashboardShell />;
    }

    if (currentUser.role === 'student') {
      return <StudentShell />;
    }

    return <AuthScreen />;
  };

  return (
    <div className="min-h-[100dvh] bg-[#0d1f22] text-white relative selection:bg-[#d4a373]/30 selection:text-[#f7e4cc]">
      <Suspense fallback={<ShellLoader />}>{renderMainContent()}</Suspense>
      <OfflineIndicator />
    </div>
  );
};

export function App() {
  return (
    <PlatformProvider>
      <PlatformRouter />
    </PlatformProvider>
  );
}

export default App;
