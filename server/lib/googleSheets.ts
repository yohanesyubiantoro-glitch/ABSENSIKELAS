import { google } from 'googleapis';
import fs from 'fs';
import path from 'path';

export const SHEET_SCHEMAS: Record<string, string[]> = {
  USERS: ['id', 'username', 'email', 'password_hash', 'role', 'status', 'created_at', 'updated_at'],
  STUDENTS: ['id', 'user_id', 'nis', 'nama_lengkap', 'jenis_kelamin', 'kelas_id', 'email', 'nomor_hp', 'status', 'created_at', 'updated_at'],
  TEACHERS: ['id', 'user_id', 'nip', 'nama_lengkap', 'email', 'nomor_hp', 'status', 'created_at', 'updated_at'],
  CLASSES: ['id', 'nama_kelas', 'tingkat', 'jurusan', 'tahun_pelajaran', 'wali_guru_id', 'status', 'created_at', 'updated_at'],
  ATTENDANCE_SESSIONS: ['id', 'class_id', 'teacher_id', 'tanggal', 'jam_mulai', 'jam_selesai', 'kode_absensi', 'status', 'created_at', 'closed_at'],
  ATTENDANCE: ['id', 'session_id', 'student_id', 'class_id', 'teacher_id', 'tanggal', 'jam', 'status', 'keterangan', 'created_at', 'updated_at'],
  SETTINGS: ['key', 'value', 'description', 'updated_at'],
  AUDIT_LOGS: ['id', 'user_id', 'action', 'target', 'target_id', 'description', 'timestamp', 'ip_hash'],
};

// Fallback local memory/file storage for development when Service Account is pending
const LOCAL_STORAGE_FILE = path.join(process.cwd(), '.local_sheets_db.json');

class SheetsDatabase {
  private sheetsClient: any = null;
  private isGoogleConnected: boolean = false;
  private sheetId: string = '';
  private localData: Record<string, Record<string, any>[]> = {
    USERS: [],
    STUDENTS: [],
    TEACHERS: [],
    CLASSES: [],
    ATTENDANCE_SESSIONS: [],
    ATTENDANCE: [],
    SETTINGS: [],
    AUDIT_LOGS: [],
  };

  constructor() {
    this.loadLocalData();
    this.initGoogleClient();
  }

  private loadLocalData() {
    try {
      if (fs.existsSync(LOCAL_STORAGE_FILE)) {
        const content = fs.readFileSync(LOCAL_STORAGE_FILE, 'utf-8');
        const parsed = JSON.parse(content);
        for (const key of Object.keys(SHEET_SCHEMAS)) {
          this.localData[key] = Array.isArray(parsed[key]) ? parsed[key] : [];
        }
      }
    } catch {
      // If error, keep empty localData
    }
  }

  private saveLocalData() {
    try {
      fs.writeFileSync(LOCAL_STORAGE_FILE, JSON.stringify(this.localData, null, 2), 'utf-8');
    } catch {
      // ignore
    }
  }

  public getGoogleCredentialsStatus() {
    const email = process.env.GOOGLE_CLIENT_EMAIL || '';
    const key = process.env.GOOGLE_PRIVATE_KEY || '';
    const sheetId = process.env.GOOGLE_SHEET_ID || '';
    const hasConfig = Boolean(email && key && sheetId);

    return {
      hasConfig,
      isGoogleConnected: this.isGoogleConnected,
      email: email ? `${email.substring(0, 5)}...` : '',
      sheetId: sheetId ? `${sheetId.substring(0, 6)}...` : '',
      activeDriver: this.isGoogleConnected ? 'Google Sheets API (Cloud)' : 'Local Storage Mode (Standby)',
    };
  }

