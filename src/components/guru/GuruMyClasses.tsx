import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { ClassItem } from '../../types';
import { Modal } from '../ui/Modal';
import { EmptyState } from '../ui/EmptyState';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { Layers, Users, QrCode, BookOpen, GraduationCap } from 'lucide-react';

interface GuruMyClassesProps {
  onStartSessionForClass?: (classId: string) => void;
}

export const GuruMyClasses: React.FC<GuruMyClassesProps> = ({ onStartSessionForClass }) => {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState<ClassItem | null>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchClasses = async () => {
    setIsLoading(true);
    const res = await api.get('/api/classes');
    if (res.success && res.data) {
      setClasses(res.data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchClasses();
  }, []);

  const handleViewStudents = async (c: ClassItem) => {
    setSelectedClass(c);
    setIsModalOpen(true);
    setIsLoadingStudents(true);
    const res = await api.get(`/api/students?class_id=${c.id}`);
    if (res.success && res.data) {
      setStudents(res.data);
    }
    setIsLoadingStudents(false);
  };

  if (isLoading) {
    return <LoadingSpinner text="Memuat rombongan belajar..." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">
          Daftar Rombongan Belajar
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Kelas dan data siswa yang terdaftar di sekolah.
        </p>
      </div>

      {classes.length === 0 ? (
        <EmptyState
          icon={<Layers className="w-8 h-8 text-indigo-500" />}
          title="Belum Ada Rombel Kelas"
          description="Administrator belum menambahkan rombongan belajar kelas."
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
                    <span className="font-semibold text-slate-800 truncate max-w-[150px]">
                      {c.wali_guru_nama || 'Belum Ditentukan'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="text-slate-400">Total Terdaftar:</span>
                    <span className="font-bold text-indigo-600">{c.total_siswa || 0} Siswa</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => handleViewStudents(c)}
                  className="text-xs font-semibold text-slate-700 hover:text-indigo-600 flex items-center gap-1"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Daftar Siswa</span>
                </button>
                {onStartSessionForClass && (
                  <button
                    type="button"
                    onClick={() => onStartSessionForClass(c.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Buka Absen</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Siswa di Kelas */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={`Daftar Siswa: ${selectedClass?.nama_kelas || ''}`}
        maxWidth="xl"
      >
        {isLoadingStudents ? (
          <LoadingSpinner text="Memuat daftar siswa..." />
        ) : students.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500">
            Belum ada siswa yang terdaftar di kelas ini.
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
                  <th className="py-2.5 px-3">No. Kontak</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((s, idx) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-medium text-slate-400">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">{s.nis}</td>
                    <td className="py-2.5 px-3 font-medium text-slate-900">{s.nama_lengkap}</td>
                    <td className="py-2.5 px-3">{s.jenis_kelamin}</td>
                    <td className="py-2.5 px-3 text-slate-500">{s.nomor_hp || s.email || '-'}</td>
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
