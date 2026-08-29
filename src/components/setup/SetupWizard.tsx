import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { ShieldCheck, Database, CheckCircle2, AlertCircle, ArrowRight, UserPlus, Sparkles, Key } from 'lucide-react';
import { DeploymentGuideModal } from '../common/DeploymentGuideModal';

export const SetupWizard: React.FC<{ onCompleted: () => void }> = ({ onCompleted }) => {
  const { checkSetupStatus, refreshUser } = useAuth();
  const [formData, setFormData] = useState({
    nama_lengkap: '',
    username: '',
    email: '',
    password: '',
    confirm_password: '',
  });

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showGuide, setShowGuide] = useState(false);
  const [statusInfo, setStatusInfo] = useState<any>(null);

  useEffect(() => {
    const fetchStatus = async () => {
      const res = await api.get('/api/setup/status');
      if (res.success) {
        setStatusInfo(res.data);
      }
    };
    fetchStatus();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!formData.nama_lengkap || !formData.username || !formData.email || !formData.password) {
      setErrorMsg('Semua kolom wajib diisi.');
      return;
    }

    if (formData.password !== formData.confirm_password) {
      setErrorMsg('Konfirmasi password tidak cocok.');
      return;
    }

    if (formData.password.length < 6) {
      setErrorMsg('Password minimal 6 karakter.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await api.post('/api/setup/init', {
        nama_lengkap: formData.nama_lengkap,
        username: formData.username,
        email: formData.email,
        password: formData.password,
      });

      if (res.success && res.data) {
        localStorage.setItem('auth_token', res.data.token);
        setSuccessMsg('Akun Administrator Pertama berhasil dibuat! Mempersiapkan dashboard...');
        await checkSetupStatus();
        await refreshUser();
        setTimeout(() => {
          onCompleted();
        }, 1500);
      } else {
        setErrorMsg(res.error || 'Gagal membuat akun admin awal.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-xl text-center px-4">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-600 text-white shadow-xl shadow-indigo-500/20 mb-4 ring-8 ring-indigo-500/10">
          <ShieldCheck className="w-8 h-8" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Inisialisasi Sistem Web Absensi
        </h2>
        <p className="mt-2 text-sm text-slate-400 max-w-md mx-auto">
          Selamat datang! Sistem mendeteksi belum ada akun Administrator. Buat akun Admin Utama untuk memulai pengelolaan sekolah.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-xl px-4">
        {/* Zero Data Rule Banner */}
        <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-4 mb-6 shadow-sm">
          <div className="flex items-start space-x-3">
            <Database className="w-5 h-5 text-indigo-400 mt-0.5 shrink-0" />
            <div className="text-xs text-slate-300">
              <p className="font-semibold text-slate-200">Prinsip Zero-Seed Data Aktif</p>
              <p className="mt-0.5 text-slate-400">
                Database dimulai murni dari 0 record (Guru: 0, Siswa: 0, Kelas: 0, Absensi: 0). Hanya struktur header Google Sheets yang diinisialisasi otomatis.
              </p>
              <button
                type="button"
                onClick={() => setShowGuide(true)}
                className="mt-2 text-indigo-400 hover:text-indigo-300 font-medium inline-flex items-center gap-1 underline text-xs"
              >
                <span>Lihat Panduan Integrasi Google Sheets</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Setup Form Card */}
        <div className="bg-white text-slate-900 py-8 px-6 sm:px-10 shadow-2xl rounded-3xl border border-slate-200">
          <h3 className="text-lg font-bold text-slate-800 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-indigo-600" />
            <span>Buat Akun Administrator Pertama</span>
          </h3>

          {errorMsg && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Lengkap Administrator <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.nama_lengkap}
                onChange={(e) => setFormData({ ...formData, nama_lengkap: e.target.value })}
                placeholder="Contoh: Admin Utama Sekolah"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Username <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  placeholder="admin"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Admin <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="admin@sekolah.sch.id"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password <span className="text-rose-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="Minimal 6 karakter"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Konfirmasi Password <span className="text-rose-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  value={formData.confirm_password}
                  onChange={(e) => setFormData({ ...formData, confirm_password: e.target.value })}
                  placeholder="Ulangi password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                />
              </div>
            </div>

            <p className="text-[11px] text-slate-500">
              * Password disimpan menggunakan hash Bcrypt yang aman (tidak pernah tersimpan dalam teks biasa).
            </p>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-3 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/30 text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></div>
                  <span>Memproses Setup...</span>
                </>
              ) : (
                <>
                  <span>Buat Akun Admin & Masuk</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      <DeploymentGuideModal isOpen={showGuide} onClose={() => setShowGuide(false)} />
    </div>
  );
};
