import { Router } from 'express';
import { db } from '../lib/googleSheets.js';
import { authenticate, authorizeRole, AuthenticatedRequest, comparePassword } from '../lib/auth.js';
import { createAuditLog } from '../lib/audit.js';

export const adminRouter = Router();

// GET /api/admin/diagnostics - Sheet status and details
adminRouter.get('/diagnostics', authenticate, authorizeRole('admin'), async (req, res) => {
  try {
    const creds = db.getGoogleCredentialsStatus();
    const counts: Record<string, number> = {};

    const [users, students, teachers, classes, sessions, attendances, logs] = await Promise.all([
      db.getRows('USERS'),
      db.getRows('STUDENTS'),
      db.getRows('TEACHERS'),
      db.getRows('CLASSES'),
      db.getRows('ATTENDANCE_SESSIONS'),
      db.getRows('ATTENDANCE'),
      db.getRows('AUDIT_LOGS'),
    ]);

    counts.USERS = users.length;
    counts.STUDENTS = students.length;
    counts.TEACHERS = teachers.length;
    counts.CLASSES = classes.length;
    counts.ATTENDANCE_SESSIONS = sessions.length;
    counts.ATTENDANCE = attendances.length;
    counts.AUDIT_LOGS = logs.length;

    res.json({
      success: true,
      data: {
        credentials: creds,
        counts,
        activeDriver: creds.activeDriver,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/admin/sync-sheets - Re-initialize database headers
adminRouter.post('/sync-sheets', authenticate, authorizeRole('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const result = await db.initializeDatabase();
    await createAuditLog({
      userId: req.user!.userId,
      action: 'SYNC_DATABASE_HEADERS',
      target: 'GOOGLE_SHEETS',
      description: 'Admin melakukan sinkronisasi struktur header Google Sheets',
      req,
    });
    res.json({ success: true, message: result.message, data: result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/admin/reset-database - Danger Zone: Reset all data to 0
adminRouter.post('/reset-database', authenticate, authorizeRole('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const userPayload = req.user!;
    const { admin_password, confirmation_text } = req.body;

    if (confirmation_text !== 'RESET DATABASE ABSENSI') {
      return res.status(400).json({
        success: false,
        error: 'Teks konfirmasi salah. Harap ketik "RESET DATABASE ABSENSI" persis sama untuk melanjutkan.',
      });
    }

    if (!admin_password) {
      return res.status(400).json({
        success: false,
        error: 'Password administrator wajib dimasukkan untuk otorisasi tindakan berbahaya ini.',
      });
    }

    // Verify admin password
    const users = await db.getRows('USERS');
    const adminUser = users.find((u: any) => u.id === userPayload.userId);
    if (!adminUser) {
      return res.status(403).json({ success: false, error: 'User admin tidak valid.' });
    }

    const isMatch = await comparePassword(admin_password, adminUser.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Password administrator salah. Tindakan reset dibatalkan.' });
    }

    // Reset all data rows (Row 1 headers preserved)
    await db.resetAllData();

    // Re-insert the current admin user so the admin is not locked out
    await db.insertRow('USERS', adminUser);

    await createAuditLog({
      userId: adminUser.id,
      action: 'DATABASE_RESET',
      target: 'ALL_SHEETS',
      targetId: 'ALL',
      description: `Administrator '${adminUser.username}' melakukan RESET TOTAL database. Seluruh data guru, siswa, kelas, sesi, dan absensi dikembalikan ke 0.`,
      req,
    });

    res.json({
      success: true,
      message: 'Database berhasil di-reset. Semua data transaksi kembali ke 0. Akun Administrator Anda tetap aktif.',
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});
