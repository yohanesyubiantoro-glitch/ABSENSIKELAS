import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { StatCard } from '../ui/StatCard';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import {
  GraduationCap,
  CalendarCheck,
  UserCheck,
  QrCode,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';

interface SiswaDashboardProps {
  onNavigate: (tabId: string) => void;
}

export const SiswaDashboard: React.FC<SiswaDashboardProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>({
    total_hadir: 0,
    total_sakit: 0,
    total_izin: 0,
    total_alpa: 0,
    total_dispensasi: 0,
    total_absensi: 0,
  });
  const [activeSession, setActiveSession] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    setIsLoading(true);
    const [resStats, resSessions] = await Promise.all([
      api.get('/api/reports/dashboard-stats'),
      api.get('/api/attendance/sessions?status=OPEN'),
    ]);

    if (resStats.success && resStats.data) {
      setStats(resStats.data);
    }

    if (resSessions.success && resSessions.data && user?.profile?.kelas_id) {
      // Find open session for this student's class
      const classOpen = resSessions.data.find(
        (s: any) => s.class_id === user.profile.kelas_id && s.status === 'OPEN'
      );
      setActiveSession(classOpen || null);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (isLoading) {
    return <LoadingSpinner text="Memuat data kehadiran Anda..." />;
  }

  const totalPertemuan = stats.total_hadir + stats.total_sakit + stats.total_izin + stats.total_alpa + stats.total_dispensasi;
  const persentase = totalPertemuan > 0 ? Math.round(((stats.total_hadir + stats.total_dispensasi) / totalPertemuan) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Student Welcome Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
              Kelas: {user?.profile?.nama_kelas || 'Siswa'}
            </span>
            <span className="text-xs font-mono text-slate-400">NIS: {user?.profile?.nis}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Hai, {user?.profile?.nama_lengkap || user?.username}!
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Persentase Kehadiran Keseluruhan Anda Saat Ini:{' '}
            <strong className="text-indigo-600 font-bold">{persentase}%</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('siswa-absensi')}
          className="px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm rounded-2xl shadow-lg shadow-indigo-600/20 transition-all flex items-center justify-center gap-2 shrink-0"
        >
          <QrCode className="w-4 h-4" />
          <span>Input Kode Presensi</span>
        </button>
      </div>

      {/* Active Session Notification */}
      {activeSession ? (
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-3xl p-6 shadow-xl shadow-emerald-600/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-fadeIn">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-white text-emerald-800">
                <Clock className="w-3.5 h-3.5" />
                <span>ADA SESI PRESENSI AKTIF</span>
              </span>
              <span className="text-xs text-emerald-100">{activeSession.nama_kelas}</span>
            </div>
            <h3 className="text-xl font-bold">{activeSession.nama_sesi}</h3>
            <p className="text-xs text-emerald-100 mt-1">
              Guru: {activeSession.nama_guru} &bull; Silakan masukkan kode dari guru untuk check-in.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('siswa-absensi')}
            className="px-6 py-3 bg-white text-emerald-800 hover:bg-emerald-50 font-bold text-xs sm:text-sm rounded-xl shadow-md transition-colors flex items-center justify-center gap-1.5 shrink-0"
          >
            <span>Absen Sekarang</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : null}

      {/* Attendance Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs text-center">
          <p className="text-xs font-semibold text-emerald-700">Hadir</p>
          <p className="text-3xl font-extrabold text-emerald-800 mt-2">{stats.total_hadir}</p>
          <span className="text-[10px] text-slate-400 mt-1 block">Pertemuan</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs text-center">
          <p className="text-xs font-semibold text-amber-700">Sakit</p>
          <p className="text-3xl font-extrabold text-amber-800 mt-2">{stats.total_sakit}</p>
          <span className="text-[10px] text-slate-400 mt-1 block">Pertemuan</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs text-center">
          <p className="text-xs font-semibold text-sky-700">Izin</p>
          <p className="text-3xl font-extrabold text-sky-800 mt-2">{stats.total_izin}</p>
          <span className="text-[10px] text-slate-400 mt-1 block">Pertemuan</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs text-center">
          <p className="text-xs font-semibold text-rose-700">Alpa</p>
          <p className="text-3xl font-extrabold text-rose-800 mt-2">{stats.total_alpa}</p>
          <span className="text-[10px] text-slate-400 mt-1 block">Pertemuan</span>
        </div>
      </div>

      {/* Quick Navigation */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div
          onClick={() => onNavigate('siswa-absensi')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all cursor-pointer group"
        >
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <QrCode className="w-5 h-5" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">Input Absensi Kelas</h4>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Masukkan kode unik dari guru kelas Anda untuk mencatat kehadiran hari ini.
          </p>
        </div>

        <div
          onClick={() => onNavigate('siswa-history')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all cursor-pointer group"
        >
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700 group-hover:bg-slate-800 group-hover:text-white transition-colors">
              <CalendarCheck className="w-5 h-5" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">Riwayat Kehadiran Lengkap</h4>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Lihat daftar catatan absensi Anda dari awal semester beserta status dan tanggalnya.
          </p>
        </div>
      </div>
    </div>
  );
};
