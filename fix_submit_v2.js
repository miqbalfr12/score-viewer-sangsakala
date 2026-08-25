const fs = require('fs');
let code = fs.readFileSync('app/runner/page.tsx', 'utf8');

// Replace with regex to avoid missing commas or spaces
code = code.replace(
  /tahapan:\s*tahapan\s*\+\s*" - "\s*\+\s*rambahan,/,
  'tahapan: tahapan + " - " + rambahan,\n       ssId: ssId,'
);

fs.writeFileSync('app/runner/page.tsx', code);
console.log("Successfully replaced handleSubmitScorecard body WITH REGEX!");
