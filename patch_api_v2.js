const fs = require('fs');
let code = fs.readFileSync('app/api/runner-upload/route.ts', 'utf8');

const targetStr = `        action: 'runner-upload',\n        spreadsheetId: "1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8",\n        idPeserta, kategori, tahapan, ssId, fileBase64, mimeType, fileName`;
const newStr = `        action: 'runner-upload',\n        isMaster: true,\n        spreadsheetId: "1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8",\n        idPeserta, kategori, tahapan, ssId, fileBase64, mimeType, fileName`;

code = code.replace(targetStr, newStr);

fs.writeFileSync('app/api/runner-upload/route.ts', code);
console.log("Patched route.ts with isMaster: true");
