import {NextResponse} from "next/server";
import Papa from "papaparse";

const MASTER_SPREADSHEET_ID = '1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8';
const CSV_URL = `https://docs.google.com/spreadsheets/d/${MASTER_SPREADSHEET_ID}/gviz/tq?tqx=out:csv&sheet=Data%20Panitia`;

export async function POST(req: Request) {
 try {
  const {pin, role} = await req.json();
  const MASTER_PIN = process.env.MASTER_PIN || "082026";
  
  // 1. Cek Master PIN (Bypass darurat)
  if (pin === MASTER_PIN) {
   return NextResponse.json({
    success: true, 
    nama: "Admin Master", 
    role: role
   });
  }

  // 2. Ambil data dari Spreadsheet Master -> Tab "Data Panitia"
  try {
   const response = await fetch(CSV_URL + '&cb=' + Date.now(), { cache: 'no-store' });
   if (!response.ok) {
     throw new Error("Gagal mengakses Spreadsheet Data Panitia");
   }
   
   const csvText = await response.text();
   const parsed = Papa.parse(csvText, { header: true, skipEmptyLines: true });
   const panitiaList = parsed.data as any[];

   // 3. Cari panitia berdasarkan PIN
   const matchedPanitia = panitiaList.find(p => p["PIN"]?.toString().trim() === pin.toString().trim());

   if (!matchedPanitia) {
    return NextResponse.json(
     {success: false, message: "PIN tidak terdaftar di Data Panitia"},
     {status: 401}
    );
   }

   // 4. Cek Status Aktif (Jika kolom Status ada)
   const status = (matchedPanitia["Status"] || "").toString().toLowerCase().trim();
   if (status && status !== "aktif" && status !== "active") {
    return NextResponse.json(
     {success: false, message: "PIN Anda sedang dinonaktifkan oleh Admin"},
     {status: 401}
    );
   }

   // 5. Cek kecocokan Role
   // Misal req role = "data-entry", di sheet role = "data-entry"
   const dbRole = (matchedPanitia["Role"] || matchedPanitia["Peran"] || "").toString().toLowerCase().trim();
   
   // Kita izinkan jika role di DB mencakup role yang diminta, atau jika dia admin
   if (dbRole === role.toLowerCase() || dbRole === "admin") {
    return NextResponse.json({
     success: true, 
     nama: matchedPanitia["Nama"] || matchedPanitia["Nama Panitia"] || "Panitia",
     role: dbRole
    });
   } else {
    return NextResponse.json(
     {success: false, message: `Akses ditolak. Anda terdaftar sebagai ${dbRole.toUpperCase()}, bukan ${role.toUpperCase()}`},
     {status: 403}
    );
   }

  } catch (sheetError) {
   // Fallback ke PIN environment variables JIKA gagal fetch spreadsheet (antisipasi error)
   console.error("Gagal verifikasi dari sheet, menggunakan fallback ENV", sheetError);
   
   let validPin = "123456";
   if (role === "absen") validPin = process.env.PIN_ABSEN || "123456";
   else if (role === "runner") validPin = process.env.PIN_RUNNER || "123456";
   else if (role === "data-entry") validPin = process.env.PIN_DATA_ENTRY || "123456";
   else if (role === "validasi") validPin = process.env.PIN_VALIDASI || "123456";

   if (pin === validPin) {
    return NextResponse.json({success: true, nama: `Petugas ${role}`, role: role});
   }
   
   return NextResponse.json(
    {success: false, message: "PIN salah"},
    {status: 401}
   );
  }

 } catch (err) {
  return NextResponse.json({success: false}, {status: 500});
 }
}