  private initGoogleClient() {
    const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
    let privateKey = process.env.GOOGLE_PRIVATE_KEY;
    const sheetId = process.env.GOOGLE_SHEET_ID;

    if (!clientEmail || !privateKey || !sheetId) {
      this.isGoogleConnected = false;
      return;
    }

    try {
      // Convert escaped newlines safely
      privateKey = privateKey.replace(/\\n/g, '\n');

      const auth = new google.auth.JWT({
        email: clientEmail,
        key: privateKey,
        scopes: ['https://www.googleapis.com/auth/spreadsheets'],
      });

      this.sheetsClient = google.sheets({ version: 'v4', auth });
      this.sheetId = sheetId;
      this.isGoogleConnected = true;
    } catch (err) {
      console.warn('Google Sheets authentication initialization warning:', err);
      this.isGoogleConnected = false;
    }
  }

  /**
   * Initializes the Google Spreadsheet with 8 required sheets & headers.
   * STRICT ZERO RECORD RULE: Only headers are created on row 1.
   */
  public async initializeDatabase(): Promise<{ success: boolean; message: string; sheetsCreated: string[] }> {
    // Re-check client in case environment variables changed
    this.initGoogleClient();

    if (!this.isGoogleConnected || !this.sheetsClient) {
      // In local mode, ensure local tables exist with 0 records
      for (const sheetName of Object.keys(SHEET_SCHEMAS)) {
        if (!this.localData[sheetName]) {
          this.localData[sheetName] = [];
        }
      }
      this.saveLocalData();
      return {
        success: true,
        message: 'Database initialized in Local Mode (0 records). Tambahkan Google Service Account di .env untuk Cloud Sync.',
        sheetsCreated: Object.keys(SHEET_SCHEMAS),
      };
    }

    const created: string[] = [];

    try {
      // Get existing sheets
      const spreadsheet = await this.sheetsClient.spreadsheets.get({
        spreadsheetId: this.sheetId,
      });

      const existingSheets = (spreadsheet.data.sheets || []).map(
        (s: any) => s.properties?.title
      );

      // Create missing sheets
      const requestsToAdd: any[] = [];
      for (const sheetName of Object.keys(SHEET_SCHEMAS)) {
        if (!existingSheets.includes(sheetName)) {
          requestsToAdd.push({
            addSheet: {
              properties: {
                title: sheetName,
                gridProperties: { rowCount: 1000, columnCount: SHEET_SCHEMAS[sheetName].length + 2 },
              },
            },
          });
        }
      }

      if (requestsToAdd.length > 0) {
        await this.sheetsClient.spreadsheets.batchUpdate({
          spreadsheetId: this.sheetId,
          requestBody: { requests: requestsToAdd },
        });
      }

      // Check and add header rows (Row 1)
      for (const [sheetName, headers] of Object.entries(SHEET_SCHEMAS)) {
        const headerRange = `${sheetName}!A1:${String.fromCharCode(64 + headers.length)}1`;
        const res = await this.sheetsClient.spreadsheets.values.get({
          spreadsheetId: this.sheetId,
          range: headerRange,
        });

        const currentValues = res.data.values;
        if (!currentValues || currentValues.length === 0 || currentValues[0].length === 0) {
          // Write headers
          await this.sheetsClient.spreadsheets.values.update({
            spreadsheetId: this.sheetId,
            range: headerRange,
            valueInputOption: 'RAW',
            requestBody: {
              values: [headers],
            },
          });
          created.push(sheetName);
        }
      }

      return {
        success: true,
        message: 'Google Spreadsheet terhubung dan seluruh sheet berhasil disiapkan (0 data, hanya headers).',
        sheetsCreated: created,
      };
    } catch (error: any) {
      console.error('Error initializing Google Sheets:', error);
      throw new Error(`Gagal inisialisasi Google Sheets: ${error.message || error}`);
    }
  }

