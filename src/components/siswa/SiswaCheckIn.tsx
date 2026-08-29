import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  QrCode,
  Key,
  CheckCircle2,
  AlertCircle,
  Clock,
  BookOpen,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

interface SiswaCheckInProps {
  onNavigateHistory: () => void;
}

export const SiswaCheckIn: React.FC<SiswaCheckInProps> = ({ onNavigateHistory }) => {
  const { user } = useAuth();
  const [kodeAbsensi, setKodeAbsensi] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successData, setSuccessData] = useState<any>(null);
  const [activeSessions, setActiveSessions] = useState<any[]>([]);

  const fetchActiveSessions = async () => {
    const res = await api.get('/api/attendance/sessions?status=OPEN');
    if (res.success && res.data) {
      setActiveSessions(res.data);
    }
  };

  useEffect(() => {
    fetchActiveSessions();
  }, []);

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessData(null);

    const cleanCode = kodeAbsensi.trim().toUpperCase();
    if (!cleanCode) {
      setErrorMsg('Masukkan kode absensi yang diberikan oleh guru.');
      return;
    }

    setIsLoading(true);
    const res = await api.post('/api/attendance/check-in', {
      kode_absensi: cleanCode,
    });
    setIsLoading(false);

    if (res.success && res.data) {
      setSuccessData(res.data);
      setKodeAbsensi('');
    } else {
      setErrorMsg(res.error || 'Gagal melakukan absensi. Pastikan kode benar dan sesi masih dibuka.');
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">
          Input Presensi Mandiri
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Masukkan kode sesi presensi yang diinstruksikan oleh guru kelas Anda.
        </p>
      </div>

      {/* Success Card */}
      {successData && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-6 sm:p-8 text-center space-y-4 animate-fadeIn">
          <div className="w-16 h-16 bg-emerald-600 text-white rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-emerald-600/20">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
              Absensi Berhasil Tercatat
            </span>
            <h3 className="text-xl font-extrabold text-slate-900 mt-2">
              Status: HADIR
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              Waktu Check-In:{' '}
              <strong>
                {new Date(successData.waktu_absen || successData.created_at).toLocaleString('id-ID')}
              </strong>
            </p>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-emerald-100 text-xs text-slate-700 space-y-1 text-left max-w-sm mx-auto">
            <div className="flex justify-between">
              <span className="text-slate-400">ID Absensi:</span>
              <span className="font-mono font-bold text-slate-800">{successData.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Nama Siswa:</span>
              <span className="font-bold text-slate-800">{user?.profile?.nama_lengkap}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">NIS:</span>
              <span className="font-mono text-slate-800">{user?.profile?.nis}</span>
            </div>
          </div>

          <div className="pt-2 flex justify-center gap-3">
            <button
              type="button"
              onClick={onNavigateHistory}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
            >
              <span>Lihat Riwayat Saya</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setSuccessData(null)}
              className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Check In Form */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs">
        {errorMsg && (
          <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleCheckIn} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2 text-center">
              Masukkan Kode Presensi (6 Karakter)
            </label>
            <div className="relative max-w-xs mx-auto">
              <input
                type="text"
                required
                maxLength={10}
                value={kodeAbsensi}
                onChange={(e) => setKodeAbsensi(e.target.value.toUpperCase())}
                placeholder="CONTOH: 7K92X"
                className="w-full text-center tracking-widest text-2xl sm:text-3xl font-mono font-extrabold uppercase py-3.5 px-4 rounded-2xl border-2 border-indigo-300 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 focus:outline-none transition-all placeholder:text-slate-300 text-indigo-900"
              />
            </div>
            <p className="text-[11px] text-slate-400 text-center mt-2">
              Kode tidak membedakan huruf besar/kecil.
            </p>
          </div>

          <button
            type="submit"
            disabled={isLoading || !kodeAbsensi.trim()}
            className="w-full py-3.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/20 text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></div>
                <span>Memverifikasi Kode...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Kirim Presensi (Hadir)</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Available Sessions in School */}
      {activeSessions.length > 0 && (
        <div className="bg-slate-50 rounded-3xl p-6 border border-slate-200 text-xs">
          <h4 className="font-bold text-slate-800 mb-3 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-emerald-600" />
            <span>Sesi yang Sedang Dibuka Saat Ini:</span>
          </h4>
          <div className="space-y-2">
            {activeSessions.map((ses) => (
              <div
                key={ses.id}
                className="bg-white p-3.5 rounded-xl border border-slate-200 flex items-center justify-between shadow-2xs"
              >
                <div>
                  <span className="font-bold text-slate-900 block">{ses.nama_sesi}</span>
                  <span className="text-slate-500 text-[11px]">
                    Kelas: {ses.nama_kelas} &bull; Guru: {ses.nama_guru}
                  </span>
                </div>
                <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md text-[11px] border border-emerald-200">
                  OPEN
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
