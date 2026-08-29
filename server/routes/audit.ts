import { Router } from 'express';
import { db } from '../lib/googleSheets.js';
import { authenticate, authorizeRole, AuthenticatedRequest } from '../lib/auth.js';

export const auditRouter = Router();

// GET /api/audit-logs - Admin only
auditRouter.get('/', authenticate, authorizeRole('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const logs = await db.getRows('AUDIT_LOGS');
    const users = await db.getRows('USERS');

    const userMap = new Map<string, any>();
    users.forEach((u: any) => userMap.set(u.id, u));

    const enriched = logs.map((l: any) => ({
      ...l,
      username: userMap.get(l.user_id)?.username || l.user_id,
      role: userMap.get(l.user_id)?.role || '-',
    }));

    // Sort newest first
    enriched.sort((a: any, b: any) => new Date(b.timestamp || '').getTime() - new Date(a.timestamp || '').getTime());

    const { action, search } = req.query;
    let filtered = enriched;
    if (action && typeof action === 'string') {
      filtered = filtered.filter((l: any) => l.action === action);
    }
    if (search && typeof search === 'string') {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (l: any) =>
          l.description?.toLowerCase().includes(q) ||
          l.username?.toLowerCase().includes(q) ||
          l.target?.toLowerCase().includes(q) ||
          l.action?.toLowerCase().includes(q)
      );
    }

    res.json({ success: true, data: filtered });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});
