const https = require('https');

const SPREADSHEET_ID = '1V2XN00xubViTBSM6Pca71N9m0Leitsxt4G_yRqbNQXg';
const RANGE = encodeURIComponent('Input Skor!A1:N4');

const fs = require('fs');
let envFile = '';
try { envFile = fs.readFileSync('.env.local', 'utf8'); } catch(e) {}
let key = '';
const match = envFile.match(/GOOGLE_API_KEY=(.*)/);
if (match) key = match[1].trim();

const url = 'https://sheets.googleapis.com/v4/spreadsheets/' + SPREADSHEET_ID + '/values/' + RANGE + '?key=' + key;

https.get(url, (res) => {
  let data = '';
  res.on('data', chunk => { data += chunk; });
  res.on('end', () => {
    console.log(data);
  });
}).on('error', err => {
  console.log('Error: ', err.message);
});
