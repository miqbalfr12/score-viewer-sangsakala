const Papa = require('papaparse');

async function test() {
  const MASTER_SPREADSHEET_ID = '1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8';
  const CSV_URL = `https://docs.google.com/spreadsheets/d/${MASTER_SPREADSHEET_ID}/gviz/tq?tqx=out:csv&sheet=Pendaftaran%20Event`;
  
  try {
    const res = await fetch(CSV_URL);
    const text = await res.text();
    const { data } = Papa.parse(text, { header: true, skipEmptyLines: true });
    
    const row = data.find(r => r['ID Peserta'] === 'P-CGAS06');
    console.log("Found row:", row ? row['ID Peserta'] : 'no');
    if (row) {
      console.log("Kategori raw:", row['Kategori']);
      console.log("Kategori parsed:", row['Kategori'].toString().trim().split(/[,;\s]+/).map(k => k.trim()).filter(Boolean));
    }
  } catch(e) {
    console.error(e);
  }
}
test();
