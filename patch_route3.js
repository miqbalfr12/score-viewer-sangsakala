const fs = require('fs');
let code = fs.readFileSync('app/api/validate-payment/route.ts', 'utf8');
code = code.replace(/pesan: \.*? E-Ticket/g, "pesan: \E-Ticket");
code = code.replace(/\\\\n\\\\n.*? Dashboard Individu/g, "\\n\\nDashboard Individu");
code = code.replace(/qildPeserta/g, "idPeserta"); // Also fixing typo qildPeserta -> idPeserta
fs.writeFileSync('app/api/validate-payment/route.ts', code);
