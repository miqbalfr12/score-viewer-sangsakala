const fs = require('fs');

async function test() {
  const MASTER_SPREADSHEET_ID = '1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8';
  const API_KEY = process.env.GOOGLE_API_KEY;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${MASTER_SPREADSHEET_ID}/values/Pendaftaran Event!A:ZZ?key=${API_KEY}`;
  
  // Need the actual API_KEY for the script to work, or use the proxy
  const proxyUrl = `https://socket.sangsakala.com/proxy?url=${encodeURIComponent(url)}`;
  
  try {
    const res = await fetch(proxyUrl);
    const json = await res.json();
    const rows = json.values;
    if (!rows) return console.log('no rows');
    
    let idCol = -1, katCol = -1;
    const h = rows[0].map(x => x.toLowerCase().trim());
    idCol = h.indexOf("id peserta");
    katCol = h.indexOf("kategori");
    
    console.log("Headers:", h);
    
    const row = rows.find(r => r[idCol] === 'P-R9FEWP');
    console.log("Found row:", row ? row[idCol] : 'no');
    if (row) {
      console.log("Kategori raw:", row[katCol]);
      console.log("Kategori parsed:", row[katCol].toString().trim().split(/[,;\s]+/).map(k => k.trim()).filter(Boolean));
    }
  } catch(e) {
    console.error(e);
  }
}
test();
