const fs = require('fs');
let code = fs.readFileSync('app/api/validate-payment/route.ts', 'utf8');

// Add isResend flag extraction
code = code.replace(/const \{ orderId \} = body;/, "const { orderId, isResend } = body;");

// Fix the message logic
code = code.replace(/let reportMsg = \? \*LAPORAN PEMBAYARAN DIVALIDASI\*\\\\n\\\\n\;/g, 
  "let reportMsg = isResend ? \? *KIRIM ULANG E-TICKET (KOLEKTIF)*\\\\n\\\\n\ : \? *LAPORAN PEMBAYARAN DIVALIDASI*\\\\n\\\\n\;");

code = code.replace(/reportMsg \+= \Halo \\\*\\\$\\{koordinatorName\\}\\\*, pembayaran untuk Order ID \\\*\\\$\\{orderId\\}\\\* telah berhasil divalidasi\.\\\\n\\\\n\;/g, 
  "reportMsg += isResend ? \Halo *\\*, ini adalah pengiriman ulang E-Ticket untuk Order ID *\\*.\\\\n\\\\n\ : \Halo *\\*, pembayaran untuk Order ID *\\* telah berhasil divalidasi.\\\\n\\\\n\;");

// Wait, the single athlete one
code = code.replace(/let waMessage = \? \*PEMBAYARAN DIVALIDASI\*\\\\n\\\\n\;/g, 
  "let waMessage = isResend ? \? *KIRIM ULANG E-TICKET*\\\\n\\\\n\ : \? *PEMBAYARAN DIVALIDASI*\\\\n\\\\n\;");

code = code.replace(/waMessage \+= \Halo, pembayaran untuk \\\*\\\$\\{namaPeserta\\}\\\* \\\(\\\$\\{idPeserta\\}\\\) telah berhasil divalidasi\.\\\\n\\\\n\;/g, 
  "waMessage += isResend ? \Halo, ini adalah kiriman ulang E-Ticket untuk *\\* (\\).\\\\n\\\\n\ : \Halo, pembayaran untuk *\\* (\\) telah berhasil divalidasi.\\\\n\\\\n\;");

fs.writeFileSync('app/api/validate-payment/route.ts', code);
