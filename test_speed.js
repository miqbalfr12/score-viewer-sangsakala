const https = require('https');

async function test() {
  const url = `https://socket.sangsakala.com/proxy?url=https%3A%2F%2Fsheets.googleapis.com%2Fv4%2Fspreadsheets%2F1KTwsvCBCCTvLkc4uMrqUQ-num83e-UF2CM77hi_CN0M%2Fvalues%2FInput%2520Skor!A%3AZZ%3Fkey%3DAIzaSyD_6RMqb_sEMLc8aX7dSg3XXY1mz6s3wpU`;
  
  const start = Date.now();
  const res = await fetch(url);
  const text = await res.text();
  const end = Date.now();
  
  console.log(`Time: ${end - start}ms`);
  console.log(`Size: ${(text.length / 1024).toFixed(2)} KB`);
}
test();
