import { Router } from 'express';
import { db } from '../lib/googleSheets.js';
import { authenticate, AuthenticatedRequest } from '../lib/auth.js';

export const reportsRouter = Router();

// GET /api/reports/attendance - Detailed Recap with Filters
reportsRouter.get('/attendance', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!;
    const { class_id, startDate, endDate, student_id } = req.query;

    const classes = await db.getRows('CLASSES');
    const students = await db.getRows('STUDENTS');
    const attendances = await db.getRows('ATTENDANCE');
    const sessions = await db.getRows('ATTENDANCE_SESSIONS');

    const classMap = new Map<string, string>();
    classes.forEach((c: any) => classMap.set(c.id, c.nama_kelas));

    let targetStudents = students.filter((s: any) => s.status === 'active');

    // Role-based scoping
    if (user.role === 'siswa') {
      targetStudents = targetStudents.filter((s: any) => s.user_id === user.userId);
    } else if (user.role === 'guru') {
      const teachers = await db.getRows('TEACHERS');
      const teacher = teachers.find((t: any) => t.user_id === user.userId);
      if (teacher) {
        const teacherClassIds = classes
          .filter((c: any) => c.wali_guru_id === teacher.id)
          .map((c: any) => c.id);
        const sessionClassIds = sessions
          .filter((ses: any) => ses.teacher_id === teacher.id)
          .map((ses: any) => ses.class_id);
        const combined = new Set([...teacherClassIds, ...sessionClassIds]);
        if (combined.size > 0) {
          targetStudents = targetStudents.filter((s: any) => combined.has(s.kelas_id));
        }
      }
    }

    // Apply query filters
    if (class_id && typeof class_id === 'string') {
      targetStudents = targetStudents.filter((s: any) => s.kelas_id === class_id);
    }
    if (student_id && typeof student_id === 'string') {
      targetStudents = targetStudents.filter((s: any) => s.id === student_id);
    }

    // Filter attendance records by date range if provided
    let filteredAttendances = attendances;
    if (startDate && typeof startDate === 'string') {
      filteredAttendances = filteredAttendances.filter((a: any) => a.tanggal >= startDate);
    }
    if (endDate && typeof endDate === 'string') {
      filteredAttendances = filteredAttendances.filter((a: any) => a.tanggal <= endDate);
    }
    if (class_id && typeof class_id === 'string') {
      filteredAttendances = filteredAttendances.filter((a: any) => a.class_id === class_id);
    }

    // Filter sessions to know total meetings in class
    let filteredSessions = sessions;
    if (startDate && typeof startDate === 'string') {
      filteredSessions = filteredSessions.filter((ses: any) => ses.tanggal >= startDate);
    }
    if (endDate && typeof endDate === 'string') {
      filteredSessions = filteredSessions.filter((ses: any) => ses.tanggal <= endDate);
    }
    if (class_id && typeof class_id === 'string') {
      filteredSessions = filteredSessions.filter((ses: any) => ses.class_id === class_id);
    }

    const sessionCountPerClass = new Map<string, number>();
    filteredSessions.forEach((ses: any) => {
      sessionCountPerClass.set(ses.class_id, (sessionCountPerClass.get(ses.class_id) || 0) + 1);
    });

    // Compute recap per student
    const recap = targetStudents.map((st: any) => {
      const studentAtts = filteredAttendances.filter((a: any) => a.student_id === st.id);

      let hadir = 0;
      let sakit = 0;
      let izin = 0;
      let alpa = 0;
      let dispensasi = 0;

      studentAtts.forEach((a: any) => {
        const s = a.status?.toUpperCase();
        if (s === 'HADIR') hadir++;
        else if (s === 'SAKIT') sakit++;
        else if (s === 'IZIN') izin++;
        else if (s === 'ALPA') alpa++;
        else if (s === 'DISPENSASI') dispensasi++;
      });

      const totalRecorded = hadir + sakit + izin + alpa + dispensasi;
      const classSessions = sessionCountPerClass.get(st.kelas_id) || 0;
      const totalPertemuan = Math.max(classSessions, totalRecorded);

      // Percentage of (Hadir + Dispensasi) / Total Pertemuan
      let persentase = 0;
      if (totalPertemuan > 0) {
        persentase = Math.round(((hadir + dispensasi) / totalPertemuan) * 100);
      }

      return {
        student_id: st.id,
        nama: st.nama_lengkap,
        nis: st.nis,
        jenis_kelamin: st.jenis_kelamin,
        nama_kelas: classMap.get(st.kelas_id) || 'Tidak Diketahui',
        kelas_id: st.kelas_id,
        hadir,
        sakit,
        izin,
        alpa,
        dispensasi,
        total_pertemuan: totalPertemuan,
        persentase_kehadiran: persentase,
      };
    });

    res.json({
      success: true,
      data: {
        recap,
        total_students: recap.length,
        total_sessions: filteredSessions.length,
        total_attendance_records: filteredAttendances.length,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/reports/dashboard-stats - Live system statistics calculated from sheets
reportsRouter.get('/dashboard-stats', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!;
    const users = await db.getRows('USERS');
    const teachers = await db.getRows('TEACHERS');
    const students = await db.getRows('STUDENTS');
    const classes = await db.getRows('CLASSES');
    const sessions = await db.getRows('ATTENDANCE_SESSIONS');
    const attendances = await db.getRows('ATTENDANCE');

    const todayStr = new Date().toISOString().split('T')[0];

    // Filter today's attendance
    const todayAttendances = attendances.filter((a: any) => a.tanggal === todayStr || a.created_at?.startsWith(todayStr));
    const todayHadir = todayAttendances.filter((a: any) => a.status === 'HADIR').length;
    const todaySakit = todayAttendances.filter((a: any) => a.status === 'SAKIT').length;
    const todayIzin = todayAttendances.filter((a: any) => a.status === 'IZIN').length;
    const todayAlpa = todayAttendances.filter((a: any) => a.status === 'ALPA').length;

    let responseData: any = {
      total_guru: teachers.length,
      total_siswa: students.length,
      total_kelas: classes.length,
      total_absensi: attendances.length,
      total_sesi: sessions.length,
      hadir_hari_ini: todayHadir,
      sakit_hari_ini: todaySakit,
      izin_hari_ini: todayIzin,
      alpa_hari_ini: todayAlpa,
    };

    if (user.role === 'guru') {
      const currentTeacher = teachers.find((t: any) => t.user_id === user.userId);
      const myClasses = classes.filter((c: any) => c.wali_guru_id === currentTeacher?.id);
      const mySessions = sessions.filter((s: any) => s.teacher_id === currentTeacher?.id);
      const myClassIds = new Set([...myClasses.map((c: any) => c.id), ...mySessions.map((s: any) => s.class_id)]);
      const myStudents = students.filter((s: any) => myClassIds.has(s.kelas_id));
      const myAttendances = attendances.filter((a: any) => a.teacher_id === currentTeacher?.id || myClassIds.has(a.class_id));

      responseData = {
        total_kelas_saya: myClasses.length,
        total_siswa_diajar: myStudents.length,
        total_sesi_guru: mySessions.length,
        total_absensi_guru: myAttendances.length,
        hadir_hari_ini: myAttendances.filter((a: any) => (a.tanggal === todayStr || a.created_at?.startsWith(todayStr)) && a.status === 'HADIR').length,
      };
    } else if (user.role === 'siswa') {
      const student = students.find((s: any) => s.user_id === user.userId);
      const myAtts = attendances.filter((a: any) => a.student_id === student?.id);

      const hadir = myAtts.filter((a: any) => a.status === 'HADIR').length;
      const sakit = myAtts.filter((a: any) => a.status === 'SAKIT').length;
      const izin = myAtts.filter((a: any) => a.status === 'IZIN').length;
      const alpa = myAtts.filter((a: any) => a.status === 'ALPA').length;
      const dispensasi = myAtts.filter((a: any) => a.status === 'DISPENSASI').length;

      responseData = {
        total_hadir: hadir,
        total_sakit: sakit,
        total_izin: izin,
        total_alpa: alpa,
        total_dispensasi: dispensasi,
        total_absensi: myAtts.length,
      };
    }

    res.json({ success: true, data: responseData });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});
