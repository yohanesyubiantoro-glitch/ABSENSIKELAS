import { Router } from 'express';
import { db } from '../lib/googleSheets.js';
import { hashPassword, generateToken } from '../lib/auth.js';
import { generateNextId } from '../lib/idGenerator.js';
import { createAuditLog } from '../lib/audit.js';

export const setupRouter = Router();

// Check system setup status
setupRouter.get('/status', async (req, res) => {
  try {
    const users = await db.getRows('USERS');
    const adminCount = users.filter((u: any) => u.role === 'admin' && u.status === 'active').length;
    const teachers = await db.getRows('TEACHERS');
    const students = await db.getRows('STUDENTS');
    const classes = await db.getRows('CLASSES');
    const sessions = await db.getRows('ATTENDANCE_SESSIONS');
    const attendances = await db.getRows('ATTENDANCE');

    const credsStatus = db.getGoogleCredentialsStatus();

    res.json({
      success: true,
      data: {
        isSetupCompleted: adminCount > 0,
        adminCount,
        stats: {
          users: users.length,
          teachers: teachers.length,
          students: students.length,
          classes: classes.length,
          sessions: sessions.length,
          attendances: attendances.length,
        },
        credentials: credsStatus,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Setup initial admin account (Only allowed when admin count is 0)
setupRouter.post('/init', async (req, res) => {
  try {
    const { nama_lengkap, username, email, password } = req.body;

    if (!nama_lengkap || !username || !email || !password) {
      return res.status(400).json({ success: false, error: 'Semua kolom wajib diisi (Nama Lengkap, Username, Email, Password).' });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, error: 'Password minimal 6 karakter.' });
    }

    const users = await db.getRows('USERS');
    const existingAdmin = users.find((u: any) => u.role === 'admin' && u.status === 'active');
    if (existingAdmin) {
      return res.status(400).json({
        success: false,
        error: 'Setup admin awal telah ditutup karena admin utama sudah terdaftar di sistem.',
      });
    }

    // Ensure database headers are initialized
    await db.initializeDatabase();

    const password_hash = await hashPassword(password);
    const userId = generateNextId('USR', users);
    const now = new Date().toISOString();

    const newAdminUser = {
      id: userId,
      username: username.trim().toLowerCase(),
      email: email.trim().toLowerCase(),
      password_hash,
      role: 'admin',
      status: 'active',
      created_at: now,
      updated_at: now,
    };

    await db.insertRow('USERS', newAdminUser);

    await createAuditLog({
      userId,
      action: 'SETUP_INITIAL_ADMIN',
      target: 'USERS',
      targetId: userId,
      description: `Inisialisasi akun Administrator Pertama: ${username}`,
      req,
    });

    const token = generateToken({
      userId,
      username: newAdminUser.username,
      role: 'admin',
      email: newAdminUser.email,
    });

    res.cookie('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(201).json({
      success: true,
      message: 'Admin utama berhasil dibuat. Selamat datang di Web Absensi Kelas!',
      data: {
        token,
        user: {
          id: userId,
          username: newAdminUser.username,
          email: newAdminUser.email,
          role: 'admin',
          nama_lengkap,
        },
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});
