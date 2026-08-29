import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { LogOut, User, Database, HelpCircle, Menu } from 'lucide-react';
import { DeploymentGuideModal } from '../common/DeploymentGuideModal';

interface NavbarProps {
  onToggleSidebar?: () => void;
  currentPageTitle?: string;
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleSidebar, currentPageTitle }) => {
  const { user, logout, credentialsInfo } = useAuth();
  const [showGuide, setShowGuide] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const getRoleBadge = () => {
    if (!user) return null;
    const roleColors: Record<string, string> = {
      admin: 'bg-rose-100 text-rose-800 border-rose-200',
      guru: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      siswa: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    };
    return (
      <span
        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border uppercase tracking-wider ${
          roleColors[user.role] || 'bg-slate-100 text-slate-800'
        }`}
      >
        {user.role}
      </span>
    );
  };

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Left: Mobile menu toggle + Page title */}
        <div className="flex items-center space-x-3 sm:space-x-4">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:outline-none"
            aria-label="Toggle menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-800 tracking-tight flex items-center gap-2">
              <span>{currentPageTitle || 'Sistem Absensi Kelas'}</span>
            </h1>
          </div>
        </div>

        {/* Right: Driver Status + Guide Button + User Menu */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Google Sheets Status Pill */}
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
              credentialsInfo?.isGoogleConnected
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
            }`}
            title="Klik untuk panduan integrasi Google Sheets"
          >
            <Database className="w-3.5 h-3.5" />
            <span>
              {credentialsInfo?.isGoogleConnected
                ? 'Google Sheets: Terhubung'
                : 'Database: Siap (Cloud Standby)'}
            </span>
          </button>

          {/* Guide Icon Button */}
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors"
            title="Panduan Deployment & Setup"
          >
            <HelpCircle className="w-5 h-5" />
          </button>

          {/* User Profile Dropdown */}
          {user && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center space-x-2.5 p-1.5 sm:px-3 sm:py-1.5 rounded-xl hover:bg-slate-100 transition-colors text-left"
              >
                <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                  {user.username.substring(0, 2).toUpperCase()}
                </div>
                <div className="hidden md:block">
                  <p className="text-xs font-bold text-slate-800 leading-tight">
                    {user.profile?.nama_lengkap || user.username}
                  </p>
                  <div className="mt-0.5">{getRoleBadge()}</div>
                </div>
              </button>

              {/* Menu dropdown */}
              {showUserMenu && (
                <div
                  className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 animate-fadeIn"
                  onClick={() => setShowUserMenu(false)}
                >
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-xs text-slate-500">Masuk sebagai:</p>
                    <p className="text-sm font-bold text-slate-800 truncate">
                      {user.profile?.nama_lengkap || user.username}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{user.email}</p>
                    <div className="mt-1.5">{getRoleBadge()}</div>
                  </div>

                  <div className="px-2 py-1">
                    <button
                      type="button"
                      onClick={() => setShowGuide(true)}
                      className="w-full flex items-center space-x-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                      <Database className="w-4 h-4 text-slate-500" />
                      <span>Status Database</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => logout()}
                      className="w-full flex items-center space-x-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition-colors mt-1"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Keluar (Logout)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <DeploymentGuideModal isOpen={showGuide} onClose={() => setShowGuide(false)} />
    </header>
  );
};
