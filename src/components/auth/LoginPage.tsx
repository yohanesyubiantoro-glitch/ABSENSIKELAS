import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { LogIn, GraduationCap, Lock, User, AlertCircle, ArrowRight, ShieldCheck, HelpCircle } from 'lucide-react';
import { DeploymentGuideModal } from '../common/DeploymentGuideModal';

interface LoginPageProps {
  onNavigateRegister: () => void;
  onNavigateSetup?: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onNavigateRegister, onNavigateSetup }) => {
  const { login, isSetupCompleted } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!identifier || !password) {
      setErrorMsg('Username/Email dan password wajib diisi.');
      return;
    }

    setIsLoading(true);
    const result = await login(identifier, password);
    setIsLoading(false);

    if (!result.success) {
      setErrorMsg(result.error || 'Gagal login. Periksa kembali kredensial Anda.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-600 text-white shadow-xl shadow-indigo-500/20 mb-4 ring-8 ring-indigo-500/10">
          <GraduationCap className="w-8 h-8" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Web Absensi Kelas
        </h2>
        <p className="mt-1.5 text-sm text-slate-400">
          Portal Presensi Digital Terpadu Berbasis Google Sheets API
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white text-slate-900 py-8 px-6 sm:px-10 shadow-2xl rounded-3xl border border-slate-200">
          <div className="mb-6">
            <h3 className="text-lg font-bold text-slate-800 tracking-tight">Masuk ke Akun</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Gunakan akun Admin, Guru, atau Siswa yang terdaftar.
            </p>
          </div>

          {errorMsg && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Username atau Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Username / NIS / Email"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/30 text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></div>
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Masuk Sekarang</span>
                </>
              )}
            </button>
          </form>

          {/* Registration link for students */}
          <div className="mt-6 pt-5 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-600 mb-2">
              Siswa baru dan belum memiliki akun?
            </p>
            <button
              type="button"
              onClick={onNavigateRegister}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors flex items-center justify-center gap-1.5"
            >
              <span>Daftar Akun Siswa Baru</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {!isSetupCompleted && onNavigateSetup && (
            <div className="mt-4 pt-3 border-t border-slate-100 text-center">
              <button
                type="button"
                onClick={onNavigateSetup}
                className="text-xs text-indigo-600 hover:text-indigo-700 font-semibold flex items-center justify-center gap-1 mx-auto"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Inisialisasi Admin Pertama (/setup)</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="text-xs text-slate-400 hover:text-indigo-400 inline-flex items-center gap-1 transition-colors"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Panduan Deployment & Koneksi Google Sheets API</span>
          </button>
        </div>
      </div>

      <DeploymentGuideModal isOpen={showGuide} onClose={() => setShowGuide(false)} />
    </div>
  );
};
