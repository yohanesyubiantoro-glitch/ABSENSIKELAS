import { Router } from 'express';
import { db } from '../lib/googleSheets.js';
import { authenticate, authorizeRole, AuthenticatedRequest } from '../lib/auth.js';
import { generateNextId } from '../lib/idGenerator.js';
import { createAuditLog } from '../lib/audit.js';

export const classesRouter = Router();

// GET /api/classes - List all classes
classesRouter.get('/', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const classes = await db.getRows('CLASSES');
    const teachers = await db.getRows('TEACHERS');
    const students = await db.getRows('STUDENTS');

    const teacherMap = new Map<string, string>();
    teachers.forEach((t: any) => teacherMap.set(t.id, t.nama_lengkap));

    // Calculate total students in each class
    const studentCountMap = new Map<string, number>();
    students.forEach((s: any) => {
      if (s.status === 'active') {
        studentCountMap.set(s.kelas_id, (studentCountMap.get(s.kelas_id) || 0) + 1);
      }
    });

    const result = classes.map((c: any) => ({
      ...c,
      nama_wali_guru: teacherMap.get(c.wali_guru_id) || 'Belum Ditentukan',
      total_siswa: studentCountMap.get(c.id) || 0,
    }));

    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/classes/public - Active classes for registration dropdown (No auth required)
classesRouter.get('/public', async (req, res) => {
  try {
    const classes = await db.getRows('CLASSES');
    const activeClasses = classes
      .filter((c: any) => c.status === 'active')
      .map((c: any) => ({
        id: c.id,
        nama_kelas: c.nama_kelas,
        tingkat: c.tingkat,
        jurusan: c.jurusan,
        tahun_pelajaran: c.tahun_pelajaran,
      }));

    res.json({ success: true, data: activeClasses });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/classes/:id - Get class with its students
classesRouter.get('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const classes = await db.getRows('CLASSES');
    const classObj = classes.find((c: any) => c.id === id);

    if (!classObj) {
      return res.status(404).json({ success: false, error: 'Kelas tidak ditemukan.' });
    }

    const teachers = await db.getRows('TEACHERS');
    const wali = teachers.find((t: any) => t.id === classObj.wali_guru_id);

    const students = await db.getRows('STUDENTS');
    const classStudents = students.filter((s: any) => s.kelas_id === id);

    res.json({
      success: true,
      data: {
        ...classObj,
        nama_wali_guru: wali ? wali.nama_lengkap : 'Belum Ditentukan',
        students: classStudents,
        total_siswa: classStudents.length,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/classes - Admin creates class
classesRouter.post('/', authenticate, authorizeRole('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { nama_kelas, tingkat, jurusan, tahun_pelajaran, wali_guru_id } = req.body;

    if (!nama_kelas || !tingkat || !tahun_pelajaran) {
      return res.status(400).json({ success: false, error: 'Nama kelas, tingkat, dan tahun pelajaran wajib diisi.' });
    }

    const classes = await db.getRows('CLASSES');
    const cleanNama = String(nama_kelas).trim();

    if (classes.some((c: any) => c.nama_kelas?.toLowerCase() === cleanNama.toLowerCase() && c.tahun_pelajaran === tahun_pelajaran)) {
      return res.status(409).json({ success: false, error: `Kelas '${cleanNama}' pada tahun pelajaran ${tahun_pelajaran} sudah ada.` });
    }

    const classId = generateNextId('CLS', classes);
    const now = new Date().toISOString();

    const newClass = {
      id: classId,
      nama_kelas: cleanNama,
      tingkat: String(tingkat).trim(),
      jurusan: jurusan ? String(jurusan).trim() : '-',
      tahun_pelajaran: String(tahun_pelajaran).trim(),
      wali_guru_id: wali_guru_id ? String(wali_guru_id).trim() : '',
      status: 'active',
      created_at: now,
      updated_at: now,
    };

    await db.insertRow('CLASSES', newClass);

    await createAuditLog({
      userId: req.user!.userId,
      action: 'CREATE_CLASS',
      target: 'CLASSES',
      targetId: classId,
      description: `Admin membuat kelas baru: ${cleanNama}`,
      req,
    });

    res.status(201).json({
      success: true,
      message: 'Kelas berhasil dibuat.',
      data: newClass,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT /api/classes/:id - Admin updates class
classesRouter.put('/:id', authenticate, authorizeRole('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { nama_kelas, tingkat, jurusan, tahun_pelajaran, wali_guru_id, status } = req.body;

    const classes = await db.getRows('CLASSES');
    const targetClass = classes.find((c: any) => c.id === id);
    if (!targetClass) {
      return res.status(404).json({ success: false, error: 'Kelas tidak ditemukan.' });
    }

    const updates: any = {};
    if (nama_kelas) updates.nama_kelas = nama_kelas.trim();
    if (tingkat) updates.tingkat = tingkat.trim();
    if (jurusan !== undefined) updates.jurusan = jurusan.trim();
    if (tahun_pelajaran) updates.tahun_pelajaran = tahun_pelajaran.trim();
    if (wali_guru_id !== undefined) updates.wali_guru_id = wali_guru_id.trim();
    if (status) updates.status = status;

    await db.updateRow('CLASSES', 'id', id, updates);

    await createAuditLog({
      userId: req.user!.userId,
      action: 'UPDATE_CLASS',
      target: 'CLASSES',
      targetId: id,
      description: `Admin memperbarui kelas: ${targetClass.nama_kelas}`,
      req,
    });

    res.json({ success: true, message: 'Data kelas berhasil diperbarui.' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/classes/:id - Admin deletes class
classesRouter.delete('/:id', authenticate, authorizeRole('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const classes = await db.getRows('CLASSES');
    const targetClass = classes.find((c: any) => c.id === id);
    if (!targetClass) {
      return res.status(404).json({ success: false, error: 'Kelas tidak ditemukan.' });
    }

    // Check if students are enrolled
    const students = await db.getRows('STUDENTS');
    const hasStudents = students.some((s: any) => s.kelas_id === id);
    if (hasStudents) {
      return res.status(400).json({
        success: false,
        error: 'Tidak dapat menghapus kelas yang masih memiliki data siswa terdaftar. Pindahkan siswa terlebih dahulu atau ubah status kelas menjadi nonaktif.',
      });
    }

    await db.deleteRow('CLASSES', 'id', id);

    await createAuditLog({
      userId: req.user!.userId,
      action: 'DELETE_CLASS',
      target: 'CLASSES',
      targetId: id,
      description: `Admin menghapus kelas: ${targetClass.nama_kelas}`,
      req,
    });

    res.json({ success: true, message: 'Kelas berhasil dihapus.' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});
