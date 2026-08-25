const fs = require('fs');
let code = fs.readFileSync('app/runner/page.tsx', 'utf8');

// Add ssId state
code = code.replace(
  'const [tahapan, setTahapan] = useState("KUALIFIKASI");',
  'const [tahapan, setTahapan] = useState("KUALIFIKASI");\n const [ssId, setSsId] = useState("");'
);

// Update handleQrSuccess
const oldQrSuccess = `const handleQrSuccess = async (encodedText: string) => {
    try {
     const decodedString = atob(encodedText);
     const parts = decodedString.split("||");
  
     if (parts.length >= 2 && parts[0] === "SANGSAKALA2026") {
      const qrData = parts[1].split("_");
      if (qrData.length < 3) throw new Error("Format QR tidak lengkap.");
  
      const rawTahap = qrData[0].toUpperCase();
      const idPeserta = qrData[1];
      const _kategori = qrData[2];
  
      setScannedId(idPeserta);
      setKategori(_kategori);
  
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

const newQrSuccess = `const handleQrSuccess = async (encodedText: string) => {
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
        // Coba format JSON (Format Baru)
        const jsonData = JSON.parse(dataString);
        rawTahap = jsonData.t.toUpperCase();
        idPeserta = jsonData.id;
        _kategori = jsonData.kat;
        _ssId = jsonData.ss || "";
      } catch(e) {
        // Fallback Format Lama (Split "_")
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

code = code.replace(oldQrSuccess, newQrSuccess);

// Update handleSubmitScorecard to include ssId
code = code.replace(
  'tahapan,\n       fileBase64: photoBase64,\n       mimeType: photoMimeType,\n       fileName: photoName\n      })',
  'tahapan,\n       ssId,\n       fileBase64: photoBase64,\n       mimeType: photoMimeType,\n       fileName: photoName\n      })'
);

fs.writeFileSync('app/runner/page.tsx', code);
console.log('Runner updated.');
