const fs = require('fs');
let code = fs.readFileSync('app/page.tsx', 'utf8');

const regex = /const KUMPULAN_SHEET = \{[\s\S]*?\n\};\n\n/g;
code = code.replace(regex, '');

fs.writeFileSync('app/page.tsx', code);
