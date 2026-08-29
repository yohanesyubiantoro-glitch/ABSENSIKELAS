# Web Absensi Kelas (Google Sheets Database)

Aplikasi Web Absensi Kelas yang modern, responsif, aman, dan siap di-deploy. Menggunakan **Google Sheets API** sebagai database melalui **Google Service Account** di sisi server (backend), tanpa pernah mengekspos kredensial rahasia ke frontend.

---

## 🌟 Fitur Utama

- **DATA DIMULAI DARI 0**: Tidak ada dummy data, data palsu, atau akun coba-coba bawaan. Sistem siap digunakan langsung dari kondisi bersih.
- **3 Level Hak Akses (Role-Based Access Control)**:
  1. **Admin**: Mengelola Guru, Siswa, Kelas, pemantauan Sesi Absensi, Rekap & Laporan Kehadiran, Audit Log, dan Diagnostik Database.
  2. **Guru**: Membuka sesi absensi dengan kode unik 6 karakter, mengelola kehadiran real-time, verifikasi status (Hadir, Sakit, Izin, Alpa, Dispensasi), catatan kehadiran, dan rekap kelas.
  3. **Siswa**: Registrasi mandiri akun siswa (terhubung ke NIS & Kelas), input absensi mandiri dengan kode unik, pantau persentase kehadiran, dan lihat riwayat absensi pribadi.
- **Formula Persentase Kehadiran Terstandar**:
  $$\text{Persentase Kehadiran (\%)} = \frac{\text{Hadir} + \text{Dispensasi}}{\text{Total Pertemuan}} \times 100$$
  *(Jika total pertemuan = 0, persentase otomatis 0%)*
- **Ekspor Laporan**:
  - Unduh **CSV**
  - Unduh **Excel (.xlsx)** dengan styling sheet
  - Cetak **PDF** siap cetak dengan tabel auto-format
- **Keamanan Tingkat Tinggi**:
  - Hashing password dengan `bcryptjs` (salt rounds 10)
  - Autentikasi sesi berbasis JWT token
  - Sanitasi input dan proteksi terhadap duplikasi check-in absensi
  - Kredensial Google Service Account hanya hidup di runtime server backend

---

## 📋 Struktur 8 Sheet Database (Google Sheets)

Sistem menggunakan 8 tabel/sheet di Google Spreadsheet pada Baris 1 (Header):

| Nama Sheet | Kolom Header (Baris 1) |
|---|---|
| `USERS` | `id, username, email, password_hash, role, status, created_at, updated_at` |
| `STUDENTS` | `id, user_id, nis, nama_lengkap, jenis_kelamin, kelas_id, email, nomor_hp, status, created_at, updated_at` |
| `TEACHERS` | `id, user_id, nip, nama_lengkap, email, nomor_hp, status, created_at, updated_at` |
| `CLASSES` | `id, nama_kelas, tingkat, jurusan, tahun_pelajaran, wali_guru_id, status, created_at, updated_at` |
| `ATTENDANCE_SESSIONS` | `id, class_id, teacher_id, tanggal, jam_mulai, jam_selesai, kode_absensi, status, created_at, closed_at` |
| `ATTENDANCE` | `id, session_id, student_id, class_id, teacher_id, tanggal, jam, status, keterangan, created_at, updated_at` |
| `SETTINGS` | `key, value, description, updated_at` |
| `AUDIT_LOGS` | `id, user_id, action, target, target_id, description, timestamp, ip_hash` |

> 💡 **Tips Setup Otomatis**: Anda dapat menggunakan file `code.gs` di root project untuk menginisialisasi ke-8 sheet beserta format header secara otomatis di Google Spreadsheet Anda dalam 1 klik!

---

## 🚀 Panduan Menghubungkan Google Service Account & Google Sheets

### Langkah 1: Buat Project di Google Cloud Console
1. Buka [Google Cloud Console](https://console.cloud.google.com/).
2. Buat Project baru atau pilih project yang sudah ada.

### Langkah 2: Aktifkan Google Sheets API & Google Drive API
1. Masuk ke menu **APIs & Services > Library**.
2. Cari dan aktifkan **Google Sheets API**.
3. Cari dan aktifkan **Google Drive API**.

### Langkah 3: Buat Service Account & Download Private Key
1. Buka menu **IAM & Admin > Service Accounts**.
2. Klik **Create Service Account**, isi nama akun service (misalnya `absensi-service-account`).
3. Setelah dibuat, klik pada email Service Account tersebut.
4. Buka tab **Keys > Add Key > Create New Key > JSON**.
5. Simpan file JSON yang terunduh di komputer Anda dengan aman.

### Langkah 4: Buat Google Spreadsheet Baru & Beri Akses
1. Buat Spreadsheet baru di [Google Sheets](https://sheets.google.com).
2. Klik tombol **Share (Bagikan)** di kanan atas.
3. Masukkan alamat email Service Account (contoh: `absensi-bot@project-name.iam.gserviceaccount.com`).
4. Berikan hak akses sebagai **Editor**.
5. Salin ID Spreadsheet dari URL browser:
   `https://docs.google.com/spreadsheets/d/[SALIN_ID_DISINI]/edit`

### Langkah 5: Isi Environment Variables
Salin konfigurasi dari `.env.example` ke file `.env` (atau di Settings Vercel):
```env
GOOGLE_PROJECT_ID="your-gcp-project-id"
GOOGLE_CLIENT_EMAIL="absensi-service@project.iam.gserviceaccount.com"
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQC...\n-----END PRIVATE KEY-----\n"
GOOGLE_SHEET_ID="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms"
JWT_SECRET="isi_dengan_string_acak_rahasia_anda_yang_kuat"
```

---

## 💻 Menjalankan Secara Lokal

1. Clone repositori:
   ```bash
   npm install
   ```

2. Jalankan development server:
   ```bash
   npm run dev
   ```
   Aplikasi akan berjalan di `http://localhost:3000`.

3. Setup Awal:
   - Pada saat pertama kali dibuka, sistem akan menampilkan **Setup Wizard**.
   - Masukkan nama instansi/sekolah dan buat akun **Administrator Utama**.

---

## 📦 Panduan Deployment ke Vercel

1. Push kode ke GitHub / GitLab.
2. Import project ke [Vercel Dashboard](https://vercel.com).
3. Di bagian **Environment Variables**, tambahkan:
   - `GOOGLE_PROJECT_ID`
   - `GOOGLE_CLIENT_EMAIL`
   - `GOOGLE_PRIVATE_KEY` (Pastikan format baris baru `\n` tetap utuh)
   - `GOOGLE_SHEET_ID`
   - `JWT_SECRET`
4. Klik **Deploy**.
