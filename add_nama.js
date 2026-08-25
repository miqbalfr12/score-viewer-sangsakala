const fs = require('fs');

// 1. Update app/runner/page.tsx
let runnerCode = fs.readFileSync('app/runner/page.tsx', 'utf8');
runnerCode = runnerCode.replace(
  /idPeserta:\s*scannedId,/,
  'idPeserta: scannedId,\n       namaPeserta: scannedName,'
);
fs.writeFileSync('app/runner/page.tsx', runnerCode);

// 2. Update app/api/runner-upload/route.ts
let apiCode = fs.readFileSync('app/api/runner-upload/route.ts', 'utf8');
apiCode = apiCode.replace(
  /const { pin, idPeserta, kategori/g,
  'const { pin, idPeserta, namaPeserta, kategori'
);
apiCode = apiCode.replace(
  /idPeserta, kategori, tahapan, ssId/g,
  'idPeserta, namaPeserta, kategori, tahapan, ssId'
);
fs.writeFileSync('app/api/runner-upload/route.ts', apiCode);

console.log("Frontend and API patched to include namaPeserta!");
