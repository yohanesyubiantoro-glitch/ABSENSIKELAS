import { Router } from 'express';
import { db } from '../lib/googleSheets.js';
import { authenticate, authorizeRole, AuthenticatedRequest, hashPassword } from '../lib/auth.js';
import { generateNextId } from '../lib/idGenerator.js';
import { createAuditLog } from '../lib/audit.js';

export const teachersRouter = Router();

// GET /api/teachers - List all teachers
teachersRouter.get('/', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const teachers = await db.getRows('TEACHERS');
    const users = await db.getRows('USERS');

    const userMap = new Map<string, any>();
    users.forEach((u: any) => userMap.set(u.id, u));

    const result = teachers.map((t: any) => ({
      ...t,
      username: userMap.get(t.user_id)?.username || '',
      account_status: userMap.get(t.user_id)?.status || t.status,
    }));

    const { search, status } = req.query;
    let filtered = result;
    if (status && typeof status === 'string') {
      filtered = filtered.filter((t: any) => t.status === status);
    }
    if (search && typeof search === 'string') {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (t: any) =>
          t.nama_lengkap?.toLowerCase().includes(q) ||
          t.nip?.toLowerCase().includes(q) ||
          t.username?.toLowerCase().includes(q) ||
          t.email?.toLowerCase().includes(q)
      );
    }

    res.json({ success: true, data: filtered });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/teachers/:id
