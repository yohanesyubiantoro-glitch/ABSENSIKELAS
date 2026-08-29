export type UserRole = 'admin' | 'guru' | 'siswa';
export type UserStatus = 'active' | 'inactive';
export type AttendanceStatus = 'HADIR' | 'SAKIT' | 'IZIN' | 'ALPA' | 'DISPENSASI';
export type SessionStatus = 'OPEN' | 'CLOSED';
export type Gender = 'L' | 'P';

export interface User {
  id: string; // USR-000001
  username: string;
  email: string;
  password_hash: string;
  role: UserRole;
  status: UserStatus;
  created_at: string;
  updated_at: string;
}

export interface Student {
  id: string; // STD-000001
  user_id: string;
  nis: string;
  nama_lengkap: string;
  jenis_kelamin: Gender;
  kelas_id: string;
  email: string;
  nomor_hp: string;
  status: UserStatus;
  created_at: string;
  updated_at: string;
  // joined fields for convenience in UI
  nama_kelas?: string;
  username?: string;
}

export interface Teacher {
  id: string; // TCH-000001
  user_id: string;
  nip: string;
  nama_lengkap: string;
  email: string;
  nomor_hp: string;
  status: UserStatus;
  created_at: string;
  updated_at: string;
  username?: string;
}

export interface ClassItem {
  id: string; // CLS-000001
  nama_kelas: string;
  tingkat: string;
  jurusan: string;
  tahun_pelajaran: string;
  wali_guru_id: string;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
  // joined field
  nama_wali_guru?: string;
  total_siswa?: number;
}

export interface AttendanceSession {
  id: string; // SES-000001
  class_id: string;
  teacher_id: string;
  tanggal: string; // YYYY-MM-DD
  jam_mulai: string; // HH:mm
  jam_selesai: string; // HH:mm
  kode_absensi: string; // e.g. AB-7K92X
  status: SessionStatus;
  created_at: string;
  closed_at: string;
  // joined fields
  nama_kelas?: string;
  nama_guru?: string;
  total_hadir?: number;
  total_siswa_kelas?: number;
}

export interface Attendance {
  id: string; // ATT-000001
  session_id: string;
  student_id: string;
  class_id: string;
  teacher_id: string;
  tanggal: string;
  jam: string;
  status: AttendanceStatus;
  keterangan: string;
  created_at: string;
  updated_at: string;
  // joined fields
  nama_siswa?: string;
  nis?: string;
  nama_kelas?: string;
  nama_guru?: string;
}

export interface SettingItem {
  key: string;
  value: string;
  description: string;
  updated_at: string;
}

export interface AuditLog {
  id: string; // LOG-000001
  user_id: string;
  action: string;
  target: string;
  target_id: string;
  description: string;
  timestamp: string;
  ip_hash: string;
  // joined
  username?: string;
  role?: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface RecapRow {
  student_id: string;
  nama: string;
  nis: string;
  nama_kelas: string;
  hadir: number;
  sakit: number;
  izin: number;
  alpa: number;
  dispensasi: number;
  total_pertemuan: number;
  persentase_kehadiran: number;
}

export interface DashboardStats {
  total_guru: number;
  total_siswa: number;
  total_kelas: number;
  total_absensi: number;
  total_sesi: number;
  hadir_hari_ini: number;
  sakit_hari_ini: number;
  izin_hari_ini: number;
  alpa_hari_ini: number;
}
