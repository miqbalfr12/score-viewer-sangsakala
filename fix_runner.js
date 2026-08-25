const fs = require('fs');
let code = fs.readFileSync('app/runner/page.tsx', 'utf8');

const targetFunctionStart = code.indexOf('const handleQrSuccess = async (encodedText: string) => {');
const targetFunctionEnd = code.indexOf('};', targetFunctionStart) + 2;

if (targetFunctionStart === -1) {
    console.error("Function not found!");
    process.exit(1);
}

const oldFunction = code.substring(targetFunctionStart, targetFunctionEnd);
console.log("Found old function length:", oldFunction.length);

const newFunction = `const handleQrSuccess = async (encodedText: string) => {
    try {
     const decodedString = atob(encodedText);
     const parts = decodedString.split("||");
  
     if (parts.length >= 2 && parts[0] === "SANGSAKALA2026") {
      const dataString = parts.slice(1).join("||");
      
      let rawTahap = "";
      let idPeserta = "";
      let _kategori = "";
      let _ssId = "";

      try {
        const jsonData = JSON.parse(dataString);
        rawTahap = (jsonData.t || "").toUpperCase();
        idPeserta = jsonData.id || "";
        _kategori = jsonData.kat || "";
        _ssId = jsonData.ss || "";
      } catch(e) {
        const qrData = dataString.split("_");
        if (qrData.length < 3) throw new Error("Format QR tidak lengkap.");
        rawTahap = qrData[0].toUpperCase();
        idPeserta = qrData[1];
        _kategori = qrData[2];
      }
  
      setScannedId(idPeserta);
      setKategori(_kategori);
      setSsId(_ssId);
  
      if (rawTahap.includes("KUALIFIKASI")) setTahapan("KUALIFIKASI");
      else if (rawTahap.includes("ELIMINASI")) setTahapan("ELIMINASI");
      else setTahapan(rawTahap);
  
      setScannedError("");
      await stopScanner();
      setScanMode("form");
     } else {
      setScannedError("QR Code tidak dikenali (Salah format/Kunci).");
     }
    } catch (err) {
     setScannedError("Gagal membaca QR Code.");
    }
   };`;

code = code.substring(0, targetFunctionStart) + newFunction + code.substring(targetFunctionEnd);

fs.writeFileSync('app/runner/page.tsx', code);
console.log("Successfully replaced handleQrSuccess");
