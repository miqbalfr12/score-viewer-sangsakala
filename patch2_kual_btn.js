const fs = require('fs');
let code = fs.readFileSync('app/page.tsx', 'utf8');

const regex = /\{showKualifikasi \? \(\s*<Link\s*href=\{\`\/\?kategori=\$\{kategoriAktif\}&tab=kualifikasi\`\}[\s\S]*?<\/span>\s*\)\}/;

const newKualifikasi = `<Link
         href={\`/?kategori=\${kategoriAktif}&tab=kualifikasi\`}
         className={\`px-6 py-2 rounded-full font-bold transition-all text-sm border-2 \${
          tabAktif === "kualifikasi"
           ? "border-red-600 bg-red-600 text-white shadow-md"
           : "border-gray-300 bg-white text-gray-600 hover:border-red-400 hover:text-red-600"
         }\`}>
         Kualifikasi
        </Link>`;

if (regex.test(code)) {
  code = code.replace(regex, newKualifikasi);
  fs.writeFileSync('app/page.tsx', code);
  console.log('Patch complete.');
} else {
  console.log('Regex did not match.');
}
