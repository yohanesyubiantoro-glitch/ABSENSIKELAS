import React from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  CalendarCheck,
  FileSpreadsheet,
  History,
  Settings,
  QrCode,
  UserCheck,
  User,
  LogOut,
  Sparkles,
  Layers,
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  isOpenMobile,
  onCloseMobile,
}) => {
  const { user, logout } = useAuth();

  if (!user) return null;

  const adminMenu = [
    { id: 'admin-dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'admin-teachers', label: 'Kelola Guru', icon: Users },
    { id: 'admin-students', label: 'Kelola Siswa', icon: GraduationCap },
    { id: 'admin-classes', label: 'Kelola Kelas', icon: BookOpen },
    { id: 'admin-sessions', label: 'Sesi Absensi', icon: CalendarCheck },
    { id: 'admin-reports', label: 'Rekap & Laporan', icon: FileSpreadsheet },
    { id: 'admin-audit', label: 'Audit Log', icon: History },
    { id: 'admin-settings', label: 'Pengaturan Database', icon: Settings },
  ];

  const guruMenu = [
    { id: 'guru-dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'guru-classes', label: 'Kelas Saya', icon: Layers },
    { id: 'guru-open-session', label: 'Buka Sesi Absensi', icon: QrCode },
    { id: 'guru-today', label: 'Absensi Hari Ini', icon: UserCheck },
    { id: 'guru-rekap', label: 'Rekap Kehadiran', icon: FileSpreadsheet },
    { id: 'guru-profile', label: 'Profil Saya', icon: User },
  ];

  const siswaMenu = [
    { id: 'siswa-dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'siswa-absensi', label: 'Input Absensi', icon: QrCode },
    { id: 'siswa-history', label: 'Riwayat Kehadiran', icon: History },
    { id: 'siswa-profile', label: 'Profil Saya', icon: User },
  ];

  const menuList =
    user.role === 'admin' ? adminMenu : user.role === 'guru' ? guruMenu : siswaMenu;

  const handleNavClick = (tabId: string) => {
    onSelectTab(tabId);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 bg-slate-900/60 z-40 lg:hidden backdrop-blur-xs"
          onClick={onCloseMobile}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-slate-900 text-white flex flex-col transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-6 flex items-center gap-3 border-b border-slate-800 bg-slate-950/50">
          <div className="w-9 h-9 rounded-xl bg-indigo-500 flex items-center justify-center text-white shadow-md">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-sm tracking-tight text-white block">Absensi Kelas</span>
            <span className="text-[10px] text-slate-400 font-mono">Google Sheets DB</span>
          </div>
        </div>

        {/* Navigation items */}
        <div className="flex-1 overflow-y-auto px-4 py-6 space-y-1.5 custom-scrollbar">
          <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            Menu {user.role}
          </p>

          {menuList.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* User Footer Profile & Logout */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/30">
          <div className="flex items-center justify-between mb-3 px-1">
            <div className="truncate pr-2">
              <p className="text-xs font-semibold text-white truncate">
                {user.profile?.nama_lengkap || user.username}
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                {user.profile?.nis ? `NIS: ${user.profile.nis}` : user.profile?.nip ? `NIP: ${user.profile.nip}` : user.email}
              </p>
            </div>
            <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-slate-800 text-indigo-300 border border-slate-700">
              {user.role}
            </span>
          </div>

          <button
            type="button"
            onClick={() => logout()}
            className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-xl text-xs font-medium text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 transition-colors border border-rose-900/30"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar Aplikasi</span>
          </button>
        </div>
      </aside>
    </>
  );
};
