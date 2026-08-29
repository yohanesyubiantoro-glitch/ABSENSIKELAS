import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { AuditLog } from '../../types';
import { EmptyState } from '../ui/EmptyState';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { History, Search, Shield, Filter, Clock } from 'lucide-react';

export const AdminAuditLogs: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('');

  const fetchLogs = async () => {
    setIsLoading(true);
    let url = '/api/audit-logs';
    const params = new URLSearchParams();
    if (searchQuery) params.append('search', searchQuery);
    if (actionFilter) params.append('action', actionFilter);
    if (params.toString()) url += `?${params.toString()}`;

    const res = await api.get(url);
    if (res.success && res.data) {
      setLogs(res.data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchLogs();
  }, [searchQuery, actionFilter]);

  const getActionBadgeColor = (action: string) => {
    if (action.includes('CREATE') || action.includes('INIT')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (action.includes('UPDATE') || action.includes('STATUS')) return 'bg-sky-50 text-sky-700 border-sky-200';
    if (action.includes('DELETE') || action.includes('RESET')) return 'bg-rose-50 text-rose-700 border-rose-200';
    return 'bg-indigo-50 text-indigo-700 border-indigo-200';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">
            Audit Trail & Log Aktivitas
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Rekam jejak setiap perubahan data sistem, otorisasi, dan aksi pengguna.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchLogs}
          className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 shadow-xs transition-colors"
        >
          Segarkan Log
        </button>
      </div>

      {/* Filter */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari user, aksi, atau deskripsi log..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">Semua Jenis Aksi</option>
          <option value="LOGIN">LOGIN</option>
          <option value="LOGOUT">LOGOUT</option>
          <option value="CHECK_IN">CHECK_IN (Absensi)</option>
          <option value="OPEN_SESSION">OPEN_SESSION</option>
          <option value="CLOSE_SESSION">CLOSE_SESSION</option>
          <option value="DATABASE_RESET">DATABASE_RESET</option>
        </select>
      </div>

      {/* Logs Table */}
      {isLoading ? (
        <LoadingSpinner text="Memuat riwayat audit logs..." />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={<History className="w-8 h-8 text-indigo-500" />}
          title="Belum Ada Log Aktivitas"
          description="Aktivitas pengguna seperti login, pembukaan sesi absensi, dan check-in siswa akan dicatat di sini secara otomatis."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Waktu</th>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Aksi</th>
                  <th className="py-3 px-4">Target</th>
                  <th className="py-3 px-4">Deskripsi</th>
                  <th className="py-3 px-4">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {logs.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap font-mono text-[11px]">
                      {new Date(l.timestamp).toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      <span className="block">{l.username || l.user_id}</span>
                      <span className="text-[10px] text-slate-400 font-mono uppercase">{l.role}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${getActionBadgeColor(
                          l.action
                        )}`}
                      >
                        {l.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 text-[11px]">
                      {l.target} {l.target_id ? `(${l.target_id})` : ''}
                    </td>
                    <td className="py-3 px-4 text-slate-700 max-w-xs">{l.description}</td>
                    <td className="py-3 px-4 font-mono text-slate-400 text-[11px]">
                      {l.ip_address || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
