const fs = require('fs');

let code = fs.readFileSync('app/runner/page.tsx', 'utf8');

// 1. Add scannedName state
code = code.replace(
  'const [scannedId, setScannedId] = useState("");',
  'const [scannedId, setScannedId] = useState("");\n  const [scannedName, setScannedName] = useState("");'
);

// 2. Modify handleQrSuccess
const targetFunctionStart = code.indexOf('const handleQrSuccess = async (encodedText: string) => {');
const targetFunctionEnd = code.indexOf('};', targetFunctionStart) + 2;

const newFunction = `const handleQrSuccess = async (encodedText: string) => {
    try {
     const decodedString = atob(encodedText);
     console.log("Decoded QR (Raw):", decodedString);
     const parts = decodedString.split("||");
  
     if (parts.length >= 2 && parts[0] === "SANGSAKALA2026") {
      const dataString = parts.slice(1).join("||");
      
      let rawTahap = "";
      let idPeserta = "";
      let _kategori = "";
      let _ssId = "";
      let _nama = "";

      try {
        const jsonData = JSON.parse(dataString);
        console.log("Parsed JSON:", jsonData);
        rawTahap = (jsonData.t || "").toUpperCase();
        idPeserta = jsonData.id || "";
        _kategori = jsonData.kat || "";
        _ssId = jsonData.ss || "";
        _nama = jsonData.n || "";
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
      setScannedName(_nama);
  
      if (rawTahap.includes("KUALIFIKASI")) setTahapan("KUALIFIKASI");
      else if (rawTahap.includes("ELIMINASI")) setTahapan("ELIMINASI");
      else setTahapan(rawTahap);
  
      setScannedError("");
      await stopScanner();
      
      // Skip form, go straight to photo
      setScanMode("photo");
     } else {
      setScannedError("QR Code tidak dikenali (Salah format/Kunci).");
     }
    } catch (err) {
     setScannedError("Gagal membaca QR Code.");
    }
   };`;

code = code.substring(0, targetFunctionStart) + newFunction + code.substring(targetFunctionEnd);

// 3. Remove "form" mode entirely
// We need to carefully remove {scanMode === "form" && ( ... )}
const formStart = code.indexOf('{scanMode === "form" && (');
if (formStart !== -1) {
  // Find the matching brace end
  let openBrackets = 0;
  let formEnd = -1;
  for (let i = formStart; i < code.length; i++) {
    if (code[i] === '{') openBrackets++;
    if (code[i] === '}') {
      openBrackets--;
      if (openBrackets === 0) {
        formEnd = i + 1;
        break;
      }
    }
  }
  if (formEnd !== -1) {
    code = code.substring(0, formStart) + code.substring(formEnd);
  }
}

// 4. Move Rambahan Select to QR Mode
const qrModeStartStr = '{scannedError && (';
const rambahanSelect = `
      <div className="absolute top-4 left-4 right-4 z-30 bg-black/80 rounded-xl p-3 border-2 border-blue-500 shadow-2xl flex flex-col items-center">
         <label className="text-blue-300 text-xs font-bold uppercase tracking-wider mb-1">
          Set Rambahan Sebelum Scan:
         </label>
         <select
          value={rambahan}
          onChange={(e) => setRambahan(e.target.value)}
          className="w-full bg-transparent text-white font-bold text-center text-lg focus:outline-none appearance-none cursor-pointer">
          <option value="Rambahan 1" className="text-black">Rambahan 1</option>
          <option value="Rambahan 2" className="text-black">Rambahan 2</option>
          <option value="Rambahan 3" className="text-black">Rambahan 3</option>
          <option value="Rambahan 4" className="text-black">Rambahan 4</option>
          <option value="Rambahan 5" className="text-black">Rambahan 5</option>
          <option value="Rambahan 6" className="text-black">Rambahan 6</option>
          <option value="Elim Rambahan 1" className="text-black">Elim Rambahan 1</option>
          <option value="Elim Rambahan 2" className="text-black">Elim Rambahan 2</option>
          <option value="Elim Rambahan 3" className="text-black">Elim Rambahan 3</option>
          <option value="Shoot Off" className="text-black">Shoot Off</option>
         </select>
      </div>
      `;
code = code.replace(qrModeStartStr, rambahanSelect + '\n      ' + qrModeStartStr);

// 5. Change "Kembali" in photo mode to go to "qr" instead of "form"
code = code.replace('onClick={() => setScanMode("form")}', 'onClick={() => setScanMode("qr")}');

// 6. Display Name in photo overlay
code = code.replace(
  '<h3 className="font-bold text-blue-400">\n       {scannedId}\n      </h3>',
  '<h3 className="font-bold text-blue-400">\n       {scannedName ? `${scannedName} (${scannedId})` : scannedId}\n      </h3>'
);

// 7. Display Name in preview overlay
code = code.replace(
  '{scannedId} ? {kategori}',
  '{scannedName ? `${scannedName} (${scannedId})` : scannedId} - {kategori}'
);

fs.writeFileSync('app/runner/page.tsx', code);
console.log("Rewrite completed successfully!");
