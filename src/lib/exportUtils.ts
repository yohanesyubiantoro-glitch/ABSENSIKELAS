import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { RecapRow } from '../types';

export function exportToCSV(data: RecapRow[], filename = 'rekap-absensi.csv') {
  if (!data || data.length === 0) {
    alert('Tidak ada data untuk diekspor.');
    return;
  }

  const headers = ['No', 'NIS', 'Nama Siswa', 'Kelas', 'Hadir', 'Sakit', 'Izin', 'Alpa', 'Dispensasi', 'Total Pertemuan', 'Persentase Kehadiran (%)'];
  const rows = data.map((item, index) => [
    index + 1,
    `"${item.nis}"`,
    `"${item.nama}"`,
    `"${item.nama_kelas}"`,
    item.hadir,
    item.sakit,
    item.izin,
    item.alpa,
    item.dispensasi,
    item.total_pertemuan,
    `${item.persentase_kehadiran}%`,
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportToExcel(data: RecapRow[], filename = 'rekap-absensi.xlsx') {
  if (!data || data.length === 0) {
    alert('Tidak ada data untuk diekspor.');
    return;
  }

  const worksheetData = data.map((item, index) => ({
    No: index + 1,
    NIS: item.nis,
    'Nama Siswa': item.nama,
    Kelas: item.nama_kelas,
    Hadir: item.hadir,
    Sakit: item.sakit,
    Izin: item.izin,
    Alpa: item.alpa,
    Dispensasi: item.dispensasi,
    'Total Pertemuan': item.total_pertemuan,
    'Persentase Kehadiran': `${item.persentase_kehadiran}%`,
  }));

  const worksheet = XLSX.utils.json_to_sheet(worksheetData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Rekap Absensi');
  XLSX.writeFile(workbook, filename);
}

export function exportToPDF(data: RecapRow[], title = 'Laporan Rekap Absensi Siswa') {
  if (!data || data.length === 0) {
    alert('Tidak ada data untuk diekspor.');
    return;
  }

  const doc = new jsPDF('landscape');

  doc.setFontSize(16);
  doc.text(title, 14, 15);
  doc.setFontSize(10);
  doc.text(`Dicetak pada: ${new Date().toLocaleString('id-ID')}`, 14, 22);

  const tableColumn = ['No', 'NIS', 'Nama Siswa', 'Kelas', 'Hadir', 'Sakit', 'Izin', 'Alpa', 'Disp.', 'Total', '% Kehadiran'];
  const tableRows: any[] = [];

  data.forEach((item, index) => {
    const row = [
      index + 1,
      item.nis,
      item.nama,
      item.nama_kelas,
      item.hadir,
      item.sakit,
      item.izin,
      item.alpa,
      item.dispensasi,
      item.total_pertemuan,
      `${item.persentase_kehadiran}%`,
    ];
    tableRows.push(row);
  });

  autoTable(doc, {
    head: [tableColumn],
    body: tableRows,
    startY: 28,
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [30, 41, 59] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  doc.save('laporan-rekap-absensi.pdf');
}
