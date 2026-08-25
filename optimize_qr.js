const fs = require('fs');
let code = fs.readFileSync('app/runner/page.tsx', 'utf8');

code = code.replace(
  'fps: 15,',
  'fps: 10, // Turunkan sedikit agar CPU tidak ngos-ngosan\n       qrbox: { width: 300, height: 300 }, // HANYA scan area tengah (SANGAT mempercepat!)'
);

fs.writeFileSync('app/runner/page.tsx', code);
console.log("Optimized QR settings!");
