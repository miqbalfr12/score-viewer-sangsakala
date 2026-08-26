import {NextResponse} from "next/server";
import Papa from "papaparse";

const MASTER_SPREADSHEET_ID = "1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8";
const CSV_URL = `https://docs.google.com/spreadsheets/d/${MASTER_SPREADSHEET_ID}/gviz/tq?tqx=out:csv&sheet=Pendaftaran%20Event`;

export const revalidate = 5;

export async function GET() {
 try {
  const response = await fetch(CSV_URL, {cache: "no-store"});
  if (!response.ok) {
   throw new Error(
    'Gagal mengakses Spreadsheet Master. Pastikan aksesnya "Siapa saja yang memiliki link".',
   );
  }

  const csvText = await response.text();

  const {data} = Papa.parse(csvText, {
   header: true,
   skipEmptyLines: true,
  });

  const pendingOrdersMap: Record<string, any> = {};
  const lunasOrdersMap: Record<string, any> = {};

  for (const row of data as any[]) {
   const status = (row["Status Tagihan"] || "").toString().toLowerCase();
   const bukti = row["Bukti Pembayaran"];
   const oid = row["Order ID"];

   const koordinator = row["Koordinator"] || "Anonim";
   const totalRaw = row["Total Tagihan"] || row["Total Price"] || row["Total Harga"] || "0";
   const total = parseFloat(totalRaw.toString().replace(/[^0-9]/g, "")) || 0;

   const idPeserta = row["ID Peserta"] || "-";
   const namaPeserta = row["Name"] || row["Nama Lengkap"] || row["Nama Peserta"] || row["Nama"] || "Tanpa Nama";
   const kategori = row["Kategori"] || "-";
   const noKontak = row["No WhatsApp"] || row["No WA"] || row["No HP"] || row["No Telepon"] || row["WhatsApp"] || "-";
   const kontingen = row["Asal Kontingen"] || row["Kontingen"] || row["Club/Komunitas"] || row["Klub"] || "-";
   const sekolah = row["Asal Sekolah"] || row["Sekolah"] || row["Nama Sekolah"] || "-";
   
   const pesertaData = { 
    id: idPeserta, 
    nama: namaPeserta, 
    kategori: kategori,
    noKontak,
    kontingen,
    sekolah
   };

   // Pisahkan berdasarkan Lunas atau Pending (tapi punya bukti)
   if (status === "lunas") {
    if (!lunasOrdersMap[oid]) {
     lunasOrdersMap[oid] = {
      orderId: oid,
      koordinator: koordinator,
      buktiUrl: bukti || "",
      total: total,
      statusTagihan: row["Status Tagihan"] || "",
      jumlahPeserta: 0,
      pesertaList: [],
     };
    }
    lunasOrdersMap[oid].jumlahPeserta += 1;
    lunasOrdersMap[oid].pesertaList.push(pesertaData);
   } else if (bukti && bukti.toString().trim() !== "") {
    if (!pendingOrdersMap[oid]) {
     pendingOrdersMap[oid] = {
      orderId: oid,
      koordinator: koordinator,
      buktiUrl: bukti,
      total: total,
      statusTagihan: row["Status Tagihan"] || "",
      jumlahPeserta: 0,
      pesertaList: [],
     };
    }
    pendingOrdersMap[oid].jumlahPeserta += 1;
    pendingOrdersMap[oid].pesertaList.push(pesertaData);
   }
  }

  const pendingList = Object.values(pendingOrdersMap);
  const lunasList = Object.values(lunasOrdersMap);

  return NextResponse.json({success: true, data: { pending: pendingList, lunas: lunasList }});
 } catch (error: any) {
  return NextResponse.json(
   {success: false, message: error.message},
   {status: 500},
  );
 }
}
