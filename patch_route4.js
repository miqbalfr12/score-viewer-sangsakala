const fs = require('fs');
let code = fs.readFileSync('app/api/validate-payment/route.ts', 'utf8');

code = code.replace(/participants\.forEach\(\(p, idx\) => \{/g, "participants.forEach((p: any, idx: number) => {");
code = code.replace(/React\.createElement\(ETicketPDF, \{ participant: p, qrDataUrl \}\)/g, "React.createElement(ETicketPDF, { participant: p, qrDataUrl }) as any");

fs.writeFileSync('app/api/validate-payment/route.ts', code);
