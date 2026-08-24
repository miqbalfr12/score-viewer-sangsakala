const fs = require("fs");
let code = fs.readFileSync("app/api/validate-payment/route.ts", "utf8");

// Add import if not exists
if (!code.includes("crypto-js")) {
 code = code.replace(
  "import QRCode from 'qrcode';",
  "import QRCode from 'qrcode';\nimport CryptoJS from 'crypto-js';",
 );
}

// Add QR_SECRET
if (!code.includes("QR_SECRET")) {
 code = code.replace(
  "const MASTER_SPREADSHEET_ID",
  "const QR_SECRET = process.env.QR_SECRET|| 'sangsakala-secure-qr-2026';\nconst MASTER_SPREADSHEET_ID",
 );
}

// Replace qrPayload assignment to add encryption
code = code.replace(
 /const qrPayload = JSON\.stringify\(\{id: p\['ID Peserta'\], ssId: categorySheetId\}\);\n\s*const qrDataUrl = await QRCode\.toDataURL\(qrPayload/g,
 "const qrPayload = JSON.stringify({id: p['ID Peserta'], ssId: categorySheetId});\n" +
  "      const encryptedPayload = CryptoJS.AES.encrypt(qrPayload, QR_SECRET).toString();\n" +
  "      const qrDataUrl = await QRCode.toDataURL(encryptedPayload",
);

fs.writeFileSync("app/api/validate-payment/route.ts", code);
console.log("Updated route.ts with encryption");
