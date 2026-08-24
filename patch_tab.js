const fs = require('fs');
let code = fs.readFileSync('app/page.tsx', 'utf8');

code = code.replace(
  'const tabAktif = (params.tab as TabKey) || "daftarpeserta";',
  'const tabAktif = (params.tab as TabKey) || (showKualifikasi ? "kualifikasi" : "daftarpeserta");'
);

code = code.replace(
  '<Link\n      href={`/?kategori=${kategoriAktif}&tab=daftarpeserta`}\n      className={`px-6 py-2 rounded-full font-bold transition-all text-sm border-2 ${\n       tabAktif === "daftarpeserta"\n        ? "border-red-600 bg-red-600 text-white shadow-md"\n        : "border-gray-300 bg-white text-gray-600 hover:border-red-400 hover:text-red-600"\n      }`}>\n      Daftar Peserta\n     </Link>',
  '{!showKualifikasi && (\n      <Link\n       href={`/?kategori=${kategoriAktif}&tab=daftarpeserta`}\n       className={`px-6 py-2 rounded-full font-bold transition-all text-sm border-2 ${\n        tabAktif === "daftarpeserta"\n         ? "border-red-600 bg-red-600 text-white shadow-md"\n         : "border-gray-300 bg-white text-gray-600 hover:border-red-400 hover:text-red-600"\n       }`}>\n       Daftar Peserta\n      </Link>\n     )}'
);

fs.writeFileSync('app/page.tsx', code);
console.log('Patch complete.');
