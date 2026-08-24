const fs = require('fs');
let code = fs.readFileSync('app/page.tsx', 'utf8');

// 1. Add Import
code = code.replace(
  'import TournamentBracket, {',
  'import DaftarPesertaTable, { PendaftarData } from "./components/DaftarPesertaTable";\nimport TournamentBracket, {'
);

// 2. Add Pendaftar variables
code = code.replace(
  'let parsedPesertaData: PesertaData[] = [];',
  'let parsedPesertaData: PesertaData[] = [];\n let parsedPendaftarData: PendaftarData[] = [];'
);

// 3. Add Data Pendaftar Fetch Logic
const fetchPendaftarLogic = `
    // --- FETCH DATA PENDAFTAR JIKA TAB AKTIF ---
    if (tabAktif === "daftarpeserta") {
      const urlPendaftar = \`https://sheets.googleapis.com/v4/spreadsheets/\${sheetPilihan.id}/values/Data Pendaftar!A:Z?key=\${API_KEY}\`;
      const resPend = await fetch(urlPendaftar, { cache: "no-store" });
      const dataPend = await resPend.json();

      if (dataPend.values && dataPend.values.length > 1) {
        const rawPend = dataPend.values;
        const headers = rawPend[0] || [];
        
        let cUrut = -1, cNama = -1, cKontingen = -1, cSekolah = -1, cGel = -1, cBan = -1, cTgt = -1;
        for (let i = 0; i < headers.length; i++) {
          const h = headers[i]?.toString().trim().toLowerCase() || "";
          if (h.includes("no. urut") || h.includes("no urut")) cUrut = i;
          if (h === "name" || h.includes("nama atlet") || h === "nama") cNama = i;
          if (h.includes("asal kontingen") || h === "klub") cKontingen = i;
          if (h.includes("asal sekolah")) cSekolah = i;
          if (h === "gelombang") cGel = i;
          if (h.includes("no bantalan") || h === "bantalan") cBan = i;
          if (h.includes("face target") || h === "target") cTgt = i;
        }

        const dataRowsPend = rawPend.slice(1);
        for (let i = 0; i < dataRowsPend.length; i++) {
          const row = dataRowsPend[i];
          const nama = row[cNama] ? row[cNama].toString().trim() : "";
          if (nama && nama !== "-") {
            const gel = cGel !== -1 ? (row[cGel] || "") : "";
            const ban = cBan !== -1 ? (row[cBan] || "") : "";
            const tgt = cTgt !== -1 ? (row[cTgt] || "") : "";
            let gbt = "";
            if (gel || ban || tgt) {
              gbt = \`\${gel}-\${ban}\${tgt}\`;
            }
            parsedPendaftarData.push({
              originalIndex: i,
              noUrut: cUrut !== -1 ? (row[cUrut] || "") : "",
              nama,
              kontingen: cKontingen !== -1 ? (row[cKontingen] || "") : "",
              sekolah: cSekolah !== -1 ? (row[cSekolah] || "") : "",
              gbt
            });
          }
        }
      }
    }
`;

code = code.replace(
  '// ------------------------------------------------',
  '// ------------------------------------------------\n' + fetchPendaftarLogic
);

// 4. Update the render logic for the tab
const newRender = `
       {tabAktif === "daftarpeserta" ? (
        <DaftarPesertaTable data={parsedPendaftarData} />
       ) : tabAktif === "aduan" && showAduan ? (
`;
code = code.replace(
  '{tabAktif === "aduan" && showAduan ? (',
  newRender
);

fs.writeFileSync('app/page.tsx', code);
console.log('Patch complete.');
