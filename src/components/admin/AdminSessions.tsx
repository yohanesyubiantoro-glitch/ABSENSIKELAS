import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { AttendanceSession } from '../../types';
import { EmptyState } from '../ui/EmptyState';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import {
  CalendarCheck,
  Search,
  Key,
  Users,
  CheckCircle2,
  Clock,
  ExternalLink,
  BookOpen,
} from 'lucide-react';

export const AdminSessions: React.FC = () => {
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const fetchSessions = async () => {
    setIsLoading(true);
    let url = '/api/attendance/sessions';
    if (statusFilter) url += `?status=${statusFilter}`;

    const res = await api.get(url);
    if (res.success && res.data) {
      setSessions(res.data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchSessions();
  }, [statusFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">
            Pemantauan Sesi Absensi
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Semua sesi presensi kelas yang dibuka oleh guru secara real-time.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchSessions}
          className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 shadow-xs transition-colors"
        >
          Segarkan Sesi
        </button>
      </div>

      {/* Filter */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">Filter Status Sesi:</span>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">Semua Status</option>
          <option value="OPEN">Sedang Dibuka (OPEN)</option>
          <option value="CLOSED">Sudah Ditutup (CLOSED)</option>
        </select>
      </div>

      {/* Sessions List */}
      {isLoading ? (
        <LoadingSpinner text="Memuat riwayat sesi absensi..." />
      ) : sessions.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck className="w-8 h-8 text-indigo-500" />}
          title="Belum Ada Sesi Absensi"
          description="Sesi absensi akan tercatat di sini ketika Guru membuka sesi presensi di kelas."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {sessions.map((ses) => (
            <div
              key={ses.id}
              className={`bg-white rounded-2xl p-5 border shadow-xs transition-all flex flex-col justify-between ${
                ses.status === 'OPEN'
                  ? 'border-emerald-300 ring-2 ring-emerald-500/10'
                  : 'border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200">
                    {ses.id}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      ses.status === 'OPEN'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 animate-pulse'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                  >
                    {ses.status === 'OPEN' ? (
                      <>
                        <Clock className="w-3 h-3 text-emerald-600" />
                        <span>DIBUKA</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-slate-400" />
                        <span>DITUTUP</span>
                      </>
                    )}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900">{ses.nama_sesi}</h3>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-indigo-600 font-medium">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{ses.nama_kelas}</span>
                </div>

                {ses.status === 'OPEN' && (
                  <div className="mt-4 p-3 bg-indigo-50/80 rounded-xl border border-indigo-100 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-indigo-600 font-semibold uppercase tracking-wider">
                        Kode Absensi Siswa
                      </p>
                      <p className="text-lg font-mono font-extrabold text-indigo-900 tracking-wider">
                        {ses.kode_absensi}
                      </p>
                    </div>
                    <Key className="w-5 h-5 text-indigo-400" />
                  </div>
                )}

                <div className="mt-4 pt-3 border-t border-slate-100 text-xs space-y-1 text-slate-600">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Guru Pengajar:</span>
                    <span className="font-semibold text-slate-800 truncate max-w-[150px]">
                      {ses.nama_guru}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Tanggal:</span>
                    <span>{ses.tanggal}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Total Hadir:</span>
                    <span className="font-bold text-emerald-600">{ses.total_hadir || 0} Siswa</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-400 text-right">
                Dibuat: {new Date(ses.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
