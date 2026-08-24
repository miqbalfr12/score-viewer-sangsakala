const fs = require('fs');
let code = fs.readFileSync('app/page.tsx', 'utf8');

const regex = /<DaftarPesertaTable data=\{parsedPendaftarData\} \/>\s*\) : tabAktif === "aduan"/;
const newRender = `<DaftarPesertaTable data={parsedPendaftarData} />
       ) : tabAktif === "kualifikasi" && !showKualifikasi ? (
        <LockedSection label="Kualifikasi" />
       ) : tabAktif === "aduan"`;

if (regex.test(code)) {
  code = code.replace(regex, newRender);
  fs.writeFileSync('app/page.tsx', code);
  console.log('Added locked section for Kualifikasi.');
} else {
  console.log('Regex did not match.');
}
