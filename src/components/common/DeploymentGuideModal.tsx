import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { CheckCircle2, Copy, ExternalLink, Key, Database, Globe, Shield } from 'lucide-react';

interface DeploymentGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DeploymentGuideModal: React.FC<DeploymentGuideModalProps> = ({ isOpen, onClose }) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyToClipboard = (text: string, keyName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(keyName);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const sampleEnv = `GOOGLE_PROJECT_ID=project-absensi-12345
GOOGLE_CLIENT_EMAIL=absensi-sa@project-absensi-12345.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQC7...\\n-----END PRIVATE KEY-----\\n"
GOOGLE_SHEET_ID=1A2B3C4D5E6F7G8H9I0J_SpreadsheetIDHere
JWT_SECRET=super_secret_jwt_key_2026_absensi`;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Panduan Lengkap Setup Google Sheets & Deploy ke Vercel" maxWidth="2xl">
      <div className="space-y-6 text-sm text-slate-700">
        {/* Section 1 */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
          <div className="flex items-center space-x-2 font-bold text-slate-900 text-base mb-2">
            <Key className="w-5 h-5 text-indigo-600" />
            <span>1. Buat Service Account di Google Cloud Console</span>
          </div>
          <ol className="list-decimal list-inside space-y-1.5 text-slate-600 pl-1 leading-relaxed">
            <li>Buka <a href="https://console.cloud.google.com/" target="_blank" rel="noreferrer" className="text-indigo-600 underline font-medium inline-flex items-center gap-0.5">Google Cloud Console <ExternalLink className="w-3.5 h-3.5 inline" /></a> dan buat project baru.</li>
            <li>Aktifkan <strong>Google Sheets API</strong> melalui menu <em>APIs & Services &gt; Library</em>.</li>
            <li>Masuk ke <em>IAM & Admin &gt; Service Accounts</em> &gt; Klik <strong>Create Service Account</strong>.</li>
            <li>Beri nama (contoh: <code>absensi-service-account</code>).</li>
            <li>Klik akun yang baru dibuat &gt; tab <strong>Keys</strong> &gt; <strong>Add Key &gt; Create New Key (JSON)</strong>. File JSON akan terunduh ke komputer Anda.</li>
          </ol>
        </div>

        {/* Section 2 */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
          <div className="flex items-center space-x-2 font-bold text-slate-900 text-base mb-2">
            <Database className="w-5 h-5 text-emerald-600" />
            <span>2. Buat Spreadsheet & Bagikan ke Service Account</span>
          </div>
          <ol className="list-decimal list-inside space-y-1.5 text-slate-600 pl-1 leading-relaxed">
            <li>Buka <a href="https://sheets.new" target="_blank" rel="noreferrer" className="text-indigo-600 underline font-medium inline-flex items-center gap-0.5">Google Sheets <ExternalLink className="w-3.5 h-3.5 inline" /></a> dan buat spreadsheet baru (kosong).</li>
            <li>Buka file JSON Service Account Anda, cari field <code>"client_email"</code> (contoh: <code>absensi-sa@...iam.gserviceaccount.com</code>).</li>
            <li>Klik tombol <strong>Bagikan (Share)</strong> di pojok kanan atas spreadsheet. Masukkan email Service Account tersebut dengan peran <strong>Editor</strong>.</li>
            <li>Ambil <strong>GOOGLE_SHEET_ID</strong> dari URL spreadsheet Anda:<br />
              <span className="text-xs bg-slate-200 text-slate-800 px-2 py-0.5 rounded font-mono block mt-1">
                https://docs.google.com/spreadsheets/d/<strong>[GOOGLE_SHEET_ID_DISINI]</strong>/edit
              </span>
            </li>
          </ol>
        </div>

        {/* Section 3 */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
          <div className="flex items-center space-x-2 font-bold text-slate-900 text-base mb-2">
            <Shield className="w-5 h-5 text-amber-600" />
            <span>3. Konfigurasi Environment Variables</span>
          </div>
          <p className="text-xs text-slate-500 mb-2">
            Salin nilai-nilai dari file JSON Service Account ke file <code>.env</code> lokal Anda atau Environment Variables di Vercel:
          </p>
          <div className="relative bg-slate-900 text-slate-100 p-3 rounded-lg font-mono text-xs overflow-x-auto">
            <button
              type="button"
              onClick={() => copyToClipboard(sampleEnv, 'env')}
              className="absolute top-2 right-2 px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded border border-slate-700 flex items-center gap-1"
            >
              {copiedKey === 'env' ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'env' ? 'Tersalin' : 'Salin Template'}
            </button>
            <pre className="pr-16">{sampleEnv}</pre>
          </div>
          <p className="text-xs text-amber-700 mt-2 font-medium bg-amber-50 p-2 rounded border border-amber-200">
            * Catatan Penting: Di Vercel, pastikan string <code>\n</code> pada <code>GOOGLE_PRIVATE_KEY</code> diapit tanda kutip ganda <code>"..."</code> agar baris baru dikenali dengan benar oleh parser.
          </p>
        </div>

        {/* Section 4 */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
          <div className="flex items-center space-x-2 font-bold text-slate-900 text-base mb-2">
            <Globe className="w-5 h-5 text-sky-600" />
            <span>4. Deploy ke Vercel</span>
          </div>
          <ol className="list-decimal list-inside space-y-1.5 text-slate-600 pl-1 leading-relaxed">
            <li>Push repository ke GitHub / GitLab.</li>
            <li>Buka <a href="https://vercel.com/new" target="_blank" rel="noreferrer" className="text-indigo-600 underline font-medium">Vercel Dashboard &gt; Import Project</a>.</li>
            <li>Di bagian <strong>Environment Variables</strong>, tambahkan 4 kunci di atas (<code>GOOGLE_PROJECT_ID</code>, <code>GOOGLE_CLIENT_EMAIL</code>, <code>GOOGLE_PRIVATE_KEY</code>, <code>GOOGLE_SHEET_ID</code>, <code>JWT_SECRET</code>).</li>
            <li>Klik <strong>Deploy</strong>.</li>
            <li>Setelah terdeploy, buka halaman <code>/setup</code> untuk membuat akun Admin Pertama!</li>
          </ol>
        </div>
      </div>

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-xl text-sm transition-colors"
        >
          Tutup Panduan
        </button>
      </div>
    </Modal>
  );
};
