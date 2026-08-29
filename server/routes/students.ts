import { Router } from 'express';
import { db } from '../lib/googleSheets.js';
import { authenticate, authorizeRole, AuthenticatedRequest, hashPassword } from '../lib/auth.js';
import { generateNextId } from '../lib/idGenerator.js';
import { createAuditLog } from '../lib/audit.js';

export const studentsRouter = Router();

// GET /api/students - List students (Admin sees all, Guru sees own class, Siswa sees self)
studentsRouter.get('/', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!;
    const students = await db.getRows('STUDENTS');
    const classes = await db.getRows('CLASSES');
    const users = await db.getRows('USERS');

    // Create lookup map for class names and user status
    const classMap = new Map<string, string>();
    classes.forEach((c: any) => classMap.set(c.id, c.nama_kelas));

    const userMap = new Map<string, any>();
    users.forEach((u: any) => userMap.set(u.id, u));

    let filtered = students.map((s: any) => ({
      ...s,
      nama_kelas: classMap.get(s.kelas_id) || 'Tidak Diketahui',
      username: userMap.get(s.user_id)?.username || '',
      account_status: userMap.get(s.user_id)?.status || s.status,
    }));

    if (user.role === 'siswa') {
      filtered = filtered.filter((s: any) => s.user_id === user.userId);
    } else if (user.role === 'guru') {
      const teachers = await db.getRows('TEACHERS');
      const teacher = teachers.find((t: any) => t.user_id === user.userId);
      if (teacher) {
        // Teacher sees classes where they are wali or have sessions
        const teacherClassIds = classes
          .filter((c: any) => c.wali_guru_id === teacher.id)
          .map((c: any) => c.id);
        
        // Also include classes where the teacher has opened sessions
        const sessions = await db.getRows('ATTENDANCE_SESSIONS');
        const sessionClassIds = sessions
          .filter((ses: any) => ses.teacher_id === teacher.id)
          .map((ses: any) => ses.class_id);
        
        const combinedClassIds = new Set([...teacherClassIds, ...sessionClassIds]);
        
        // If teacher is wali or instructor, filter by those classes; if teacher has no classes yet, returns empty list
        if (combinedClassIds.size > 0) {
          filtered = filtered.filter((s: any) => combinedClassIds.has(s.kelas_id));
        }
      }
    }

    // Optional query filters: kelas_id, search, status
    const { kelas_id, search, status } = req.query;
    if (kelas_id && typeof kelas_id === 'string') {
      filtered = filtered.filter((s: any) => s.kelas_id === kelas_id);
    }
    if (status && typeof status === 'string') {
      filtered = filtered.filter((s: any) => s.status === status);
    }
    if (search && typeof search === 'string') {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (s: any) =>
          s.nama_lengkap?.toLowerCase().includes(q) ||
          s.nis?.toLowerCase().includes(q) ||
          s.username?.toLowerCase().includes(q) ||
          s.email?.toLowerCase().includes(q)
      );
    }

    res.json({ success: true, data: filtered });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/students/:id