  /**
   * Get all rows from a sheet as JavaScript objects
   */
  public async getRows<T = any>(sheetName: string): Promise<T[]> {
    if (!SHEET_SCHEMAS[sheetName]) {
      throw new Error(`Sheet ${sheetName} tidak dikenali.`);
    }

    if (!this.isGoogleConnected || !this.sheetsClient) {
      return [...(this.localData[sheetName] || [])] as T[];
    }

    try {
      const headers = SHEET_SCHEMAS[sheetName];
      const res = await this.sheetsClient.spreadsheets.values.get({
        spreadsheetId: this.sheetId,
        range: `${sheetName}!A2:${String.fromCharCode(64 + headers.length)}`,
      });

      const values = res.data.values || [];
      const records: any[] = [];

      for (const row of values) {
        if (!row || row.length === 0 || !row[0]) continue; // skip empty rows
        const record: any = {};
        headers.forEach((header, index) => {
          record[header] = row[index] !== undefined ? String(row[index]) : '';
        });
        records.push(record);
      }

      return records as T[];
    } catch (error: any) {
      console.warn(`Error reading sheet ${sheetName}, fallback to local:`, error.message);
      return [...(this.localData[sheetName] || [])] as T[];
    }
  }

  /**
   * Insert a new record into a sheet
   */
  public async insertRow(sheetName: string, record: Record<string, any>): Promise<void> {
    const headers = SHEET_SCHEMAS[sheetName];
    if (!headers) {
      throw new Error(`Sheet ${sheetName} tidak dikenali.`);
    }

    // Always update local memory cache
    if (!this.localData[sheetName]) {
      this.localData[sheetName] = [];
    }
    this.localData[sheetName].push({ ...record });
    this.saveLocalData();

    if (this.isGoogleConnected && this.sheetsClient) {
      try {
        const rowValues = headers.map((header) =>
          record[header] !== undefined && record[header] !== null ? String(record[header]) : ''
        );

        await this.sheetsClient.spreadsheets.values.append({
          spreadsheetId: this.sheetId,
          range: `${sheetName}!A:A`,
          valueInputOption: 'USER_ENTERED',
          insertDataOption: 'INSERT_ROWS',
          requestBody: {
            values: [rowValues],
          },
        });
      } catch (error: any) {
        console.error(`Error appending row to Google Sheets ${sheetName}:`, error);
        throw new Error(`Gagal menyimpan data ke Google Sheets: ${error.message}`);
      }
    }
  }

  /**
   * Update a record by its identifier (e.g. id or key)
   */
  public async updateRow(
    sheetName: string,
    idKey: string,
    idValue: string,
    updateData: Record<string, any>
  ): Promise<boolean> {
    const headers = SHEET_SCHEMAS[sheetName];
    if (!headers) {
      throw new Error(`Sheet ${sheetName} tidak dikenali.`);
    }

    let found = false;

    // Update local cache
    if (this.localData[sheetName]) {
      const idx = this.localData[sheetName].findIndex((r) => r[idKey] === idValue);
      if (idx !== -1) {
        this.localData[sheetName][idx] = {
          ...this.localData[sheetName][idx],
          ...updateData,
          updated_at: updateData.updated_at || new Date().toISOString(),
        };
        found = true;
        this.saveLocalData();
      }
    }

    if (this.isGoogleConnected && this.sheetsClient) {
      try {
        const res = await this.sheetsClient.spreadsheets.values.get({
          spreadsheetId: this.sheetId,
          range: `${sheetName}!A2:${String.fromCharCode(64 + headers.length)}`,
        });

        const values = res.data.values || [];
        const keyIndex = headers.indexOf(idKey);

        if (keyIndex === -1) return false;

        for (let i = 0; i < values.length; i++) {
          if (values[i][keyIndex] === idValue) {
            const rowIndex = i + 2; // 1-based, plus header row
            const updatedRowObj: any = {};
            headers.forEach((h, hIdx) => {
              updatedRowObj[h] = values[i][hIdx] !== undefined ? values[i][hIdx] : '';
            });
            Object.assign(updatedRowObj, updateData);
            if (headers.includes('updated_at')) {
              updatedRowObj.updated_at = updateData.updated_at || new Date().toISOString();
            }

            const updatedRowValues = headers.map((h) =>
              updatedRowObj[h] !== undefined ? String(updatedRowObj[h]) : ''
            );

            await this.sheetsClient.spreadsheets.values.update({
              spreadsheetId: this.sheetId,
              range: `${sheetName}!A${rowIndex}:${String.fromCharCode(64 + headers.length)}${rowIndex}`,
              valueInputOption: 'USER_ENTERED',
              requestBody: {
                values: [updatedRowValues],
              },
            });

            return true;
          }
        }
      } catch (error: any) {
        console.error(`Error updating row in ${sheetName}:`, error);
        throw new Error(`Gagal update ke Google Sheets: ${error.message}`);
      }
    }

    return found;
  }

