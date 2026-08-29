import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { AttendanceStatus } from '../../types';
import { Modal } from '../ui/Modal';
import { EmptyState } from '../ui/EmptyState';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import {
  UserCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  Edit2,
  Lock,
  RefreshCw,
  Search,
  Key,
  BookOpen,
} from 'lucide-react';

interface GuruAttendanceSessionDetailProps {
  initialSessionId?: string | null;
  onNavigateOpenSession: () => void;
}

export const GuruAttendanceSessionDetail: React.FC<GuruAttendanceSessionDetailProps> = ({
  initialSessionId,
  onNavigateOpenSession,
}) => {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string>(initialSessionId || '');
  const [sessionDetail, setSessionDetail] = useState<any>(null);
  const [roster, setRoster] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingRoster, setIsLoadingRoster] = useState(false);
  const [searchStudent, setSearchStudent] = useState('');

  // Status edit modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedStudentRoster, setSelectedStudentRoster] = useState<any>(null);
  const [editStatus, setEditStatus] = useState<AttendanceStatus>('HADIR');
  const [editRemarks, setEditRemarks] = useState('');
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  // Fetch teacher's sessions list
  const fetchSessions = async () => {
    setIsLoading(true);
    const res = await api.get('/api/attendance/sessions');
    if (res.success && res.data) {
      setSessions(res.data);
      if (!selectedSessionId && res.data.length > 0) {
        setSelectedSessionId(res.data[0].id);
      }
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  // Fetch roster when selectedSessionId changes
  const fetchRoster = async () => {
    if (!selectedSessionId) return;
    setIsLoadingRoster(true);
    const res = await api.get(`/api/attendance/sessions/${selectedSessionId}/roster`);
    if (res.success && res.data) {
      setSessionDetail(res.data.session);
      setRoster(res.data.roster);
    }
    setIsLoadingRoster(false);
  };

  useEffect(() => {
    if (selectedSessionId) {
      fetchRoster();
    }
  }, [selectedSessionId]);

  const handleCloseSession = async () => {
    if (!selectedSessionId) return;
    const confirm = window.confirm(
      'Tutup sesi absensi ini? Siswa tidak akan dapat memasukkan kode absensi lagi.'
    );
    if (!confirm) return;

    const res = await api.patch(`/api/attendance/sessions/${selectedSessionId}/close`, {});
    if (res.success) {
      fetchRoster();
      fetchSessions();
    } else {
      alert(res.error || 'Gagal menutup sesi absensi.');
    }
  };

  const handleOpenEditStatus = (item: any) => {
    setSelectedStudentRoster(item);
    setEditStatus(item.status === 'BELUM_ABSEN' ? 'HADIR' : item.status);
    setEditRemarks(item.keterangan || '');
    setEditError('');
    setIsEditModalOpen(true);
  };

  const handleSubmitEditStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentRoster || !selectedSessionId) return;

    setIsSubmittingEdit(true);
    const res = await api.post('/api/attendance/status', {
      session_id: selectedSessionId,
      student_id: selectedStudentRoster.student_id,
      status: editStatus,
      keterangan: editRemarks,
    });
    setIsSubmittingEdit(false);

    if (res.success) {
      setIsEditModalOpen(false);
      setSelectedStudentRoster(null);
      fetchRoster();
    } else {
      setEditError(res.error || 'Gagal mengubah status presensi.');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'HADIR':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">HADIR</span>;
      case 'SAKIT':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">SAKIT</span>;
      case 'IZIN':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200">IZIN</span>;
      case 'ALPA':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">ALPA</span>;
      case 'DISPENSASI':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">DISPENSASI</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-500 border border-slate-200">Belum Absen</span>;
    }
  };

  const filteredRoster = roster.filter((r) => {
    if (!searchStudent) return true;
    const q = searchStudent.toLowerCase();
    return (
      r.nama.toLowerCase().includes(q) ||
      r.nis.toLowerCase().includes(q) ||
      r.status.toLowerCase().includes(q)
    );
  });

  if (isLoading) {
    return <LoadingSpinner text="Memuat data sesi absensi..." />;
  }

  if (sessions.length === 0) {
    return (
      <EmptyState
        icon={<UserCheck className="w-8 h-8 text-indigo-500" />}
        title="Belum Ada Sesi Absensi yang Dibuka"
        description="Buka sesi absensi baru untuk kelas Anda agar siswa dapat check-in."
        actionText="Buka Sesi Absensi Baru"
        onAction={onNavigateOpenSession}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Session Selector & Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">
            Absensi & Verifikasi Kehadiran
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Kelola status kehadiran siswa, konfirmasi izin/sakit, dan tutup sesi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedSessionId}
            onChange={(e) => setSelectedSessionId(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 max-w-xs"
          >
            {sessions.map((ses) => (
              <option key={ses.id} value={ses.id}>
                {ses.nama_sesi} ({ses.nama_kelas}) - {ses.status}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={fetchRoster}
            title="Segarkan Roster"
            className="p-2 bg-white hover:bg-slate-50 text-slate-700 rounded-xl border border-slate-200 shadow-xs"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingRoster ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Session Detail Banner */}
      {sessionDetail && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                  sessionDetail.status === 'OPEN'
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 animate-pulse'
                    : 'bg-slate-100 text-slate-600 border border-slate-200'
                }`}
              >
                {sessionDetail.status === 'OPEN' ? 'SEDANG DIBUKA (OPEN)' : 'DITUTUP (CLOSED)'}
              </span>
              <span className="text-xs font-semibold text-slate-500">
                Tanggal: {sessionDetail.tanggal}
              </span>
            </div>
            <h3 className="text-lg font-extrabold text-slate-900">{sessionDetail.nama_sesi}</h3>
            <p className="text-xs text-indigo-600 font-medium mt-0.5">
              Kelas: {sessionDetail.nama_kelas}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {sessionDetail.status === 'OPEN' && (
              <div className="bg-indigo-50 px-4 py-2.5 rounded-2xl border border-indigo-100 text-center">
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">
                  Kode Presensi
                </span>
                <span className="text-xl font-mono font-extrabold text-indigo-900 tracking-wider">
                  {sessionDetail.kode_absensi}
                </span>
              </div>
            )}

            {sessionDetail.status === 'OPEN' && (
              <button
                type="button"
                onClick={handleCloseSession}
                className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Tutup Sesi</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Roster Filter */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={searchStudent}
            onChange={(e) => setSearchStudent(e.target.value)}
            placeholder="Cari siswa dalam kelas ini..."
            className="w-full pl-10 pr-4 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <span className="text-xs font-semibold text-slate-500">
          Total: {filteredRoster.length} Siswa
        </span>
      </div>

      {/* Roster Table */}
      {isLoadingRoster ? (
        <LoadingSpinner text="Memuat daftar kehadiran siswa..." />
      ) : filteredRoster.length === 0 ? (
        <div className="text-center py-10 bg-white rounded-2xl border border-slate-200 text-xs text-slate-500">
          Tidak ada data siswa yang cocok pada sesi ini.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">No</th>
                  <th className="py-3 px-4">NIS</th>
                  <th className="py-3 px-4">Nama Siswa</th>
                  <th className="py-3 px-4">Waktu Check-In</th>
                  <th className="py-3 px-4">Status Presensi</th>
                  <th className="py-3 px-4">Keterangan / Catatan</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredRoster.map((item, idx) => (
                  <tr key={item.student_id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-medium text-slate-400">{idx + 1}</td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900">{item.nis}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{item.nama}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                      {item.waktu ? new Date(item.waktu).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'}
                    </td>
                    <td className="py-3 px-4">{getStatusBadge(item.status)}</td>
                    <td className="py-3 px-4 text-slate-500 italic max-w-xs truncate">
                      {item.keterangan || '-'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenEditStatus(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Ubah Status</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Ubah Status Absensi Siswa */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={`Ubah Status Presensi: ${selectedStudentRoster?.nama || ''}`}
      >
        {editError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{editError}</span>
          </div>
        )}

        <form onSubmit={handleSubmitEditStatus} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Pilih Status Kehadiran <span className="text-rose-500">*</span>
            </label>
            <select
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value as AttendanceStatus)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white font-semibold focus:ring-2 focus:ring-indigo-500"
            >
              <option value="HADIR">HADIR</option>
              <option value="SAKIT">SAKIT</option>
              <option value="IZIN">IZIN</option>
              <option value="ALPA">ALPA (Tanpa Keterangan)</option>
              <option value="DISPENSASI">DISPENSASI (Tugas Sekolah/Lomba)</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Catatan / Keterangan Tambahan
            </label>
            <textarea
              rows={3}
              value={editRemarks}
              onChange={(e) => setEditRemarks(e.target.value)}
              placeholder="Contoh: Ada surat dokter dari RS / Mengikuti lomba olimpiade"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmittingEdit}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs"
            >
              {isSubmittingEdit ? 'Menyimpan...' : 'Simpan Status'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
