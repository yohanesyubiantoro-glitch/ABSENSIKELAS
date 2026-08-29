import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../ui/Modal';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import {
  Settings,
  Database,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Key,
  Shield,
  HelpCircle,
  Trash2,
} from 'lucide-react';
import { DeploymentGuideModal } from '../common/DeploymentGuideModal';

export const AdminSettings: React.FC = () => {
  const { refreshUser } = useAuth();
  const [diagnostics, setDiagnostics] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [showGuide, setShowGuide] = useState(false);

  // Reset Database Modal states
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [resetError, setResetError] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  const fetchDiagnostics = async () => {
    setIsLoading(true);
    const res = await api.get('/api/admin/diagnostics');
    if (res.success && res.data) {
      setDiagnostics(res.data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchDiagnostics();
  }, []);

  const handleSyncSheets = async () => {
    setIsSyncing(true);
    setSyncMessage('');
    const res = await api.post('/api/admin/sync-sheets', {});
    setIsSyncing(false);

    if (res.success) {
      setSyncMessage('Sinkronisasi header Google Sheets berhasil diselaraskan!');
      fetchDiagnostics();
    } else {
      setSyncMessage(`Sinkronisasi gagal: ${res.error}`);
    }
  };

  const handleResetDatabase = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');

    if (confirmText !== 'RESET DATABASE ABSENSI') {
      setResetError('Teks konfirmasi harus persis "RESET DATABASE ABSENSI"');
      return;
    }

    if (!adminPassword) {
      setResetError('Password administrator wajib dimasukkan.');
      return;
    }

    setIsResetting(true);
    const res = await api.post('/api/admin/reset-database', {
      admin_password: adminPassword,
      confirmation_text: confirmText,
    });
    setIsResetting(false);

    if (res.success) {
      alert(res.message || 'Database berhasil di-reset ke 0.');
      setIsResetModalOpen(false);
      setConfirmText('');
      setAdminPassword('');
      fetchDiagnostics();
      refreshUser();
    } else {
      setResetError(res.error || 'Gagal mereset database.');
    }
  };

  if (isLoading) {
    return <LoadingSpinner text="Memeriksa status koneksi Google Sheets API..." />;
  }

  const creds = diagnostics?.credentials;
  const counts = diagnostics?.counts || {};

  const sheetItems = [
    { name: 'USERS', desc: 'Akun Login & Otorisasi', count: counts.USERS || 0 },
    { name: 'TEACHERS', desc: 'Biodata Guru & NIP', count: counts.TEACHERS || 0 },
    { name: 'STUDENTS', desc: 'Biodata Siswa & NIS', count: counts.STUDENTS || 0 },
    { name: 'CLASSES', desc: 'Rombongan Belajar / Kelas', count: counts.CLASSES || 0 },
    { name: 'ATTENDANCE_SESSIONS', desc: 'Sesi Presensi & Kode Unik', count: counts.ATTENDANCE_SESSIONS || 0 },
    { name: 'ATTENDANCE', desc: 'Log Catatan Absensi Siswa', count: counts.ATTENDANCE || 0 },
    { name: 'AUDIT_LOGS', desc: 'Rekam Jejak Keamanan Sistem', count: counts.AUDIT_LOGS || 0 },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">
            Pengaturan Database & Integrasi Google Sheets
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Diagnostik koneksi Google Cloud Service Account dan status penyimpanan data.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-xl border border-indigo-200 transition-colors flex items-center gap-1.5"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Panduan Setup Cloud</span>
          </button>
          <button
            type="button"
            onClick={handleSyncSheets}
            disabled={isSyncing}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Menyelaraskan...' : 'Sinkronkan Struktur Header'}</span>
          </button>
        </div>
      </div>

      {syncMessage && (
        <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-indigo-600" />
          <span>{syncMessage}</span>
        </div>
      )}

      {/* Diagnostics Card */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">Status Google Service Account</h3>
              <p className="text-xs text-slate-500">Konfigurasi database backend tanpa kredensial di frontend</p>
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full border ${
              creds?.isGoogleConnected
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            {creds?.isGoogleConnected ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Shield className="w-3.5 h-3.5" />}
            <span>{creds?.isGoogleConnected ? 'Google Sheets Live Connected' : 'Cloud Standby Mode'}</span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
            <span className="text-slate-400 font-semibold block uppercase text-[10px]">Service Account Email</span>
            <p className="font-mono text-slate-800 break-all">{creds?.email || 'Belum diisi di .env (Opsional/Standby)'}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
            <span className="text-slate-400 font-semibold block uppercase text-[10px]">Target Google Sheet ID</span>
            <p className="font-mono text-slate-800 break-all">{creds?.sheetId || 'Belum diisi di .env (Opsional/Standby)'}</p>
          </div>
        </div>
      </div>

      {/* Sheets Table & Row Counters */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-800">Daftar Sheet & Jumlah Baris Data</h3>
          <span className="text-xs font-medium text-slate-500">Row 1 dicadangkan untuk Header Schema</span>
        </div>
        <div className="divide-y divide-slate-100 text-xs">
          {sheetItems.map((s) => (
            <div key={s.name} className="px-6 py-3.5 flex items-center justify-between hover:bg-slate-50">
              <div>
                <span className="font-mono font-bold text-slate-900">{s.name}</span>
                <p className="text-slate-500 text-[11px] mt-0.5">{s.desc}</p>
              </div>
              <div className="text-right">
                <span className="font-mono font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100">
                  {s.count} Data Rows
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Danger Zone: Reset Database */}
      <div className="bg-rose-50/50 rounded-2xl p-6 border border-rose-200 shadow-xs space-y-4">
        <div className="flex items-start space-x-3">
          <div className="p-2 rounded-xl bg-rose-600 text-white shadow-xs">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-bold text-rose-900">Danger Zone: Reset Seluruh Data Database ke 0</h3>
            <p className="text-xs text-rose-700 mt-1 leading-relaxed">
              Tindakan ini akan <strong>menghapus seluruh data guru, siswa, kelas, sesi, dan absensi</strong>, lalu mengembalikan hitungan ke angka 0. Akun Administrator Anda akan tetap dipertahankan agar Anda tidak terkunci.
            </p>
            <button
              type="button"
              onClick={() => {
                setConfirmText('');
                setAdminPassword('');
                setResetError('');
                setIsResetModalOpen(true);
              }}
              className="mt-4 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              <span>Reset Database Absensi</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modal Danger Reset */}
      <Modal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        title="Konfirmasi Reset Total Database"
      >
        {resetError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{resetError}</span>
          </div>
        )}

        <form onSubmit={handleResetDatabase} className="space-y-4 text-xs">
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800">
            <p className="font-bold">PERINGATAN KERAS:</p>
            <p className="mt-0.5">
              Semua baris data absensi, riwayat sesi, akun siswa, dan akun guru akan dihapus permanen.
            </p>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Ketik <span className="font-mono text-rose-600 font-bold">RESET DATABASE ABSENSI</span> untuk konfirmasi:
            </label>
            <input
              type="text"
              required
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="RESET DATABASE ABSENSI"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Password Administrator Anda <span className="text-rose-500">*</span>
            </label>
            <input
              type="password"
              required
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              placeholder="Masukkan password admin Anda"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsResetModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isResetting}
              className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs disabled:opacity-50"
            >
              {isResetting ? 'Mereset Database...' : 'Saya Mengerti, Reset Database Sekarang'}
            </button>
          </div>
        </form>
      </Modal>

      <DeploymentGuideModal isOpen={showGuide} onClose={() => setShowGuide(false)} />
    </div>
  );
};
