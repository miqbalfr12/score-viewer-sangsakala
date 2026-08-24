import {NextResponse} from "next/server";
import Papa from "papaparse";

const MASTER_SPREADSHEET_ID = "1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8";
const CSV_URL = `https://docs.google.com/spreadsheets/d/${MASTER_SPREADSHEET_ID}/gviz/tq?tqx=out:csv&sheet=Pendaftaran%20Event`;

export const revalidate = 0;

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
  const pendingList: any[] = [];

  for (const row of data as any[]) {
   const status = (row["Status Tagihan"] || "").toString().toLowerCase();
   const bukti = row["Bukti Pembayaran"];
   const oid = row["Order ID"];

   const koordinator = row["Koordinator"] || "Anonim";
   const totalRaw =
    row["Total Tagihan"] || row["Total Price"] || row["Total Harga"] || "0";
   const total = parseFloat(totalRaw.toString().replace(/[^0-9]/g, "")) || 0;

   // Cari yang statusnya BUKAN Lunas, tapi sudah punya Bukti Pembayaran
   if (status !== "lunas" && bukti && bukti.toString().trim() !== "") {
    if (!pendingOrdersMap[oid]) {
     pendingOrdersMap[oid] = {
      orderId: oid,
      koordinator: koordinator,
      buktiUrl: bukti,
      total: total,
      statusTagihan: row["Status Tagihan"] || "",
      jumlahPeserta: 0,
     };
    }
    pendingOrdersMap[oid].jumlahPeserta += 1;
   }
  }

  for (const key in pendingOrdersMap) {
   pendingList.push(pendingOrdersMap[key]);
  }

  return NextResponse.json({success: true, data: pendingList});
 } catch (error: any) {
  return NextResponse.json(
   {success: false, message: error.message},
   {status: 500},
  );
 }
}
