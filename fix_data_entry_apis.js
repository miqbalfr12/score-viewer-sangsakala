const fs = require('fs');

const MASTER_ID = '1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8';

// 1. Fix get-score-queue
let getQueueCode = fs.readFileSync('app/api/get-score-queue/route.ts', 'utf8');
getQueueCode = getQueueCode.replace(
  'body: JSON.stringify({action: "get-score-queue"}),',
  `body: JSON.stringify({action: "get-score-queue", isMaster: true, spreadsheetId: "${MASTER_ID}"}),`
);
fs.writeFileSync('app/api/get-score-queue/route.ts', getQueueCode);

// 2. Fix input-score
let inputScoreCode = fs.readFileSync('app/api/input-score/route.ts', 'utf8');
const oldInputStr = `action: 'input-score',\n        queueRowIndex, idPeserta, kategori, tahapan, rambahan, scores, photoUrl`;
const newInputStr = `action: 'input-score',\n        isMaster: true,\n        spreadsheetId: "${MASTER_ID}",\n        queueRowIndex, idPeserta, kategori, tahapan, rambahan, scores, photoUrl`;
inputScoreCode = inputScoreCode.replace(oldInputStr, newInputStr);
fs.writeFileSync('app/api/input-score/route.ts', inputScoreCode);

console.log("Fixed data entry APIs!");
