import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { StatCard } from '../ui/StatCard';
import { EmptyState } from '../ui/EmptyState';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import {
  Layers,
  GraduationCap,
  CalendarCheck,
  UserCheck,
  QrCode,
  ArrowRight,
  Clock,
  Sparkles,
} from 'lucide-react';

interface GuruDashboardProps {
  onNavigate: (tabId: string) => void;
}

export const GuruDashboard: React.FC<GuruDashboardProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>({
    total_kelas_saya: 0,
    total_siswa_diajar: 0,
    total_sesi_guru: 0,
    total_absensi_guru: 0,
    hadir_hari_ini: 0,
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
    if (resSessions.success && resSessions.data && resSessions.data.length > 0) {
      // Find open session belonging to this teacher
      const myOpen = resSessions.data.find((s: any) => s.teacher_id === user?.profile?.id);
      setActiveSession(myOpen || resSessions.data[0]);
    } else {
      setActiveSession(null);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (isLoading) {
    return <LoadingSpinner text="Memuat dashboard guru..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">
            Selamat Datang, {user?.profile?.nama_lengkap || user?.username}!
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Portal Guru - Buka sesi presensi kelas dan rekap kehadiran siswa.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('guru-open-session')}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-xs transition-colors"
        >
          <QrCode className="w-4 h-4" />
          <span>Buka Sesi Absensi Baru</span>
        </button>
      </div>

      {/* Active Session Notification if exists */}
      {activeSession ? (
        <div className="bg-indigo-600 text-white rounded-3xl p-6 shadow-xl shadow-indigo-600/10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-400 text-slate-900 animate-pulse">
                <Clock className="w-3.5 h-3.5" />
                <span>SESI AKTIF BERLANGSUNG</span>
              </span>
              <span className="text-xs text-indigo-200">Kelas: {activeSession.nama_kelas}</span>
            </div>
            <h3 className="text-xl font-bold">{activeSession.nama_sesi}</h3>
            <p className="text-xs text-indigo-100 mt-1">
              Bagikan kode di samping kepada siswa di kelas agar mereka dapat melakukan absensi secara mandiri.
            </p>
          </div>

          <div className="flex items-center gap-4 bg-white/10 p-4 rounded-2xl border border-white/20 backdrop-blur-xs">
            <div>
              <p className="text-[10px] uppercase font-bold text-indigo-200 tracking-wider">Kode Presensi Siswa</p>
              <p className="text-2xl sm:text-3xl font-mono font-extrabold tracking-widest text-white mt-0.5">
                {activeSession.kode_absensi}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('guru-today')}
              className="px-4 py-2.5 bg-white text-indigo-700 hover:bg-indigo-50 font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5 shrink-0"
            >
              <span>Kelola Kehadiran</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : null}

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Kelas Diampu"
          value={stats.total_kelas_saya}
          subtitle="Rombongan belajar wali"
          icon={<Layers className="w-6 h-6" />}
          colorTheme="indigo"
        />
        <StatCard
          title="Total Siswa"
          value={stats.total_siswa_diajar}
          subtitle="Siswa dalam kelas diampu"
          icon={<GraduationCap className="w-6 h-6" />}
          colorTheme="emerald"
        />
        <StatCard
          title="Total Sesi Dibuka"
          value={stats.total_sesi_guru}
          subtitle="Pertemuan terlaksana"
          icon={<CalendarCheck className="w-6 h-6" />}
          colorTheme="sky"
        />
        <StatCard
          title="Hadir Hari Ini"
          value={stats.hadir_hari_ini}
          subtitle="Siswa hadir di sesi Anda"
          icon={<UserCheck className="w-6 h-6" />}
          colorTheme="amber"
        />
      </div>

      {/* Quick shortcuts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div
          onClick={() => onNavigate('guru-open-session')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all cursor-pointer group"
        >
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <QrCode className="w-5 h-5" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">Buka Presensi Kelas</h4>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Buat sesi absensi baru untuk kelas Anda dan peroleh kode presensi 6 karakter.
          </p>
        </div>

        <div
          onClick={() => onNavigate('guru-today')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all cursor-pointer group"
        >
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <UserCheck className="w-5 h-5" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">Ubah & Verifikasi Status</h4>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Koreksi status siswa menjadi Sakit, Izin, Alpa, atau Dispensasi dengan catatan.
          </p>
        </div>

        <div
          onClick={() => onNavigate('guru-rekap')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all cursor-pointer group"
        >
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600 group-hover:bg-sky-600 group-hover:text-white transition-colors">
              <Layers className="w-5 h-5" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">Rekap & Ekspor Nilai Absen</h4>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Unduh laporan kehadiran per kelas dalam format Excel atau PDF untuk wali murid.
          </p>
        </div>
      </div>
    </div>
  );
};
