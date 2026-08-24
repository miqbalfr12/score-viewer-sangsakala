const fs = require('fs');
let code = fs.readFileSync('app/page.tsx', 'utf8');

// 1. Change const tabAktif at the top
code = code.replace(
  'const tabAktif =\n  (params.tab as TabKey) || (showKualifikasi ? "kualifikasi" : "daftarpeserta");',
  'let tabAktif = (params.tab as TabKey) || undefined;'
);
code = code.replace(
  'const tabAktif = (params.tab as TabKey) || (showKualifikasi ? "kualifikasi" : "daftarpeserta");',
  'let tabAktif = (params.tab as TabKey) || undefined;'
);

// 2. Insert tabAktif determination before Data Pendaftar fetch
const dataPendaftarMarker = '// --- FETCH DATA PENDAFTAR JIKA TAB AKTIF ---';
const newTabLogic = `
    // Tentukan tab aktif setelah mengetahui status showKualifikasi
    if (!tabAktif) {
      tabAktif = showKualifikasi ? "kualifikasi" : "daftarpeserta";
    }

    // --- FETCH DATA PENDAFTAR JIKA TAB AKTIF ---`;

code = code.replace(dataPendaftarMarker, newTabLogic);

// 3. Just in case try block fails, ensure tabAktif has a fallback before return
const returnMarker = 'return (\n  <main className="font-sans min-h-screen bg-gray-100 pb-12">';
const ensureTabAktif = `
  if (!tabAktif) {
    tabAktif = showKualifikasi ? "kualifikasi" : "daftarpeserta";
  }

  return (
   <main className="font-sans min-h-screen bg-gray-100 pb-12">`;

code = code.replace('return (\n   <main className="font-sans min-h-screen bg-gray-100 pb-12">', ensureTabAktif);

fs.writeFileSync('app/page.tsx', code);
console.log('Patch tabAktif applied.');
