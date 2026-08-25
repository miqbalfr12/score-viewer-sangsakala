const fs = require('fs');
let code = fs.readFileSync('app/runner/page.tsx', 'utf8');

code = code.replace(
  'fps: 10, // Turunkan sedikit agar CPU tidak ngos-ngosan\n       qrbox: { width: 300, height: 300 }, // HANYA scan area tengah (SANGAT mempercepat!)',
  'fps: 10, // Frame diturunkan sedikit agar CPU lokal tidak ngos-ngosan'
);

fs.writeFileSync('app/runner/page.tsx', code);
console.log("Reverted qrbox setting!");
