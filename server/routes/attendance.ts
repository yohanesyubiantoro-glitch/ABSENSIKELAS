import { Router } from 'express';
import { db } from '../lib/googleSheets.js';
import { authenticate, authorizeRole, AuthenticatedRequest } from '../lib/auth.js';
import { generateNextId, generateAttendanceCode } from '../lib/idGenerator.js';
import { createAuditLog } from '../lib/audit.js';

export const attendanceRouter = Router();

// GET /api/attendance/sessions - List attendance sessions
attendanceRouter.get('/sessions', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!;
    const sessions = await db.getRows('ATTENDANCE_SESSIONS');
    const classes = await db.getRows('CLASSES');
    const teachers = await db.getRows('TEACHERS');
    const attendances = await db.getRows('ATTENDANCE');
    const students = await db.getRows('STUDENTS');

    const classMap = new Map<string, any>();
    classes.forEach((c: any) => classMap.set(c.id, c));

    const teacherMap = new Map<string, any>();
    teachers.forEach((t: any) => teacherMap.set(t.id, t));

    // Calculate total attendees per session
    const attendeeCountMap = new Map<string, number>();
    attendances.forEach((att: any) => {
      attendeeCountMap.set(att.session_id, (attendeeCountMap.get(att.session_id) || 0) + 1);
    });

    // Calculate total students in each class
    const classTotalMap = new Map<string, number>();
    students.forEach((s: any) => {
      if (s.status === 'active') {
        classTotalMap.set(s.kelas_id, (classTotalMap.get(s.kelas_id) || 0) + 1);
      }
    });

    let enriched = sessions.map((s: any) => ({
      ...s,
      nama_kelas: classMap.get(s.class_id)?.nama_kelas || 'Kelas Tidak Diketahui',
      nama_guru: teacherMap.get(s.teacher_id)?.nama_lengkap || 'Guru Tidak Diketahui',
      total_hadir: attendeeCountMap.get(s.id) || 0,
      total_siswa_kelas: classTotalMap.get(s.class_id) || 0,
    }));

    if (user.role === 'guru') {
      const currentTeacher = teachers.find((t: any) => t.user_id === user.userId);
      if (currentTeacher) {
        enriched = enriched.filter((s: any) => s.teacher_id === currentTeacher.id);
      }
    } else if (user.role === 'siswa') {
      const student = students.find((s: any) => s.user_id === user.userId);
      if (student) {
        // Students see sessions for their class (especially OPEN ones)
        enriched = enriched.filter((s: any) => s.class_id === student.kelas_id);
      } else {
        enriched = [];
      }
    }

    // Sort newest first
    enriched.sort((a: any, b: any) => new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime());

    res.json({ success: true, data: enriched });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/attendance/sessions/:id - Get session details + attendees
attendanceRouter.get('/sessions/:id', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const sessions = await db.getRows('ATTENDANCE_SESSIONS');
    const session = sessions.find((s: any) => s.id === id);

    if (!session) {
      return res.status(404).json({ success: false, error: 'Sesi absensi tidak ditemukan.' });
    }

    const classes = await db.getRows('CLASSES');
    const classObj = classes.find((c: any) => c.id === session.class_id);

    const teachers = await db.getRows('TEACHERS');
    const teacherObj = teachers.find((t: any) => t.id === session.teacher_id);

    const students = await db.getRows('STUDENTS');
    const classStudents = students.filter((st: any) => st.kelas_id === session.class_id && st.status === 'active');

    const attendances = await db.getRows('ATTENDANCE');
    const sessionAttendances = attendances.filter((att: any) => att.session_id === id);

    const studentMap = new Map<string, any>();
    students.forEach((st: any) => studentMap.set(st.id, st));

    // Combine roster with attendance status
    const studentAttendanceList = classStudents.map((st: any) => {
      const attRecord = sessionAttendances.find((a: any) => a.student_id === st.id);
      return {
        student_id: st.id,
        nama_siswa: st.nama_lengkap,
        nis: st.nis,
        jenis_kelamin: st.jenis_kelamin,
        attendance_id: attRecord ? attRecord.id : null,
        status: attRecord ? attRecord.status : 'ALPA', // Default un-checked in is ALPA if session closed
        is_submitted: Boolean(attRecord),
        jam: attRecord ? attRecord.jam : '-',
        keterangan: attRecord ? attRecord.keterangan : '',
      };
    });

    res.json({
      success: true,
      data: {
        ...session,
        nama_kelas: classObj?.nama_kelas || '',
        nama_guru: teacherObj?.nama_lengkap || '',
        roster: studentAttendanceList,
        total_siswa: classStudents.length,
        total_tercatat: sessionAttendances.length,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/attendance/sessions - Open a new attendance session (Guru & Admin)
attendanceRouter.post('/sessions', authenticate, authorizeRole('guru', 'admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!;
    const { class_id, tanggal, jam_mulai, jam_selesai } = req.body;

    if (!class_id || !tanggal || !jam_mulai || !jam_selesai) {
      return res.status(400).json({ success: false, error: 'Kelas, tanggal, jam mulai, dan jam selesai wajib diisi.' });
    }

    let teacherId = '';
    if (user.role === 'guru') {
      const teachers = await db.getRows('TEACHERS');
      const teacher = teachers.find((t: any) => t.user_id === user.userId);
      if (!teacher) {
        return res.status(403).json({ success: false, error: 'Data guru tidak ditemukan untuk akun ini.' });
      }
      teacherId = teacher.id;
    } else {
      // Admin opening session on behalf of class wali or selected teacher
      const classes = await db.getRows('CLASSES');
      const targetClass = classes.find((c: any) => c.id === class_id);
      teacherId = targetClass?.wali_guru_id || 'TCH-000001';
    }

    const sessions = await db.getRows('ATTENDANCE_SESSIONS');
    const sessionId = generateNextId('SES', sessions);
    const kode_absensi = generateAttendanceCode();
    const now = new Date().toISOString();

    const newSession = {
      id: sessionId,
      class_id,
      teacher_id: teacherId,
      tanggal: String(tanggal).trim(),
      jam_mulai: String(jam_mulai).trim(),
      jam_selesai: String(jam_selesai).trim(),
      kode_absensi,
      status: 'OPEN',
      created_at: now,
      closed_at: '',
    };

    await db.insertRow('ATTENDANCE_SESSIONS', newSession);

    const classes = await db.getRows('CLASSES');
    const classObj = classes.find((c: any) => c.id === class_id);

    await createAuditLog({
      userId: user.userId,
      action: 'CREATE_SESSION',
      target: 'ATTENDANCE_SESSIONS',
      targetId: sessionId,
      description: `Guru membuka sesi absensi kelas ${classObj?.nama_kelas || class_id} (Kode: ${kode_absensi})`,
      req,
    });

    res.status(201).json({
      success: true,
      message: `Sesi absensi dibuka. Kode Absensi: ${kode_absensi}`,
      data: {
        ...newSession,
        nama_kelas: classObj?.nama_kelas || '',
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/attendance/sessions/:id/close - Close an attendance session
attendanceRouter.patch('/sessions/:id/close', authenticate, authorizeRole('guru', 'admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const sessions = await db.getRows('ATTENDANCE_SESSIONS');
    const session = sessions.find((s: any) => s.id === id);

    if (!session) {
      return res.status(404).json({ success: false, error: 'Sesi absensi tidak ditemukan.' });
    }

    const now = new Date().toISOString();
    await db.updateRow('ATTENDANCE_SESSIONS', 'id', id, {
      status: 'CLOSED',
      closed_at: now,
    });

    await createAuditLog({
      userId: req.user!.userId,
      action: 'CLOSE_SESSION',
      target: 'ATTENDANCE_SESSIONS',
      targetId: id,
      description: `Sesi absensi ${id} ditutup`,
      req,
    });

    res.json({ success: true, message: 'Sesi absensi berhasil ditutup.' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/attendance - Student submits attendance code
attendanceRouter.post('/', authenticate, authorizeRole('siswa'), async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!;
    const { kode_absensi } = req.body;

    if (!kode_absensi) {
      return res.status(400).json({ success: false, error: 'Kode absensi wajib dimasukkan.' });
    }

    const cleanCode = String(kode_absensi).trim().toUpperCase();

    // 1. Get student profile
    const students = await db.getRows('STUDENTS');
    const student = students.find((s: any) => s.user_id === user.userId && s.status === 'active');
    if (!student) {
      return res.status(403).json({ success: false, error: 'Data siswa aktif tidak ditemukan.' });
    }

    // 2. Find OPEN session matching the code
    const sessions = await db.getRows('ATTENDANCE_SESSIONS');
    const targetSession = sessions.find((s: any) => s.kode_absensi?.toUpperCase() === cleanCode);

    if (!targetSession) {
      return res.status(400).json({ success: false, error: 'Kode absensi tidak valid atau tidak ditemukan.' });
    }

    if (targetSession.status !== 'OPEN') {
      return res.status(400).json({ success: false, error: 'Sesi absensi untuk kode ini sudah DITUTUP oleh Guru.' });
    }

    // 3. Validate student class matches session class
    if (targetSession.class_id !== student.kelas_id) {
      return res.status(403).json({
        success: false,
        error: 'Sesi absensi ini bukan untuk kelas Anda.',
      });
    }

    // 4. Check for duplicate attendance
    const attendances = await db.getRows('ATTENDANCE');
    const alreadyAttended = attendances.some(
      (a: any) => a.session_id === targetSession.id && a.student_id === student.id
    );

    if (alreadyAttended) {
      return res.status(409).json({
        success: false,
        error: 'Anda sudah melakukan absensi pada sesi ini sebelumnya.',
      });
    }

    // 5. Create Attendance record
    const attendanceId = generateNextId('ATT', attendances);
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().split(' ')[0].substring(0, 5); // HH:mm

    const newAttendance = {
      id: attendanceId,
      session_id: targetSession.id,
      student_id: student.id,
      class_id: student.kelas_id,
      teacher_id: targetSession.teacher_id,
      tanggal: targetSession.tanggal || dateStr,
      jam: timeStr,
      status: 'HADIR',
      keterangan: 'Hadir via input kode absensi siswa',
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    };

    await db.insertRow('ATTENDANCE', newAttendance);

    await createAuditLog({
      userId: user.userId,
      action: 'CREATE_ATTENDANCE',
      target: 'ATTENDANCE',
      targetId: attendanceId,
      description: `Siswa ${student.nama_lengkap} (NIS: ${student.nis}) melakukan absensi HADIR pada sesi ${targetSession.id}`,
      req,
    });

    const classes = await db.getRows('CLASSES');
    const classObj = classes.find((c: any) => c.id === student.kelas_id);

    res.status(201).json({
      success: true,
      message: 'Absensi berhasil dicatat! Status Anda: HADIR.',
      data: {
        ...newAttendance,
        nama_siswa: student.nama_lengkap,
        nis: student.nis,
        nama_kelas: classObj?.nama_kelas || '',
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/attendance/:id - Guru/Admin changes attendance status (HADIR, SAKIT, IZIN, ALPA, DISPENSASI)
attendanceRouter.patch('/:id', authenticate, authorizeRole('guru', 'admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { status, keterangan } = req.body;

    const validStatuses = ['HADIR', 'SAKIT', 'IZIN', 'ALPA', 'DISPENSASI'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, error: `Status harus salah satu dari: ${validStatuses.join(', ')}` });
    }

    const attendances = await db.getRows('ATTENDANCE');
    const existing = attendances.find((a: any) => a.id === id);

    if (!existing) {
      return res.status(404).json({ success: false, error: 'Data absensi tidak ditemukan.' });
    }

    const updates: any = {};
    if (status) updates.status = status;
    if (keterangan !== undefined) updates.keterangan = String(keterangan).trim();

    await db.updateRow('ATTENDANCE', 'id', id, updates);

    await createAuditLog({
      userId: req.user!.userId,
      action: 'UPDATE_ATTENDANCE',
      target: 'ATTENDANCE',
      targetId: id,
      description: `Perubahan status absensi ${id} dari ${existing.status} ke ${status || existing.status}`,
      req,
    });

    res.json({ success: true, message: 'Status absensi siswa berhasil diperbarui.' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/attendance/manual-record - Guru/Admin manually adds or updates attendance for student in session
attendanceRouter.post('/manual-record', authenticate, authorizeRole('guru', 'admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { session_id, student_id, status, keterangan } = req.body;

    if (!session_id || !student_id || !status) {
      return res.status(400).json({ success: false, error: 'Session ID, Student ID, dan Status wajib diisi.' });
    }

    const sessions = await db.getRows('ATTENDANCE_SESSIONS');
    const session = sessions.find((s: any) => s.id === session_id);
    if (!session) {
      return res.status(404).json({ success: false, error: 'Sesi absensi tidak ditemukan.' });
    }

    const students = await db.getRows('STUDENTS');
    const student = students.find((st: any) => st.id === student_id);
    if (!student) {
      return res.status(404).json({ success: false, error: 'Data siswa tidak ditemukan.' });
    }

    const attendances = await db.getRows('ATTENDANCE');
    const existing = attendances.find((a: any) => a.session_id === session_id && a.student_id === student_id);

    const now = new Date();
    const timeStr = now.toTimeString().split(' ')[0].substring(0, 5);

    if (existing) {
      // Update existing
      await db.updateRow('ATTENDANCE', 'id', existing.id, {
        status,
        keterangan: keterangan || existing.keterangan || '',
        updated_at: now.toISOString(),
      });
      await createAuditLog({
        userId: req.user!.userId,
        action: 'UPDATE_ATTENDANCE',
        target: 'ATTENDANCE',
        targetId: existing.id,
        description: `Guru manual update absensi siswa ${student.nama_lengkap} -> ${status}`,
        req,
      });
      return res.json({ success: true, message: `Status absensi siswa diperbarui menjadi ${status}.` });
    }

    // Insert new
    const newId = generateNextId('ATT', attendances);
    const newRecord = {
      id: newId,
      session_id,
      student_id,
      class_id: student.kelas_id,
      teacher_id: session.teacher_id,
      tanggal: session.tanggal,
      jam: timeStr,
      status,
      keterangan: keterangan || 'Dicatat manual oleh Guru',
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    };

    await db.insertRow('ATTENDANCE', newRecord);

    await createAuditLog({
      userId: req.user!.userId,
      action: 'CREATE_ATTENDANCE',
      target: 'ATTENDANCE',
      targetId: newId,
      description: `Guru manual input absensi siswa ${student.nama_lengkap} -> ${status}`,
      req,
    });

    res.status(201).json({ success: true, message: `Absensi ${student.nama_lengkap} berhasil dicatat (${status}).` });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});
