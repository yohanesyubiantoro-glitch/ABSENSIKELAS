/**
 * =========================================================================
 * GOOGLE APPS SCRIPT: SETUP DATABASE WEB ABSENSI KELAS
 * =========================================================================
 * Script ini digunakan untuk menginisialisasi otomatis seluruh tabel/sheet
 * dan kolom header untuk sistem Web Absensi Kelas.
 *
 * CARA MENGGUNAKAN:
 * 1. Buka Google Spreadsheet baru Anda di browser.
 * 2. Klik menu "Ekstensi" (Extensions) > "Apps Script".
 * 3. Hapus semua kode default di editor, lalu PASTE seluruh kode ini.
 * 4. Simpan dengan menekan tombol Disket / Ctrl+S / Cmd+S.
 * 5. Pilih fungsi "setupDatabase" di dropdown atas, lalu klik "Jalankan" (Run).
 * 6. Berikan izin otorisasi (Review Permissions -> Lanjutkan).
 * 7. Buka kembali Google Sheets Anda, seluruh 8 Sheet database sudah siap!
 * =========================================================================
 */

// Definisi Skema 8 Tabel Database Web Absensi Kelas
var SCHEMAS = {
  USERS: [
    'id',
    'username',
    'email',
    'password_hash',
    'role',
    'status',
    'created_at',
    'updated_at'
  ],
  STUDENTS: [
    'id',
    'user_id',
    'nis',
    'nama_lengkap',
    'jenis_kelamin',
    'kelas_id',
    'email',
    'nomor_hp',
    'status',
    'created_at',
    'updated_at'
  ],
  TEACHERS: [
    'id',
    'user_id',
    'nip',
    'nama_lengkap',
    'email',
    'nomor_hp',
    'status',
    'created_at',
    'updated_at'
  ],
  CLASSES: [
    'id',
    'nama_kelas',
    'tingkat',
    'jurusan',
    'tahun_pelajaran',
    'wali_guru_id',
    'status',
    'created_at',
    'updated_at'
  ],
  ATTENDANCE_SESSIONS: [
    'id',
    'class_id',
    'teacher_id',
    'tanggal',
    'jam_mulai',
    'jam_selesai',
    'kode_absensi',
    'status',
    'created_at',
    'closed_at'
  ],
  ATTENDANCE: [
    'id',
    'session_id',
    'student_id',
    'class_id',
    'teacher_id',
    'tanggal',
    'jam',
    'status',
    'keterangan',
    'created_at',
    'updated_at'
  ],
  SETTINGS: [
    'key',
    'value',
    'description',
    'updated_at'
  ],
  AUDIT_LOGS: [
    'id',
    'user_id',
    'action',
    'target',
    'target_id',
    'description',
    'timestamp',
    'ip_hash'
  ]
};

// Warna Styling Header (Slate Dark #0f172a dengan Text Putih)
var HEADER_BG_COLOR = '#0f172a';
var HEADER_TEXT_COLOR = '#ffffff';

/**
 * Menu otomatis saat Google Spreadsheet dibuka
 */
function onOpen() {
  var ui = SpreadsheetApp.getUi();
  ui.createMenu('⚙️ Web Absensi')
    .addItem('🚀 Setup Database (Buat 8 Sheet & Header)', 'setupDatabase')
    .addSeparator()
    .addItem('ℹ️ Cek Status & Validasi Kolom', 'checkSchemaStatus')
    .addItem('🧹 Bersihkan Data (Hanya Sisakan Header)', 'resetAllDataWithConfirm')
    .addToUi();
}

/**
 * Fungsi Utama: Membuat 8 Sheet dan Kolom Header baris 1
 */