  /**
   * Delete a record by ID from sheet
   */
  public async deleteRow(sheetName: string, idKey: string, idValue: string): Promise<boolean> {
    const headers = SHEET_SCHEMAS[sheetName];
    if (!headers) {
      throw new Error(`Sheet ${sheetName} tidak dikenali.`);
    }

    let found = false;
    if (this.localData[sheetName]) {
      const initLen = this.localData[sheetName].length;
      this.localData[sheetName] = this.localData[sheetName].filter((r) => r[idKey] !== idValue);
      if (this.localData[sheetName].length < initLen) {
        found = true;
        this.saveLocalData();
      }
    }

    if (this.isGoogleConnected && this.sheetsClient) {
      try {
        const spreadsheet = await this.sheetsClient.spreadsheets.get({
          spreadsheetId: this.sheetId,
        });

        const targetSheet = (spreadsheet.data.sheets || []).find(
          (s: any) => s.properties?.title === sheetName
        );

        if (!targetSheet || targetSheet.properties?.sheetId === undefined) {
          return found;
        }

        const sheetNumericId = targetSheet.properties.sheetId;

        const res = await this.sheetsClient.spreadsheets.values.get({
          spreadsheetId: this.sheetId,
          range: `${sheetName}!A2:${String.fromCharCode(64 + headers.length)}`,
        });

        const values = res.data.values || [];
        const keyIndex = headers.indexOf(idKey);
        if (keyIndex === -1) return false;

        for (let i = 0; i < values.length; i++) {
          if (values[i][keyIndex] === idValue) {
            const rowIndex = i + 1; // 0-based for batchUpdate deleteDimension (row 0 is header, so row i+1 is data row)

            await this.sheetsClient.spreadsheets.batchUpdate({
              spreadsheetId: this.sheetId,
              requestBody: {
                requests: [
                  {
                    deleteDimension: {
                      range: {
                        sheetId: sheetNumericId,
                        dimension: 'ROWS',
                        startIndex: rowIndex,
                        endIndex: rowIndex + 1,
                      },
                    },
                  },
                ],
              },
            });
            return true;
          }
        }
      } catch (error: any) {
        console.error(`Error deleting row from Google Sheets:`, error);
        throw new Error(`Gagal menghapus baris dari Google Sheets: ${error.message}`);
      }
    }

    return found;
  }

  /**
   * Reset database: clears all data rows from row 2 onwards.
   * Header Row 1 is preserved. All counts return strictly to 0.
   */
  public async resetAllData(): Promise<void> {
    // Reset local data to strictly 0
    for (const key of Object.keys(SHEET_SCHEMAS)) {
      this.localData[key] = [];
    }
    this.saveLocalData();

    if (this.isGoogleConnected && this.sheetsClient) {
      try {
        for (const [sheetName, headers] of Object.entries(SHEET_SCHEMAS)) {
          // Clear everything from A2 to end
          await this.sheetsClient.spreadsheets.values.clear({
            spreadsheetId: this.sheetId,
            range: `${sheetName}!A2:${String.fromCharCode(64 + headers.length)}10000`,
          });
        }
      } catch (error: any) {
        console.error('Error clearing Google Sheets on reset:', error);
        throw new Error(`Gagal mereset Google Sheets: ${error.message}`);
      }
    }
  }
}

export const db = new SheetsDatabase();
