import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { ClassItem } from '../../types';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import {
  QrCode,
  Key,
  BookOpen,
  Calendar,
  Clock,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Copy,
  Users,
} from 'lucide-react';

interface GuruOpenSessionProps {
  onSessionOpened: (sessionId: string) => void;
}

export const GuruOpenSession: React.FC<GuruOpenSessionProps> = ({ onSessionOpened }) => {
  const { user } = useAuth();
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Form states
  const [selectedClassId, setSelectedClassId] = useState('');
  const [namaSesi, setNamaSesi] = useState('');
  const [tanggal, setTanggal] = useState(new Date().toISOString().split('T')[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Opened session result state
  const [createdSession, setCreatedSession] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchClasses = async () => {
      setIsLoading(true);
      const res = await api.get('/api/classes');
      if (res.success && res.data) {
        setClasses(res.data);
        if (res.data.length > 0) {
          setSelectedClassId(res.data[0].id);
        }
      }
      setIsLoading(false);
    };
    fetchClasses();
  }, []);

  const handleOpenSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!selectedClassId || !namaSesi || !tanggal) {
      setErrorMsg('Kelas, nama sesi, dan tanggal wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    const res = await api.post('/api/attendance/sessions', {
      class_id: selectedClassId,
      nama_sesi: namaSesi,
      tanggal,
    });
    setIsSubmitting(false);

    if (res.success && res.data) {
      setCreatedSession(res.data);
    } else {
      setErrorMsg(res.error || 'Gagal membuka sesi absensi.');
    }
  };

  const copyCode = () => {
    if (!createdSession) return;
    navigator.clipboard.writeText(createdSession.kode_absensi);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) {
    return <LoadingSpinner text="Menyiapkan data kelas..." />;
  }

  // When session is created and active
  if (createdSession) {
    return (
      <div className="max-w-2xl mx-auto space-y-6 animate-fadeIn">
        <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-6 sm:p-8 text-center space-y-4">
          <div className="w-16 h-16 bg-emerald-600 text-white rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-emerald-600/20">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
              Sesi Absensi Aktif
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900 mt-2">
              {createdSession.nama_sesi}
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Tanggal: {createdSession.tanggal} &bull; ID Sesi: {createdSession.id}
            </p>
          </div>

          {/* Big Code Card for Projector / Board */}
          <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-xl max-w-md mx-auto">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
              Kode Presensi Siswa
            </p>
            <div className="text-4xl sm:text-5xl font-mono font-extrabold tracking-widest text-indigo-300 my-3">
              {createdSession.kode_absensi}
            </div>
            <p className="text-xs text-slate-300 mb-4">
              Instruksikan siswa untuk memasukkan kode di atas pada menu <strong>Input Absensi</strong> mereka.
            </p>
            <button
              type="button"
              onClick={copyCode}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copied ? 'Kode Tersalin!' : 'Salin Kode'}</span>
            </button>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row justify-center gap-3">
            <button
              type="button"
              onClick={() => onSessionOpened(createdSession.id)}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
            >
              <span>Pantau Kehadiran Siswa Real-Time</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setCreatedSession(null);
                setNamaSesi('');
              }}
              className="px-5 py-3 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm rounded-xl border border-slate-200"
            >
              Buka Sesi Lainnya
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">
          Buka Sesi Absensi Kelas
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Sistem akan men-generate kode presensi unik 6-karakter untuk dimasukkan oleh siswa di kelas.
        </p>
      </div>

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm">
        {errorMsg && (
          <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        {classes.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500">
            Belum ada kelas yang terdaftar. Minta Administrator untuk membuat kelas terlebih dahulu.
          </div>
        ) : (
          <form onSubmit={handleOpenSession} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Pilih Kelas <span className="text-rose-500">*</span>
              </label>
              <select
                required
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nama_kelas} ({c.tingkat} {c.jurusan})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Pertemuan / Mata Pelajaran <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={namaSesi}
                onChange={(e) => setNamaSesi(e.target.value)}
                placeholder="Contoh: Matematika Wajib - Pertemuan 3"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tanggal Sesi <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="p-4 bg-indigo-50/70 rounded-2xl border border-indigo-100 flex items-start space-x-3 text-xs text-indigo-900">
              <Key className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">Kode Presensi Otomatis</p>
                <p className="text-indigo-700 mt-0.5">
                  Kode acak unik 6-karakter akan digenerate begitu Anda menekan tombol di bawah.
                </p>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/20 text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></div>
                  <span>Membuka Sesi...</span>
                </>
              ) : (
                <>
                  <QrCode className="w-4 h-4" />
                  <span>Buka Sesi Presensi Sekarang</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
