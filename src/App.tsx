import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SetupWizard } from './components/setup/SetupWizard';
import { LoginPage } from './components/auth/LoginPage';
import { RegisterPage } from './components/auth/RegisterPage';
import { Navbar } from './components/ui/Navbar';
import { Sidebar } from './components/ui/Sidebar';
import { LoadingSpinner } from './components/ui/LoadingSpinner';

// Admin Views
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminTeachers } from './components/admin/AdminTeachers';
import { AdminStudents } from './components/admin/AdminStudents';
import { AdminClasses } from './components/admin/AdminClasses';
import { AdminSessions } from './components/admin/AdminSessions';
import { AdminReports } from './components/admin/AdminReports';
import { AdminAuditLogs } from './components/admin/AdminAuditLogs';
import { AdminSettings } from './components/admin/AdminSettings';

// Guru Views
import { GuruDashboard } from './components/guru/GuruDashboard';
import { GuruMyClasses } from './components/guru/GuruMyClasses';
import { GuruOpenSession } from './components/guru/GuruOpenSession';
import { GuruAttendanceSessionDetail } from './components/guru/GuruAttendanceSessionDetail';
import { GuruRecap } from './components/guru/GuruRecap';
import { GuruProfile } from './components/guru/GuruProfile';

// Siswa Views
import { SiswaDashboard } from './components/siswa/SiswaDashboard';
import { SiswaCheckIn } from './components/siswa/SiswaCheckIn';
import { SiswaHistory } from './components/siswa/SiswaHistory';
import { SiswaProfile } from './components/siswa/SiswaProfile';

const AppContent: React.FC = () => {
  const { user, isAuthenticated, isLoading, isSetupCompleted } = useAuth();
  const [authView, setAuthView] = useState<'login' | 'register'>('login');
  const [activeTab, setActiveTab] = useState<string>('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [selectedSessionForDetail, setSelectedSessionForDetail] = useState<string | null>(null);

  // Set default active tab based on role
  useEffect(() => {
    if (user?.role === 'ADMIN') {
      setActiveTab('admin-dashboard');
    } else if (user?.role === 'GURU') {
      setActiveTab('guru-dashboard');
    } else if (user?.role === 'SISWA') {
      setActiveTab('siswa-dashboard');
    }
  }, [user?.role]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <LoadingSpinner text="Memuat Sistem Absensi..." />
      </div>
    );
  }

  // 1. First Time System Setup Wizard (if 0 admin registered)
  if (!isSetupCompleted) {
    return <SetupWizard />;
  }

  // 2. Unauthenticated State (Login / Register)
  if (!isAuthenticated) {
    return authView === 'login' ? (
      <LoginPage onNavigateRegister={() => setAuthView('register')} />
    ) : (
      <RegisterPage onNavigateLogin={() => setAuthView('login')} />
    );
  }

  // 3. Authenticated App Layout
  const renderViewContent = () => {
    switch (activeTab) {
      // === ADMIN TABS ===
      case 'admin-dashboard':
        return <AdminDashboard onNavigate={(tab) => setActiveTab(tab)} />;
      case 'admin-teachers':
        return <AdminTeachers />;
      case 'admin-students':
        return <AdminStudents />;
      case 'admin-classes':
        return <AdminClasses />;
      case 'admin-sessions':
        return <AdminSessions />;
      case 'admin-reports':
        return <AdminReports />;
      case 'admin-audit':
        return <AdminAuditLogs />;
      case 'admin-settings':
        return <AdminSettings />;

      // === GURU TABS ===
      case 'guru-dashboard':
        return <GuruDashboard onNavigate={(tab) => setActiveTab(tab)} />;
      case 'guru-classes':
        return (
          <GuruMyClasses
            onStartSessionForClass={(classId) => {
              setActiveTab('guru-open-session');
            }}
          />
        );
      case 'guru-open-session':
        return (
          <GuruOpenSession
            onSessionOpened={(sessionId) => {
              setSelectedSessionForDetail(sessionId);
              setActiveTab('guru-today');
            }}
          />
        );
      case 'guru-today':
        return (
          <GuruAttendanceSessionDetail
            initialSessionId={selectedSessionForDetail}
            onNavigateOpenSession={() => setActiveTab('guru-open-session')}
          />
        );
      case 'guru-rekap':
        return <GuruRecap />;
      case 'guru-profile':
        return <GuruProfile />;

      // === SISWA TABS ===
      case 'siswa-dashboard':
        return <SiswaDashboard onNavigate={(tab) => setActiveTab(tab)} />;
      case 'siswa-absensi':
        return (
          <SiswaCheckIn onNavigateHistory={() => setActiveTab('siswa-history')} />
        );
      case 'siswa-history':
        return <SiswaHistory />;
      case 'siswa-profile':
        return <SiswaProfile />;

      default:
        return (
          <div className="py-12 text-center text-slate-500">
            Pilih menu navigasi di sebelah kiri.
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col antialiased selection:bg-indigo-500 selection:text-white">
      <Navbar onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} />

      <div className="flex-1 flex w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 gap-6">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveTab(tab);
            setIsSidebarOpen(false);
          }}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />

        <main className="flex-1 min-w-0 transition-all">
          {renderViewContent()}
        </main>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
