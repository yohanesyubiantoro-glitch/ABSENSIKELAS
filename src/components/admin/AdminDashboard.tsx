import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { StatCard } from '../ui/StatCard';
import { EmptyState } from '../ui/EmptyState';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import {
  Users,
  GraduationCap,
  BookOpen,
  CalendarCheck,
  UserCheck,
  Activity,
  PlusCircle,
  QrCode,
  FileSpreadsheet,
  AlertTriangle,
} from 'lucide-react';

interface AdminDashboardProps {
  onNavigate: (tabId: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate }) => {
  const [stats, setStats] = useState<any>({
    total_guru: 0,
    total_siswa: 0,
    total_kelas: 0,
    total_absensi: 0,
    total_sesi: 0,
    hadir_hari_ini: 0,
    sakit_hari_ini: 0,
    izin_hari_ini: 0,
    alpa_hari_ini: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  const fetchStats = async () => {
    setIsLoading(true);
    const res = await api.get('/api/reports/dashboard-stats');
    if (res.success && res.data) {
      setStats(res.data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (isLoading) {
    return <LoadingSpinner text="Memuat statistik sistem..." />;
  }

  const isBrandNewDatabase =
    stats.total_guru === 0 &&
    stats.total_siswa === 0 &&
    stats.total_kelas === 0 &&
    stats.total_absensi === 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">
            Dashboard Administrator
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Ringkasan data presensi dan manajemen sekolah secara real-time.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchStats}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 shadow-xs transition-colors"
          >
            Segarkan Data
          </button>
        </div>
      </div>

      {/* Zero Data Rule Callout when empty */}
      {isBrandNewDatabase && (
        <div className="bg-indigo-50/70 border border-indigo-200/80 rounded-2xl p-5 shadow-xs">
          <div className="flex items-start space-x-3.5">
            <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-xs">
              <Activity className="w-5 h-5" />
            </div>
            <div className="flex-1 text-xs text-indigo-950">
              <h4 className="text-sm font-bold text-indigo-900">Database Siap & Bersih (0 Data)</h4>
              <p className="mt-1 text-indigo-800 leading-relaxed">
                Sistem dimulai dengan database yang bersih tanpa data dummy. Mulailah dengan menambahkan data <strong>Guru</strong>, <strong>Kelas</strong>, dan <strong>Siswa</strong> melalui tombol aksi cepat di bawah ini.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('admin-teachers')}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg text-xs transition-colors inline-flex items-center gap-1"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>+ Tambah Guru</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-classes')}
                  className="px-3 py-1.5 bg-white hover:bg-slate-100 text-indigo-700 border border-indigo-300 font-medium rounded-lg text-xs transition-colors inline-flex items-center gap-1"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>+ Tambah Kelas</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-students')}
                  className="px-3 py-1.5 bg-white hover:bg-slate-100 text-indigo-700 border border-indigo-300 font-medium rounded-lg text-xs transition-colors inline-flex items-center gap-1"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>+ Tambah Siswa</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          id="stat-guru"
          title="Total Guru"
          value={stats.total_guru}
          subtitle="Akun pengajar aktif"
          icon={<Users className="w-6 h-6" />}
          colorTheme="indigo"
        />
        <StatCard
          id="stat-siswa"
          title="Total Siswa"
          value={stats.total_siswa}
          subtitle="Siswa terdaftar"
          icon={<GraduationCap className="w-6 h-6" />}
          colorTheme="emerald"
        />
        <StatCard
          id="stat-kelas"
          title="Total Kelas"
          value={stats.total_kelas}
          subtitle="Rombel aktif"
          icon={<BookOpen className="w-6 h-6" />}
          colorTheme="sky"
        />
        <StatCard
          id="stat-absensi"
          title="Hari Ini Hadir"
          value={stats.hadir_hari_ini}
          subtitle={`Dari total ${stats.total_absensi} rekam absensi`}
          icon={<UserCheck className="w-6 h-6" />}
          colorTheme="amber"
        />
      </div>

      {/* Today Attendance Breakdown */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
        <h3 className="text-base font-bold text-slate-800 tracking-tight mb-4">
          Statistik Presensi Hari Ini
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-100">
            <p className="text-xs font-semibold text-emerald-700">Hadir</p>
            <p className="text-2xl font-extrabold text-emerald-800 mt-1">{stats.hadir_hari_ini}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-100">
            <p className="text-xs font-semibold text-amber-700">Sakit</p>
            <p className="text-2xl font-extrabold text-amber-800 mt-1">{stats.sakit_hari_ini}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-100">
            <p className="text-xs font-semibold text-sky-700">Izin</p>
            <p className="text-2xl font-extrabold text-sky-800 mt-1">{stats.izin_hari_ini}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-100">
            <p className="text-xs font-semibold text-rose-700">Alpa</p>
            <p className="text-2xl font-extrabold text-rose-800 mt-1">{stats.alpa_hari_ini}</p>
          </div>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div
          onClick={() => onNavigate('admin-sessions')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all cursor-pointer group"
        >
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <QrCode className="w-5 h-5" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">Sesi Absensi Kelas</h4>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Pantau sesi absensi yang sedang dibuka guru dan kode absensi yang aktif.
          </p>
        </div>

        <div
          onClick={() => onNavigate('admin-reports')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all cursor-pointer group"
        >
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">Laporan & Ekspor</h4>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Unduh rekap persentase kehadiran dalam format Excel, CSV, dan PDF.
          </p>
        </div>

        <div
          onClick={() => onNavigate('admin-settings')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all cursor-pointer group"
        >
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700 group-hover:bg-slate-800 group-hover:text-white transition-colors">
              <Activity className="w-5 h-5" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">Status Google Sheets</h4>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Periksa sinkronisasi 8 sheets database dan diagnostik Google Cloud Service Account.
          </p>
        </div>
      </div>
    </div>
  );
};
