const fs = require('fs');
let code = fs.readFileSync('app/runner/page.tsx', 'utf8');

const oldBody = `body: JSON.stringify({
       pin,
       idPeserta: scannedId,
       kategori,
       tahapan: tahapan + " - " + rambahan,
       fileBase64: photoBase64,
       mimeType: photoMimeType,
       fileName: photoName
      })`;

const newBody = `body: JSON.stringify({
       pin,
       idPeserta: scannedId,
       kategori,
       tahapan: tahapan + " - " + rambahan,
       ssId: ssId,
       fileBase64: photoBase64,
       mimeType: photoMimeType,
       fileName: photoName
      })`;

code = code.replace(oldBody, newBody);
fs.writeFileSync('app/runner/page.tsx', code);
console.log("Successfully replaced handleSubmitScorecard body");
