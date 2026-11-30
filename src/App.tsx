import React from 'react';
import { PlatformProvider, usePlatform } from './context/PlatformContext';
import { AuthScreen } from './components/auth/AuthScreen';
import { StudentShell } from './components/student/StudentShell';
import { AdminDashboardShell } from './components/admin/AdminDashboardShell';
import { OfflineIndicator } from './components/common/OfflineIndicator';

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
      {renderMainContent()}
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
