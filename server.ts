import express from 'express';
import path from 'path';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

import { setupRouter } from './server/routes/setup.js';
import { authRouter } from './server/routes/auth.js';
import { studentsRouter } from './server/routes/students.js';
import { teachersRouter } from './server/routes/teachers.js';
import { classesRouter } from './server/routes/classes.js';
import { attendanceRouter } from './server/routes/attendance.js';
import { reportsRouter } from './server/routes/reports.js';
import { auditRouter } from './server/routes/audit.js';
import { adminRouter } from './server/routes/admin.js';
import { db } from './server/lib/googleSheets.js';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middlewares
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // API Healthcheck
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Mount API Routers
  app.use('/api/setup', setupRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/students', studentsRouter);
  app.use('/api/teachers', teachersRouter);
  app.use('/api/classes', classesRouter);
  app.use('/api/attendance', attendanceRouter);
  app.use('/api/reports', reportsRouter);
  app.use('/api/audit-logs', auditRouter);
  app.use('/api/admin', adminRouter);

  // Initialize DB headers on boot
  db.initializeDatabase().catch((err) => {
    console.warn('Initial database sync notice:', err.message);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server Web Absensi Kelas aktif pada http://0.0.0.0:${PORT}`);
  });
}

startServer();