studentsRouter.get('/:id', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const students = await db.getRows('STUDENTS');
    const student = students.find((s: any) => s.id === id || s.user_id === id);

    if (!student) {
      return res.status(404).json({ success: false, error: 'Data siswa tidak ditemukan.' });
    }

    const classes = await db.getRows('CLASSES');
    const classObj = classes.find((c: any) => c.id === student.kelas_id);
    const users = await db.getRows('USERS');
    const userObj = users.find((u: any) => u.id === student.user_id);

    res.json({
      success: true,
      data: {
        ...student,
        nama_kelas: classObj ? classObj.nama_kelas : '',
        username: userObj ? userObj.username : '',
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/students - Admin creates student
studentsRouter.post('/', authenticate, authorizeRole('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { nama_lengkap, nis, jenis_kelamin, kelas_id, email, nomor_hp, username, password } = req.body;

    if (!nama_lengkap || !nis || !kelas_id || !username || !password) {
      return res.status(400).json({ success: false, error: 'Nama lengkap, NIS, kelas, username, dan password wajib diisi.' });
    }

    const cleanNis = String(nis).trim();
    const cleanUsername = String(username).trim().toLowerCase();
    const cleanEmail = email ? String(email).trim().toLowerCase() : `${cleanUsername}@sekolah.id`;

    const students = await db.getRows('STUDENTS');
    if (students.some((s: any) => s.nis === cleanNis)) {
      return res.status(409).json({ success: false, error: 'NIS sudah terdaftar di database.' });
    }

    const users = await db.getRows('USERS');
    if (users.some((u: any) => u.username?.toLowerCase() === cleanUsername)) {
      return res.status(409).json({ success: false, error: 'Username sudah digunakan.' });
    }

    const password_hash = await hashPassword(password);
    const now = new Date().toISOString();
    const userId = generateNextId('USR', users);
    const studentId = generateNextId('STD', students);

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
      nama_lengkap: String(nama_lengkap).trim(),
      jenis_kelamin: jenis_kelamin || 'L',
      kelas_id: String(kelas_id).trim(),
      email: cleanEmail,
      nomor_hp: nomor_hp ? String(nomor_hp).trim() : '',
      status: 'active',
      created_at: now,
      updated_at: now,
    };

    await db.insertRow('USERS', newUser);
    await db.insertRow('STUDENTS', newStudent);

    await createAuditLog({
      userId: req.user!.userId,
      action: 'CREATE_STUDENT',
      target: 'STUDENTS',
      targetId: studentId,
      description: `Admin menambahkan siswa: ${nama_lengkap} (NIS: ${cleanNis})`,
      req,
    });

    res.status(201).json({
      success: true,
      message: 'Siswa berhasil ditambahkan.',
      data: newStudent,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT /api/students/:id - Admin updates student
studentsRouter.put('/:id', authenticate, authorizeRole('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { nama_lengkap, nis, jenis_kelamin, kelas_id, email, nomor_hp, status, new_password } = req.body;

    const students = await db.getRows('STUDENTS');
    const student = students.find((s: any) => s.id === id);
    if (!student) {
      return res.status(404).json({ success: false, error: 'Siswa tidak ditemukan.' });
    }

    if (nis && nis.trim() !== student.nis) {
      if (students.some((s: any) => s.id !== id && s.nis === nis.trim())) {
        return res.status(409).json({ success: false, error: 'NIS sudah digunakan oleh siswa lain.' });
      }
    }

    const updates: any = {};
    if (nama_lengkap) updates.nama_lengkap = nama_lengkap.trim();
    if (nis) updates.nis = nis.trim();
    if (jenis_kelamin) updates.jenis_kelamin = jenis_kelamin;
    if (kelas_id) updates.kelas_id = kelas_id;
    if (email) updates.email = email.trim().toLowerCase();
    if (nomor_hp !== undefined) updates.nomor_hp = nomor_hp.trim();
    if (status) updates.status = status;

    await db.updateRow('STUDENTS', 'id', id, updates);

    // Update user table status/email/password if needed
    const userUpdates: any = {};
    if (email) userUpdates.email = email.trim().toLowerCase();
    if (status) userUpdates.status = status;
    if (new_password && new_password.length >= 6) {
      userUpdates.password_hash = await hashPassword(new_password);
    }
    if (Object.keys(userUpdates).length > 0) {
      await db.updateRow('USERS', 'id', student.user_id, userUpdates);
    }

    await createAuditLog({
      userId: req.user!.userId,
      action: 'UPDATE_STUDENT',
      target: 'STUDENTS',
      targetId: id,
      description: `Admin memperbarui data siswa: ${student.nama_lengkap}`,
      req,
    });

    res.json({ success: true, message: 'Data siswa berhasil diperbarui.' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/students/:id - Admin deletes student
studentsRouter.delete('/:id', authenticate, authorizeRole('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const students = await db.getRows('STUDENTS');
    const student = students.find((s: any) => s.id === id);
    if (!student) {
      return res.status(404).json({ success: false, error: 'Siswa tidak ditemukan.' });
    }

    await db.deleteRow('STUDENTS', 'id', id);
    await db.deleteRow('USERS', 'id', student.user_id);

    await createAuditLog({
      userId: req.user!.userId,
      action: 'DELETE_STUDENT',
      target: 'STUDENTS',
      targetId: id,
      description: `Admin menghapus data siswa: ${student.nama_lengkap} (NIS: ${student.nis})`,
      req,
    });

    res.json({ success: true, message: 'Data siswa berhasil dihapus.' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});
