import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { RecapRow, ClassItem } from '../../types';
import { exportToCSV, exportToExcel, exportToPDF } from '../../lib/exportUtils';
import { EmptyState } from '../ui/EmptyState';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import {
  FileSpreadsheet,
  Download,
  FileText,
  Search,
  Filter,
  RefreshCw,
  BarChart3,
} from 'lucide-react';

export const AdminReports: React.FC = () => {
  const [recapData, setRecapData] = useState<RecapRow[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [selectedClass, setSelectedClass] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchStudent, setSearchStudent] = useState('');

  const fetchData = async () => {
    setIsLoading(true);
    let url = '/api/reports/attendance';
    const params = new URLSearchParams();
    if (selectedClass) params.append('class_id', selectedClass);
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    if (params.toString()) url += `?${params.toString()}`;

    const [resReports, resClasses] = await Promise.all([
      api.get(url),
      api.get('/api/classes'),
    ]);

    if (resReports.success && resReports.data) {
      setRecapData(resReports.data.recap || []);
    }
    if (resClasses.success && resClasses.data) {
      setClasses(resClasses.data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [selectedClass, startDate, endDate]);

  const filteredRecap = recapData.filter((item) => {
    if (!searchStudent) return true;
    const q = searchStudent.toLowerCase();
    return (
      item.nama.toLowerCase().includes(q) ||
      item.nis.toLowerCase().includes(q) ||
      item.nama_kelas.toLowerCase().includes(q)
    );
  });

  const getAttendanceBadgeColor = (persentase: number) => {
    if (persentase >= 85) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (persentase >= 70) return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-rose-50 text-rose-700 border-rose-200';
  };

  return (
    <div className="space-y-6">
      {/* Header & Export Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">
            Rekap & Laporan Kehadiran
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Laporan agregat presensi siswa dengan formula persentase kehadiran standar.
          </p>
        </div>

        {/* Export Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportToCSV(filteredRecap, `rekap-absensi-${selectedClass || 'semua'}.csv`)}
            disabled={filteredRecap.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 shadow-xs transition-colors disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => exportToExcel(filteredRecap, `rekap-absensi-${selectedClass || 'semua'}.xlsx`)}
            disabled={filteredRecap.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-colors disabled:opacity-50"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Ekspor Excel (.xlsx)</span>
          </button>
          <button
            type="button"
            onClick={() => exportToPDF(filteredRecap, 'Laporan Rekap Absensi Siswa Terpadu')}
            disabled={filteredRecap.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl shadow-xs transition-colors disabled:opacity-50"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Cetak PDF</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Pilih Kelas</label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Semua Rombel Kelas</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nama_kelas}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Dari Tanggal</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Sampai Tanggal</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Cari Siswa</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchStudent}
                onChange={(e) => setSearchStudent(e.target.value)}
                placeholder="Nama / NIS..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        {(selectedClass || startDate || endDate || searchStudent) && (
          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => {
                setSelectedClass('');
                setStartDate('');
                setEndDate('');
                setSearchStudent('');
              }}
              className="text-xs text-indigo-600 hover:text-indigo-700 font-semibold"
            >
              Reset Semua Filter
            </button>
          </div>
        )}
      </div>

      {/* Recap Table */}
      {isLoading ? (
        <LoadingSpinner text="Menghitung rekap persentase absensi..." />
      ) : filteredRecap.length === 0 ? (
        <EmptyState
          icon={<FileSpreadsheet className="w-8 h-8 text-indigo-500" />}
          title="Tidak Ada Rekap Data"
          description="Belum ada data kehadiran siswa yang cocok dengan filter yang dipilih."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">No</th>
                  <th className="py-3 px-4">NIS</th>
                  <th className="py-3 px-4">Nama Siswa</th>
                  <th className="py-3 px-4">Kelas</th>
                  <th className="py-3 px-3 text-center bg-emerald-50/40 text-emerald-800">Hadir</th>
                  <th className="py-3 px-3 text-center bg-amber-50/40 text-amber-800">Sakit</th>
                  <th className="py-3 px-3 text-center bg-sky-50/40 text-sky-800">Izin</th>
                  <th className="py-3 px-3 text-center bg-rose-50/40 text-rose-800">Alpa</th>
                  <th className="py-3 px-3 text-center bg-indigo-50/40 text-indigo-800">Disp.</th>
                  <th className="py-3 px-3 text-center">Total</th>
                  <th className="py-3 px-4 text-right">% Kehadiran</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredRecap.map((row, idx) => (
                  <tr key={row.student_id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-medium text-slate-400">{idx + 1}</td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900">{row.nis}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{row.nama}</td>
                    <td className="py-3 px-4 font-medium text-slate-600">{row.nama_kelas}</td>
                    <td className="py-3 px-3 text-center font-bold text-emerald-600 bg-emerald-50/20">
                      {row.hadir}
                    </td>
                    <td className="py-3 px-3 text-center font-semibold text-amber-600 bg-amber-50/20">
                      {row.sakit}
                    </td>
                    <td className="py-3 px-3 text-center font-semibold text-sky-600 bg-sky-50/20">
                      {row.izin}
                    </td>
                    <td className="py-3 px-3 text-center font-semibold text-rose-600 bg-rose-50/20">
                      {row.alpa}
                    </td>
                    <td className="py-3 px-3 text-center font-semibold text-indigo-600 bg-indigo-50/20">
                      {row.dispensasi}
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-slate-800">
                      {row.total_pertemuan}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold border ${getAttendanceBadgeColor(
                          row.persentase_kehadiran
                        )}`}
                      >
                        {row.persentase_kehadiran}%
                      </span>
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
