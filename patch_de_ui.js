const fs = require('fs');

let code = fs.readFileSync('app/data-entry/page.tsx', 'utf8');

// Sidebar
code = code.replace(
  '<strong className="text-gray-900">{item["ID Peserta"]}</strong>',
  '<strong className="text-gray-900">{item["Nama Peserta"] || item["ID Peserta"]} <span className="text-xs text-gray-400">({item["ID Peserta"]})</span></strong>'
);

// Main Form
code = code.replace(
  '<p className="font-bold text-lg text-gray-900">\n           {selectedItem["ID Peserta"]}\n           </p>',
  '<p className="font-bold text-lg text-gray-900">\n           {selectedItem["Nama Peserta"] || ""} <span className="text-gray-500 text-sm">({selectedItem["ID Peserta"]})</span>\n           </p>'
);

fs.writeFileSync('app/data-entry/page.tsx', code);
console.log("Patched UI!");
