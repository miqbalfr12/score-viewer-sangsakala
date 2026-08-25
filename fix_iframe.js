const fs = require('fs');

// 1. Fix API to generate /preview URL
let apiCode = fs.readFileSync('app/api/get-score-queue/route.ts', 'utf8');
apiCode = apiCode.replace(
  '`https://drive.google.com/uc?export=view&id=${match[1]}`',
  '`https://drive.google.com/file/d/${match[1]}/preview`'
);
fs.writeFileSync('app/api/get-score-queue/route.ts', apiCode);

// 2. Fix UI to use iframe
let uiCode = fs.readFileSync('app/data-entry/page.tsx', 'utf8');
uiCode = uiCode.replace(
  '<img\n           src={selectedItem["URL Foto"]}\n           alt="Scorecard"\n           className="max-w-full h-auto"\n          />',
  '<iframe\n           src={selectedItem["URL Foto"]}\n           title="Scorecard"\n           className="w-full h-full border-0"\n          />'
);
fs.writeFileSync('app/data-entry/page.tsx', uiCode);

console.log("Updated to use iframe with preview URL!");
