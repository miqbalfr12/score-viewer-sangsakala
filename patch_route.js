const fs = require("fs");

let code = fs.readFileSync("app/api/validate-payment/route.ts", "utf8");

// Step 1: Replace filename
code = code.replace(
 /filename: \E-Ticket_\\\$\\{p\['ID Peserta'\]\\}\.pdf\,/,
 "filename: \E-Ticket_.pdf\,",
);

// Step 2: Replace waMessage logic
const oldWaMessage =
 "let waMessage = \? *PEMBAYARAN DIVALIDASI*\\n\\n\;\\n" +
 "        waMessage += \Halo, pembayaran untuk ID Peserta *\\* (\\) telah berhasil divalidasi.\\n\\n\;\\n" +
 "        waMessage += \Terlampir adalah E-Ticket Anda. Silakan tunjukkan QR Code pada ID Card ini di lokasi pendaftaran ulang / absensi.\\n\\n\;\\n" +
 "        waMessage += \Terima kasih!\;";

const newWaMessage =
 "const namaPeserta = p['Name'] || p['Nama Peserta'] || p['Nama'] || p['Koordinator'] || 'Peserta';\n" +
 "        const idPeserta = p['ID Peserta'] || '-';\n" +
 "        const orderId = p['Order ID'] || '';\n\n" +
 "        let waMessage = \? *PEMBAYARAN DIVALIDASI*\\n\\n\;\n" +
 "        waMessage += \Halo, pembayaran untuk *\\* (\\) telah berhasil divalidasi.\\n\\n\;\n" +
 "        waMessage += \Terlampir adalah E-Ticket Anda. Silakan tunjukkan QR Code pada ID Card ini di lokasi pendaftaran ulang / absensi.\\n\\n\;\n" +
 "        waMessage += \Cek status & cetak ulang tiket kapan saja di dashboard:\\n\;\n" +
 "        waMessage += \?? Dashboard Peserta: https://sangsakala.com/dashboard?peserta=\\\\n\;\n" +
 "        if (orderId && orderId.startsWith('ORD')) {\n" +
 "          waMessage += \?? Dashboard Kolektif: https://sangsakala.com/dashboard?kolektif=\\\\n\\n\;\n" +
 "        } else {\n" +
 "          waMessage += \\\n\;\n" +
 "        }\n" +
 "        waMessage += \Terima kasih!\;";

code = code.replace(oldWaMessage, newWaMessage);

fs.writeFileSync("app/api/validate-payment/route.ts", code);
console.log("Updated route.ts");