function setupDatabase() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetNames = Object.keys(SCHEMAS);
  var createdCount = 0;
  var updatedCount = 0;

  sheetNames.forEach(function(sheetName) {
    var headers = SCHEMAS[sheetName];
    var sheet = ss.getSheetByName(sheetName);

    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
      createdCount++;
    } else {
      updatedCount++;
    }

    // Set Header pada Baris 1
    var headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setValues([headers]);

    // Styling Header: Background Dark Slate, Bold, Text Putih, Center
    headerRange
      .setBackground(HEADER_BG_COLOR)
      .setFontColor(HEADER_TEXT_COLOR)
      .setFontWeight('bold')
      .setFontFamily('Arial')
      .setFontSize(10)
      .setHorizontalAlignment('center')
      .setVerticalAlignment('middle');

    // Bekukan Baris 1 agar header tetap terlihat saat scroll
    sheet.setFrozenRows(1);

    // Atur tinggi baris 1
    sheet.setRowHeight(1, 35);

    // Format kolom teks otomatis dan auto-fit lebar kolom
    for (var col = 1; col <= headers.length; col++) {
      sheet.autoResizeColumn(col);
      // Berikan padding lebar minimal 120px jika kolom terlalu sempit
      if (sheet.getColumnWidth(col) < 120) {
        sheet.setColumnWidth(col, 130);
      }
    }
  });

  // Hapus sheet default bawaan jika ada (misal "Sheet1" atau "Sheet 1")
  var defaultSheets = ['Sheet1', 'Sheet 1', 'Lembar1', 'Lembar 1'];
  defaultSheets.forEach(function(name) {
    var defaultSheet = ss.getSheetByName(name);
    if (defaultSheet && ss.getSheets().length > sheetNames.length) {
      try {
        ss.deleteSheet(defaultSheet);
      } catch (e) {
        // Abaikan jika tidak bisa dihapus
      }
    }
  });

  var msg = 'Inisialisasi Database Web Absensi Berhasil!\n\n' +
            '✓ Total Sheet: ' + sheetNames.length + ' tabel\n' +
            '✓ Sheet Baru Dibuat: ' + createdCount + '\n' +
            '✓ Sheet Diselaraskan: ' + updatedCount + '\n\n' +
            'Spreadsheet siap dihubungkan ke aplikasi Web Absensi Kelas.';
  
  Logger.log(msg);
  try {
    SpreadsheetApp.getUi().alert('Setup Selesai', msg, SpreadsheetApp.getUi().ButtonSet.OK);
  } catch (e) {
    // Dipanggil dari script editor langsung
  }
}

/**
 * Validasi apakah semua 8 sheet dan headernya sudah sesuai
 */
function checkSchemaStatus() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetNames = Object.keys(SCHEMAS);
  var report = [];

  sheetNames.forEach(function(sheetName) {
    var expectedHeaders = SCHEMAS[sheetName];
    var sheet = ss.getSheetByName(sheetName);

    if (!sheet) {
      report.push('❌ ' + sheetName + ': Sheet belum ada');
      return;
    }

    var lastCol = sheet.getLastColumn();
    var lastRow = sheet.getLastRow();
    var rowCount = lastRow > 1 ? (lastRow - 1) : 0;

    if (lastCol < expectedHeaders.length) {
      report.push('⚠️ ' + sheetName + ': Kurang kolom (' + lastCol + '/' + expectedHeaders.length + ')');
    } else {
      var actualHeaders = sheet.getRange(1, 1, 1, expectedHeaders.length).getValues()[0];
      var matches = expectedHeaders.every(function(h, i) { return actualHeaders[i] === h; });
      if (matches) {
        report.push('✅ ' + sheetName + ': Sempurna (' + rowCount + ' baris data)');
      } else {
        report.push('⚠️ ' + sheetName + ': Header tidak persis cocok');
      }
    }
  });

  var reportText = report.join('\n');
  Logger.log(reportText);
  try {
    SpreadsheetApp.getUi().alert('Status Database Web Absensi', reportText, SpreadsheetApp.getUi().ButtonSet.OK);
  } catch (e) {}
}

/**
 * Reset data tabel (membersihkan baris 2 ke bawah, menyisakan header)
 */
function resetAllDataWithConfirm() {
  var ui = SpreadsheetApp.getUi();
  var response = ui.alert(
    'Konfirmasi Reset Data',
    'PERINGATAN: Seluruh data absensi, sesi, siswa, guru, dan akun pada baris 2 ke bawah akan dihapus permanen. Baris 1 (Header) akan tetap aman.\n\nApakah Anda yakin ingin melanjutkan?',
    ui.ButtonSet.YES_NO
  );

  if (response === ui.Button.YES) {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetNames = Object.keys(SCHEMAS);

    sheetNames.forEach(function(sheetName) {
      var sheet = ss.getSheetByName(sheetName);
      if (sheet) {
        var lastRow = sheet.getLastRow();
        var lastCol = sheet.getLastColumn();
        if (lastRow > 1 && lastCol > 0) {
          sheet.getRange(2, 1, lastRow - 1, lastCol).clearContent();
        }
      }
    });

    ui.alert('Reset Berhasil', 'Seluruh data telah dikosongkan (0 data). Header baris 1 dipertahankan.', ui.ButtonSet.OK);
  }
}
