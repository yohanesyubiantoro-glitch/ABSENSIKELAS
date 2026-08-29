import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { ClassItem, Teacher } from '../../types';
import { Modal } from '../ui/Modal';
import { EmptyState } from '../ui/EmptyState';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import {
  BookOpen,
  Plus,
  Search,
  Edit2,
  Trash2,
  Users,
  AlertCircle,
  GraduationCap,
} from 'lucide-react';

export const AdminClasses: React.FC = () => {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [tingkatFilter, setTingkatFilter] = useState('');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isStudentsModalOpen, setIsStudentsModalOpen] = useState(false);
  const [selectedClass, setSelectedClass] = useState<ClassItem | null>(null);
  const [enrolledStudents, setEnrolledStudents] = useState<any[]>([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    nama_kelas: '',
    tingkat: 'X',
    jurusan: 'IPA',
    wali_guru_id: '',
  });
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchClasses = async () => {
    setIsLoading(true);
    let url = '/api/classes';
    const params = new URLSearchParams();
    if (searchQuery) params.append('search', searchQuery);
    if (tingkatFilter) params.append('tingkat', tingkatFilter);
    if (params.toString()) url += `?${params.toString()}`;

    const [resClasses, resTeachers] = await Promise.all([
      api.get(url),
      api.get('/api/teachers'),
    ]);

    if (resClasses.success && resClasses.data) {
      setClasses(resClasses.data);
    }
    if (resTeachers.success && resTeachers.data) {
      setTeachers(resTeachers.data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchClasses();
  }, [searchQuery, tingkatFilter]);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formData.nama_kelas || !formData.tingkat || !formData.jurusan) {
      setFormError('Nama kelas, tingkat, dan jurusan wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    const res = await api.post('/api/classes', formData);
    setIsSubmitting(false);

    if (res.success) {
      setIsAddModalOpen(false);
      setFormData({
        nama_kelas: '',
        tingkat: 'X',
        jurusan: 'IPA',
        wali_guru_id: '',
      });
      fetchClasses();
    } else {
      setFormError(res.error || 'Gagal menambahkan kelas.');
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass) return;
    setFormError('');

    setIsSubmitting(true);
    const res = await api.put(`/api/classes/${selectedClass.id}`, formData);
    setIsSubmitting(false);

    if (res.success) {
      setIsEditModalOpen(false);
      setSelectedClass(null);
      fetchClasses();
    } else {
      setFormError(res.error || 'Gagal memperbarui data kelas.');
    }
  };

  const handleDeleteClass = async (c: ClassItem) => {
    const confirm = window.confirm(
      `Hapus kelas "${c.nama_kelas}"? Peringatan: jika ada siswa di kelas ini, hapus atau pindahkan siswa terlebih dahulu.`
    );
    if (!confirm) return;

    const res = await api.delete(`/api/classes/${c.id}`);
    if (res.success) {
      fetchClasses();
    } else {
      alert(res.error || 'Gagal menghapus kelas.');
    }
  };

  const handleViewStudents = async (c: ClassItem) => {
    setSelectedClass(c);
    setIsStudentsModalOpen(true);
    setIsLoadingStudents(true);

    const res = await api.get(`/api/students?class_id=${c.id}`);
    if (res.success && res.data) {
      setEnrolledStudents(res.data);
    } else {
      setEnrolledStudents([]);
    }
    setIsLoadingStudents(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">
            Kelola Data Kelas
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manajemen rombongan belajar (rombel) dan penugasan wali kelas.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormData({
              nama_kelas: '',
              tingkat: 'X',
              jurusan: 'IPA',
              wali_guru_id: teachers[0]?.id || '',
            });
            setFormError('');
            setIsAddModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Kelas Baru</span>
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
            placeholder="Cari nama kelas atau jurusan..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <select
          value={tingkatFilter}
          onChange={(e) => setTingkatFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">Semua Tingkat</option>
          <option value="X">Kelas X (10)</option>
          <option value="XI">Kelas XI (11)</option>
          <option value="XII">Kelas XII (12)</option>
        </select>
      </div>

      {/* Classes Content */}
      {isLoading ? (
        <LoadingSpinner text="Memuat data rombel kelas..." />
      ) : classes.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-8 h-8 text-indigo-500" />}
          title="Belum Ada Data Kelas"
          description="Tambahkan rombel kelas agar siswa dapat mendaftar dan memilih kelas saat registrasi."
          actionText="+ Tambah Kelas Pertama"
          onAction={() => {
            setFormData({
              nama_kelas: '',
              tingkat: 'X',
              jurusan: 'IPA',
              wali_guru_id: teachers[0]?.id || '',
            });
            setIsAddModalOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {classes.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200">
                    {c.id}
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                    Tingkat {c.tingkat}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900">{c.nama_kelas}</h3>
                <p className="text-xs text-slate-500 mt-0.5">Jurusan: {c.jurusan}</p>

                <div className="mt-4 pt-3 border-t border-slate-100 text-xs space-y-1.5">
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="text-slate-400">Wali Kelas:</span>
                    <span className="font-semibold text-slate-800 text-right truncate max-w-[150px]">
                      {c.wali_guru_nama || 'Belum Ditentukan'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="text-slate-400">Jumlah Siswa:</span>
                    <button
                      type="button"
                      onClick={() => handleViewStudents(c)}
                      className="font-bold text-indigo-600 hover:text-indigo-700 underline flex items-center gap-1"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>{c.total_siswa || 0} Siswa</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => handleViewStudents(c)}
                  className="text-xs font-medium text-slate-600 hover:text-indigo-600 flex items-center gap-1"
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Daftar Siswa</span>
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedClass(c);
                      setFormData({
                        nama_kelas: c.nama_kelas,
                        tingkat: c.tingkat,
                        jurusan: c.jurusan,
                        wali_guru_id: c.wali_guru_id || '',
                      });
                      setFormError('');
                      setIsEditModalOpen(true);
                    }}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                    title="Edit Kelas"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteClass(c)}
                    className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Hapus Kelas"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Tambah Kelas */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Tambah Kelas Baru"
      >
        {formError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Kelas <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.nama_kelas}
              onChange={(e) => setFormData({ ...formData, nama_kelas: e.target.value })}
              placeholder="Contoh: X IPA 1, XI TKJ 2, XII MIPA"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tingkat <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.tingkat}
                onChange={(e) => setFormData({ ...formData, tingkat: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-500"
              >
                <option value="X">Kelas X (10)</option>
                <option value="XI">Kelas XI (11)</option>
                <option value="XII">Kelas XII (12)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jurusan / Program <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.jurusan}
                onChange={(e) => setFormData({ ...formData, jurusan: e.target.value })}
                placeholder="IPA / IPS / TKJ / RPL"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Wali Kelas (Guru)
            </label>
            <select
              value={formData.wali_guru_id}
              onChange={(e) => setFormData({ ...formData, wali_guru_id: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">-- Pilih Wali Kelas (Opsional) --</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nama_lengkap} (NIP: {t.nip})
                </option>
              ))}
            </select>
            {teachers.length === 0 && (
              <p className="text-[11px] text-amber-600 mt-1">
                * Belum ada data guru. Tambahkan guru terlebih dahulu jika ingin menugaskan wali kelas.
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs"
            >
              {isSubmitting ? 'Menyimpan...' : 'Simpan Kelas'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Edit Kelas */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={`Edit Kelas: ${selectedClass?.nama_kelas || ''}`}
      >
        {formError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Kelas <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.nama_kelas}
              onChange={(e) => setFormData({ ...formData, nama_kelas: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tingkat <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.tingkat}
                onChange={(e) => setFormData({ ...formData, tingkat: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-500"
              >
                <option value="X">Kelas X (10)</option>
                <option value="XI">Kelas XI (11)</option>
                <option value="XII">Kelas XII (12)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jurusan <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.jurusan}
                onChange={(e) => setFormData({ ...formData, jurusan: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Wali Kelas
            </label>
            <select
              value={formData.wali_guru_id}
              onChange={(e) => setFormData({ ...formData, wali_guru_id: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">-- Pilih Wali Kelas (Opsional) --</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nama_lengkap} (NIP: {t.nip})
                </option>
              ))}
            </select>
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
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs"
            >
              {isSubmitting ? 'Memperbarui...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Siswa di Kelas */}
      <Modal
        isOpen={isStudentsModalOpen}
        onClose={() => setIsStudentsModalOpen(false)}
        title={`Daftar Siswa: ${selectedClass?.nama_kelas || ''}`}
        maxWidth="xl"
      >
        {isLoadingStudents ? (
          <LoadingSpinner text="Memuat daftar siswa..." />
        ) : enrolledStudents.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500">
            Belum ada siswa yang terdaftar pada kelas ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                  <th className="py-2.5 px-3">No</th>
                  <th className="py-2.5 px-3">NIS</th>
                  <th className="py-2.5 px-3">Nama Lengkap</th>
                  <th className="py-2.5 px-3">L/P</th>
                  <th className="py-2.5 px-3">Username</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enrolledStudents.map((s, idx) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-medium text-slate-400">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">{s.nis}</td>
                    <td className="py-2.5 px-3 font-medium text-slate-900">{s.nama_lengkap}</td>
                    <td className="py-2.5 px-3">{s.jenis_kelamin}</td>
                    <td className="py-2.5 px-3 font-mono text-indigo-600">{s.username}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
};
