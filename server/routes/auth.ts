import { Router } from 'express';
import { db } from '../lib/googleSheets.js';
import { hashPassword, comparePassword, generateToken, authenticate, AuthenticatedRequest } from '../lib/auth.js';
import { generateNextId } from '../lib/idGenerator.js';
import { createAuditLog } from '../lib/audit.js';

export const authRouter = Router();

// Login for Admin, Guru, Siswa
authRouter.post('/login', async (req, res) => {
  try {
    const { identifier, password } = req.body; // username or email

    if (!identifier || !password) {
      return res.status(400).json({ success: false, error: 'Username/Email dan password wajib diisi.' });
    }

    const cleanIdentifier = identifier.trim().toLowerCase();
    const users = await db.getRows('USERS');

    const user = users.find(
      (u: any) =>
        u.username?.toLowerCase() === cleanIdentifier || u.email?.toLowerCase() === cleanIdentifier
    );

    if (!user) {
      return res.status(401).json({ success: false, error: 'Username atau password salah.' });
    }

    if (user.status !== 'active') {
      return res.status(403).json({ success: false, error: 'Akun Anda sedang dinonaktifkan. Hubungi Administrator.' });
    }

    const isMatch = await comparePassword(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Username atau password salah.' });
    }

    // Fetch related profile
    let profileData: any = null;
    if (user.role === 'siswa') {
      const students = await db.getRows('STUDENTS');
      profileData = students.find((s: any) => s.user_id === user.id);
      if (profileData) {
        const classes = await db.getRows('CLASSES');
        const classObj = classes.find((c: any) => c.id === profileData.kelas_id);
        profileData.nama_kelas = classObj ? classObj.nama_kelas : '';
      }
    } else if (user.role === 'guru') {
      const teachers = await db.getRows('TEACHERS');
      profileData = teachers.find((t: any) => t.user_id === user.id);
    }

    const token = generateToken({
      userId: user.id,
      username: user.username,
      role: user.role,
      email: user.email,
    });

    res.cookie('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    await createAuditLog({
      userId: user.id,
      action: 'LOGIN',
      target: 'AUTH',
      targetId: user.id,
      description: `User '${user.username}' (${user.role}) berhasil login`,
      req,
    });

    res.json({
      success: true,
      message: 'Login berhasil.',
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
          status: user.status,
          profile: profileData,
        },
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Student Self-Registration
authRouter.post('/register', async (req, res) => {
  try {
    const {
      nama_lengkap,
      nis,
      jenis_kelamin,
      kelas_id,
      email,
      nomor_hp,
      username,
      password,
      confirm_password,
    } = req.body;

    if (!nama_lengkap || !nis || !kelas_id || !email || !username || !password) {
      return res.status(400).json({ success: false, error: 'Data registrasi tidak lengkap.' });
    }

    if (password !== confirm_password) {
      return res.status(400).json({ success: false, error: 'Konfirmasi password tidak cocok.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, error: 'Password minimal 6 karakter.' });
    }

    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();
    const cleanNis = nis.trim();

    // Check class existence in CLASSES
    const classes = await db.getRows('CLASSES');
    const targetClass = classes.find((c: any) => c.id === kelas_id && c.status === 'active');
    if (!targetClass) {
      return res.status(400).json({ success: false, error: 'Kelas yang dipilih tidak valid atau tidak aktif.' });
    }

    // Check duplicate username & email in USERS
    const users = await db.getRows('USERS');
    if (users.some((u: any) => u.username?.toLowerCase() === cleanUsername)) {
      return res.status(409).json({ success: false, error: 'Username sudah digunakan oleh akun lain.' });
    }
    if (users.some((u: any) => u.email?.toLowerCase() === cleanEmail)) {
      return res.status(409).json({ success: false, error: 'Email sudah terdaftar.' });
    }

    // Check duplicate NIS in STUDENTS
    const students = await db.getRows('STUDENTS');
    if (students.some((s: any) => s.nis === cleanNis)) {
      return res.status(409).json({ success: false, error: 'NIS sudah terdaftar. Siswa hanya dapat memiliki 1 akun.' });
    }

    const now = new Date().toISOString();
    const userId = generateNextId('USR', users);
    const studentId = generateNextId('STD', students);
    const password_hash = await hashPassword(password);

    const newUser = {
      id: userId,
      username: cleanUsername,
      email: cleanEmail,
      password_hash,
      role: 'siswa',
      status: 'active',
      created_at: now,
      updated_at: now,
    };

    const newStudent = {
      id: studentId,
      user_id: userId,
      nis: cleanNis,
      nama_lengkap: nama_lengkap.trim(),
      jenis_kelamin: jenis_kelamin || 'L',
      kelas_id: kelas_id,
      email: cleanEmail,
      nomor_hp: nomor_hp ? nomor_hp.trim() : '',
      status: 'active',
      created_at: now,
      updated_at: now,
    };

    await db.insertRow('USERS', newUser);
    await db.insertRow('STUDENTS', newStudent);

    await createAuditLog({
      userId,
      action: 'REGISTER_STUDENT',
      target: 'STUDENTS',
      targetId: studentId,
      description: `Siswa mendaftar mandiri: ${nama_lengkap} (NIS: ${cleanNis}, Kelas: ${targetClass.nama_kelas})`,
      req,
    });

    const token = generateToken({
      userId,
      username: newUser.username,
      role: 'siswa',
      email: newUser.email,
    });

    res.cookie('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({
      success: true,
      message: 'Registrasi siswa berhasil! Selamat datang di sistem absensi.',
      data: {
        token,
        user: {
          id: userId,
          username: newUser.username,
          email: newUser.email,
          role: 'siswa',
          status: 'active',
          profile: {
            ...newStudent,
            nama_kelas: targetClass.nama_kelas,
          },
        },
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Current User Profile
authRouter.get('/me', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const userPayload = req.user!;
    const users = await db.getRows('USERS');
    const user = users.find((u: any) => u.id === userPayload.userId);

    if (!user || user.status !== 'active') {
      return res.status(401).json({ success: false, error: 'User tidak ditemukan atau non-aktif.' });
    }

    let profileData: any = null;
    if (user.role === 'siswa') {
      const students = await db.getRows('STUDENTS');
      profileData = students.find((s: any) => s.user_id === user.id);
      if (profileData) {
        const classes = await db.getRows('CLASSES');
        const classObj = classes.find((c: any) => c.id === profileData.kelas_id);
        profileData.nama_kelas = classObj ? classObj.nama_kelas : '';
      }
    } else if (user.role === 'guru') {
      const teachers = await db.getRows('TEACHERS');
      profileData = teachers.find((t: any) => t.user_id === user.id);
    }

    res.json({
      success: true,
      data: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        status: user.status,
        profile: profileData,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update Profile or Password
authRouter.put('/profile', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const userPayload = req.user!;
    const { nama_lengkap, email, nomor_hp, old_password, new_password } = req.body;

    const users = await db.getRows('USERS');
    const user = users.find((u: any) => u.id === userPayload.userId);

    if (!user) {
      return res.status(404).json({ success: false, error: 'User tidak ditemukan.' });
    }

    const updates: any = {};
    if (email && email.trim().toLowerCase() !== user.email?.toLowerCase()) {
      const cleanEmail = email.trim().toLowerCase();
      if (users.some((u: any) => u.id !== user.id && u.email?.toLowerCase() === cleanEmail)) {
        return res.status(409).json({ success: false, error: 'Email sudah digunakan user lain.' });
      }
      updates.email = cleanEmail;
    }

    if (new_password) {
      if (!old_password) {
        return res.status(400).json({ success: false, error: 'Password lama diperlukan untuk mengganti password.' });
      }
      const match = await comparePassword(old_password, user.password_hash);
      if (!match) {
        return res.status(400).json({ success: false, error: 'Password lama salah.' });
      }
      if (new_password.length < 6) {
        return res.status(400).json({ success: false, error: 'Password baru minimal 6 karakter.' });
      }
      updates.password_hash = await hashPassword(new_password);
    }

    if (Object.keys(updates).length > 0) {
      await db.updateRow('USERS', 'id', user.id, updates);
    }

    // Update teacher/student profile table if applicable
    if (user.role === 'guru') {
      const teachers = await db.getRows('TEACHERS');
      const teacher = teachers.find((t: any) => t.user_id === user.id);
      if (teacher) {
        const tchUpdates: any = {};
        if (nama_lengkap) tchUpdates.nama_lengkap = nama_lengkap.trim();
        if (email) tchUpdates.email = email.trim().toLowerCase();
        if (nomor_hp !== undefined) tchUpdates.nomor_hp = nomor_hp.trim();
        await db.updateRow('TEACHERS', 'id', teacher.id, tchUpdates);
      }
    } else if (user.role === 'siswa') {
      const students = await db.getRows('STUDENTS');
      const student = students.find((s: any) => s.user_id === user.id);
      if (student) {
        const stdUpdates: any = {};
        if (nama_lengkap) stdUpdates.nama_lengkap = nama_lengkap.trim();
        if (email) stdUpdates.email = email.trim().toLowerCase();
        if (nomor_hp !== undefined) stdUpdates.nomor_hp = nomor_hp.trim();
        await db.updateRow('STUDENTS', 'id', student.id, stdUpdates);
      }
    }

    await createAuditLog({
      userId: user.id,
      action: 'UPDATE_PROFILE',
      target: 'USERS',
      targetId: user.id,
      description: `User '${user.username}' memperbarui profil / password`,
      req,
    });

    res.json({ success: true, message: 'Profil berhasil diperbarui.' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Logout
authRouter.post('/logout', authenticate, async (req: AuthenticatedRequest, res) => {
  res.clearCookie('auth_token');
  if (req.user) {
    await createAuditLog({
      userId: req.user.userId,
      action: 'LOGOUT',
      target: 'AUTH',
      targetId: req.user.userId,
      description: `User '${req.user.username}' logout`,
      req,
    });
  }
  res.json({ success: true, message: 'Logout berhasil.' });
});
