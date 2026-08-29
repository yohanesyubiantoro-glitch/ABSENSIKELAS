/**
 * ID Generator Utility
 * Ensures sequential 6-digit numeric IDs (e.g. USR-000001, STD-000001, etc.)
 * Strictly computes Math.max(existingIds) + 1 to prevent collisions even if records are deleted.
 */

export function generateNextId(prefix: string, existingRecords: Array<{ id?: string } | string[]>): string {
  let maxNum = 0;

  for (const record of existingRecords) {
    let idStr = '';
    if (Array.isArray(record)) {
      idStr = String(record[0] || '');
    } else if (record && typeof record === 'object' && record.id) {
      idStr = String(record.id);
    }

    if (idStr.startsWith(prefix + '-')) {
      const numPart = idStr.substring(prefix.length + 1);
      const parsed = parseInt(numPart, 10);
      if (!isNaN(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }

  const nextNum = maxNum + 1;
  const padded = String(nextNum).padStart(6, '0');
  return `${prefix}-${padded}`;
}

/**
 * Generate secure and human-readable Attendance Code (e.g. AB-7K92X)
 */
export function generateAttendanceCode(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // exclude ambiguous 0/O, 1/I
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `AB-${code}`;
}
