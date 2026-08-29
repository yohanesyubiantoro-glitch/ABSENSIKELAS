import { Request } from 'express';
import { db } from './googleSheets.js';
import { generateNextId } from './idGenerator.js';
import crypto from 'crypto';

interface AuditLogOptions {
  userId: string;
  action: string;
  target: string;
  targetId?: string;
  description: string;
  req?: Request;
}

export async function createAuditLog(options: AuditLogOptions): Promise<void> {
  try {
    const existingLogs = await db.getRows('AUDIT_LOGS');
    const id = generateNextId('LOG', existingLogs);

    let ipHash = 'local';
    if (options.req) {
      const rawIp = options.req.headers['x-forwarded-for'] || options.req.socket.remoteAddress || '127.0.0.1';
      ipHash = crypto.createHash('sha256').update(String(rawIp)).digest('hex').substring(0, 12);
    }

    const newLog = {
      id,
      user_id: options.userId || 'SYSTEM',
      action: options.action,
      target: options.target,
      target_id: options.targetId || '-',
      description: options.description,
      timestamp: new Date().toISOString(),
      ip_hash: ipHash,
    };

    await db.insertRow('AUDIT_LOGS', newLog);
  } catch (error) {
    console.warn('Failed to record audit log:', error);
  }
}