teachersRouter.get('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const teachers = await db.getRows('TEACHERS');
    const teacher = teachers.find((t: any) => t.id === id || t.user_id === id);

    if (!teacher) {
      return res.status(404).json({ success: false, error: 'Data guru tidak ditemukan.' });
    }

    const users = await db.getRows('USERS');
    const user = users.find((u: any) => u.id === teacher.user_id);

    res.json({
      success: true,
      data: {
        ...teacher,
        username: user?.username || '',
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/teachers - Admin creates teacher
teachersRouter.post('/', authenticate, authorizeRole('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { nama_lengkap, nip, email, nomor_hp, username, password } = req.body;

    if (!nama_lengkap || !nip || !username || !password) {
      return res.status(400).json({ success: false, error: 'Nama lengkap, NIP, username, dan password wajib diisi.' });
    }

    const cleanNip = String(nip).trim();
    const cleanUsername = String(username).trim().toLowerCase();
    const cleanEmail = email ? String(email).trim().toLowerCase() : `${cleanUsername}@sekolah.id`;

    const teachers = await db.getRows('TEACHERS');
    if (teachers.some((t: any) => t.nip === cleanNip)) {
      return res.status(409).json({ success: false, error: 'NIP sudah terdaftar di database.' });
    }

    const users = await db.getRows('USERS');
    if (users.some((u: any) => u.username?.toLowerCase() === cleanUsername)) {
      return res.status(409).json({ success: false, error: 'Username sudah digunakan.' });
    }

    const password_hash = await hashPassword(password);
    const now = new Date().toISOString();
    const userId = generateNextId('USR', users);
    const teacherId = generateNextId('TCH', teachers);

    const newUser = {
      id: userId,
      username: cleanUsername,
      email: cleanEmail,
      password_hash,
      role: 'guru',
      status: 'active',
      created_at: now,
      updated_at: now,
    };

    const newTeacher = {
      id: teacherId,
      user_id: userId,
      nip: cleanNip,
      nama_lengkap: String(nama_lengkap).trim(),
      email: cleanEmail,
      nomor_hp: nomor_hp ? String(nomor_hp).trim() : '',
      status: 'active',
      created_at: now,
      updated_at: now,
    };

    await db.insertRow('USERS', newUser);
    await db.insertRow('TEACHERS', newTeacher);

    await createAuditLog({
      userId: req.user!.userId,
      action: 'CREATE_TEACHER',
      target: 'TEACHERS',
      targetId: teacherId,
      description: `Admin menambahkan Guru: ${nama_lengkap} (NIP: ${cleanNip})`,
      req,
    });

    res.status(201).json({
      success: true,
      message: 'Guru berhasil ditambahkan.',
      data: newTeacher,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT /api/teachers/:id - Admin updates teacher
teachersRouter.put('/:id', authenticate, authorizeRole('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { nama_lengkap, nip, email, nomor_hp, status } = req.body;

    const teachers = await db.getRows('TEACHERS');
    const teacher = teachers.find((t: any) => t.id === id);
    if (!teacher) {
      return res.status(404).json({ success: false, error: 'Guru tidak ditemukan.' });
    }

    if (nip && nip.trim() !== teacher.nip) {
      if (teachers.some((t: any) => t.id !== id && t.nip === nip.trim())) {
        return res.status(409).json({ success: false, error: 'NIP sudah digunakan oleh guru lain.' });
      }
    }

    const updates: any = {};
    if (nama_lengkap) updates.nama_lengkap = nama_lengkap.trim();
    if (nip) updates.nip = nip.trim();
    if (email) updates.email = email.trim().toLowerCase();
    if (nomor_hp !== undefined) updates.nomor_hp = nomor_hp.trim();
    if (status) updates.status = status;

    await db.updateRow('TEACHERS', 'id', id, updates);

    // Sync user email/status if updated
    const userUpdates: any = {};
    if (email) userUpdates.email = email.trim().toLowerCase();
    if (status) userUpdates.status = status;
    if (Object.keys(userUpdates).length > 0) {
      await db.updateRow('USERS', 'id', teacher.user_id, userUpdates);
    }

    await createAuditLog({
      userId: req.user!.userId,
      action: 'UPDATE_TEACHER',
      target: 'TEACHERS',
      targetId: id,
      description: `Admin memperbarui data guru: ${teacher.nama_lengkap}`,
      req,
    });

    res.json({ success: true, message: 'Data guru berhasil diperbarui.' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/teachers/:id/status - Toggle active/inactive
teachersRouter.patch('/:id/status', authenticate, authorizeRole('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'active' | 'inactive'

    const teachers = await db.getRows('TEACHERS');
    const teacher = teachers.find((t: any) => t.id === id);
    if (!teacher) {
      return res.status(404).json({ success: false, error: 'Guru tidak ditemukan.' });
    }

    await db.updateRow('TEACHERS', 'id', id, { status });
    await db.updateRow('USERS', 'id', teacher.user_id, { status });

    await createAuditLog({
      userId: req.user!.userId,
      action: status === 'active' ? 'ACTIVATE_TEACHER' : 'DEACTIVATE_TEACHER',
      target: 'TEACHERS',
      targetId: id,
      description: `Admin mengubah status guru ${teacher.nama_lengkap} menjadi ${status}`,
      req,
    });

    res.json({ success: true, message: `Status akun guru berhasil diubah menjadi ${status}.` });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/teachers/:id/reset-password - Admin resets password
teachersRouter.post('/:id/reset-password', authenticate, authorizeRole('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { new_password } = req.body;

    if (!new_password || new_password.length < 6) {
      return res.status(400).json({ success: false, error: 'Password baru minimal 6 karakter.' });
    }

    const teachers = await db.getRows('TEACHERS');
    const teacher = teachers.find((t: any) => t.id === id);
    if (!teacher) {
      return res.status(404).json({ success: false, error: 'Guru tidak ditemukan.' });
    }

    const password_hash = await hashPassword(new_password);
    await db.updateRow('USERS', 'id', teacher.user_id, { password_hash });

    await createAuditLog({
      userId: req.user!.userId,
      action: 'RESET_TEACHER_PASSWORD',
      target: 'USERS',
      targetId: teacher.user_id,
      description: `Admin mereset password akun guru: ${teacher.nama_lengkap}`,
      req,
    });

    res.json({ success: true, message: `Password guru ${teacher.nama_lengkap} berhasil direset.` });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/teachers/:id
teachersRouter.delete('/:id', authenticate, authorizeRole('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const teachers = await db.getRows('TEACHERS');
    const teacher = teachers.find((t: any) => t.id === id);
    if (!teacher) {
      return res.status(404).json({ success: false, error: 'Guru tidak ditemukan.' });
    }

    await db.deleteRow('TEACHERS', 'id', id);
    await db.deleteRow('USERS', 'id', teacher.user_id);

    await createAuditLog({
      userId: req.user!.userId,
      action: 'DELETE_TEACHER',
      target: 'TEACHERS',
      targetId: id,
      description: `Admin menghapus data guru: ${teacher.nama_lengkap} (NIP: ${teacher.nip})`,
      req,
    });

    res.json({ success: true, message: 'Data guru berhasil dihapus.' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});
