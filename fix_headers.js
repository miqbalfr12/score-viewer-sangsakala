const fs = require('fs');
let code = fs.readFileSync('app/api/get-score-queue/route.ts', 'utf8');

code = code.replace(
  'const csvUrl = `https://docs.google.com/spreadsheets/d/${MASTER_ID}/gviz/tq?tqx=out:csv&sheet=Antrean+Skor`;',
  'const csvUrl = `https://docs.google.com/spreadsheets/d/${MASTER_ID}/gviz/tq?tqx=out:csv&sheet=Antrean+Skor&headers=1`;'
);

fs.writeFileSync('app/api/get-score-queue/route.ts', code);
console.log("Added headers=1 to gviz URL!");
