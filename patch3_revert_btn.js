const fs = require('fs');
let code = fs.readFileSync('app/page.tsx', 'utf8');

const oldKualifikasi = `<Link
           href={\`/?kategori=\${kategoriAktif}&tab=kualifikasi\`}
           className={\`px-6 py-2 rounded-full font-bold transition-all text-sm border-2 \${
            tabAktif === "kualifikasi"
             ? "border-red-600 bg-red-600 text-white shadow-md"
             : "border-gray-300 bg-white text-gray-600 hover:border-red-400 hover:text-red-600"
           }\`}>
           Kualifikasi
          </Link>`;

const revertedKualifikasi = `{showKualifikasi ? (
        <Link
         href={\`/?kategori=\${kategoriAktif}&tab=kualifikasi\`}
         className={\`px-6 py-2 rounded-full font-bold transition-all text-sm border-2 \${
          tabAktif === "kualifikasi"
           ? "border-red-600 bg-red-600 text-white shadow-md"
           : "border-gray-300 bg-white text-gray-600 hover:border-red-400 hover:text-red-600"
         }\`}>
         Kualifikasi
        </Link>
       ) : (
        <span className="px-6 py-2 rounded-full font-bold text-sm border-2 border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed flex items-center gap-1.5 select-none">
         ?? Kualifikasi
        </span>
       )}`;

code = code.replace(oldKualifikasi, revertedKualifikasi);
fs.writeFileSync('app/page.tsx', code);
console.log('Reverted button.');
