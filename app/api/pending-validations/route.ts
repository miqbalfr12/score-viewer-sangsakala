import {NextResponse} from "next/server";
import Papa from "papaparse";
import {verifyRole} from "@/app/lib/auth";

const MASTER_SPREADSHEET_ID = "1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8";
const CSV_URL = `https://docs.google.com/spreadsheets/d/${MASTER_SPREADSHEET_ID}/gviz/tq?tqx=out:csv&sheet=Pendaftaran%20Event`;

export const revalidate = 5;

export async function GET(request: Request) {
 // ── Auth: PIN dikirim via header x-pin ──
 const pin = request.headers.get("x-pin") || "";
 const authorized = await verifyRole(pin, "validasi");
 if (!authorized) {
  return NextResponse.json(
   {success: false, message: "Akses ditolak. PIN tidak valid."},
   {status: 401},
  );
 }

  const { searchParams } = new URL(request.url);
  const host = request.headers.get("host") || "";
  const isSelekcab = host.toLowerCase().includes("selekcab") || host.toLowerCase().includes("scoring-day");
  const eventSlug = searchParams.get("event") || searchParams.get("eventSlug") || (isSelekcab ? "scoring-day-selekcab-garut-2026" : "indonesia-horsebow-competition-2026");

  try {
    // 🚀 PRIORITAS 1: sangsakala-api (PostgreSQL Kilat < 20ms)
    const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";

    try {
      const apiRes = await fetch(`${API_URL}/payments/pending?event=${eventSlug}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "x-pin": pin,
        },
        cache: "no-store",
      });
      if (apiRes.ok) {
        const apiData = await apiRes.json();
        return NextResponse.json(apiData);
      }
      console.warn(`[pending-validations] ⚠️ sangsakala-api error (${apiRes.status}), fallback ke Google Sheets...`);
    } catch (err: any) {
      console.warn(`[pending-validations] ⚠️ Server sangsakala-api offline (${err.message}), fallback ke Google Sheets!`);
    }

    // 📋 FALLBACK / SISTEM LAMA: Google Sheets CSV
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
  const belumBayarMap: Record<string, any> = {};
  const ditolakOrdersMap: Record<string, any> = {};

  for (const row of data as any[]) {
   const status = (row["Status Tagihan"] || "").toString().toLowerCase();
   const bukti = row["Bukti Pembayaran"];
   const oid = row["Order ID"];
   const tipe = row["Tipe"];

   const koordinator = row["Koordinator"] || "Anonim";
   const totalRaw =
    row["Total Tagihan"] || row["Total Price"] || row["Total Harga"] || "0";
   const total = parseFloat(totalRaw.toString().replace(/[^0-9]/g, "")) || 0;
   const email = row["Email"] || "-";

   const idPeserta = row["ID Peserta"] || "-";
   const namaPeserta =
    row["Name"] ||
    row["Nama Lengkap"] ||
    row["Nama Peserta"] ||
    row["Nama"] ||
    "Tanpa Nama";
   const kategori = row["Kategori"] || "-";
   const noKontak =
    row["No WhatsApp"] ||
    row["No WA"] ||
    row["No HP"] ||
    row["No Telepon"] ||
    row["WhatsApp"] ||
    "-";
   const kontingen =
    row["Asal Kontingen"] ||
    row["Kontingen"] ||
    row["Club/Komunitas"] ||
    row["Klub"] ||
    "-";
   const sekolah =
    row["Asal Sekolah"] || row["Sekolah"] || row["Nama Sekolah"] || "-";

   // Hitung jumlah slot (peserta / official) berdasarkan koma
   const kategoriArray = kategori
    .split(",")
    .map((k: string) => k.trim().toLowerCase())
    .filter(Boolean);
   let slotsPeserta = 0;
   let slotsOfficial = 0;
   for (const k of kategoriArray) {
    if (k.includes("official") || k.includes("pendamping")) {
     slotsOfficial += 1;
    } else if (k !== "-" && k !== "") {
     slotsPeserta += 1;
    }
   }

   const pesertaData = {
    id: idPeserta,
    nama: namaPeserta,
    kategori: kategori,
    noKontak,
    kontingen,
    sekolah,
    slotsPeserta,
    slotsOfficial,
   };

   // Pisahkan berdasarkan Lunas, Ditolak, atau Pending (tapi punya bukti)
   if (status === "lunas") {
    if (!lunasOrdersMap[oid]) {
     lunasOrdersMap[oid] = {
      orderId: oid,
      tipe: tipe,
      koordinator: koordinator,
      buktiUrl: bukti || "",
      total: total,
      statusTagihan: row["Status Tagihan"] || "",
      jumlahPeserta: 0,
      jumlahSlotsPeserta: 0,
      jumlahSlotsOfficial: 0,
      pesertaList: [],
      email,
     };
    }
    lunasOrdersMap[oid].jumlahPeserta += 1;
    lunasOrdersMap[oid].jumlahSlotsPeserta += slotsPeserta;
    lunasOrdersMap[oid].jumlahSlotsOfficial += slotsOfficial;
    lunasOrdersMap[oid].pesertaList.push(pesertaData);
   } else if (status === "ditolak") {
    if (!ditolakOrdersMap[oid]) {
     ditolakOrdersMap[oid] = {
      orderId: oid,
      tipe: tipe,
      koordinator: koordinator,
      buktiUrl: bukti || "",
      total: total,
      statusTagihan: "Ditolak",
      jumlahPeserta: 0,
      jumlahSlotsPeserta: 0,
      jumlahSlotsOfficial: 0,
      pesertaList: [],
      email,
     };
    }
    ditolakOrdersMap[oid].jumlahPeserta += 1;
    ditolakOrdersMap[oid].jumlahSlotsPeserta += slotsPeserta;
    ditolakOrdersMap[oid].jumlahSlotsOfficial += slotsOfficial;
    ditolakOrdersMap[oid].pesertaList.push(pesertaData);
   } else if (bukti && bukti.toString().trim() !== "") {
    if (!pendingOrdersMap[oid]) {
     pendingOrdersMap[oid] = {
      orderId: oid,
      tipe: tipe,
      koordinator: koordinator,
      buktiUrl: bukti,
      total: total,
      statusTagihan: row["Status Tagihan"] || "",
      jumlahPeserta: 0,
      jumlahSlotsPeserta: 0,
      jumlahSlotsOfficial: 0,
      pesertaList: [],
      email,
     };
    }
    pendingOrdersMap[oid].jumlahPeserta += 1;
    pendingOrdersMap[oid].jumlahSlotsPeserta += slotsPeserta;
    pendingOrdersMap[oid].jumlahSlotsOfficial += slotsOfficial;
    pendingOrdersMap[oid].pesertaList.push(pesertaData);
   } else {
    if (!belumBayarMap[oid]) {
     belumBayarMap[oid] = {
      orderId: oid,
      tipe: tipe,
      koordinator: koordinator,
      buktiUrl: "",
      total: total,
      statusTagihan: row["Status Tagihan"] || "Belum Pembayaran",
      jumlahPeserta: 0,
      jumlahSlotsPeserta: 0,
      jumlahSlotsOfficial: 0,
      pesertaList: [],
      email,
     };
    }
    belumBayarMap[oid].jumlahPeserta += 1;
    belumBayarMap[oid].jumlahSlotsPeserta += slotsPeserta;
    belumBayarMap[oid].jumlahSlotsOfficial += slotsOfficial;
    belumBayarMap[oid].pesertaList.push(pesertaData);
   }
  }

   let lunasOrderSeq = 0;
   for (const oid in lunasOrdersMap) {
     lunasOrdersMap[oid].noUrut = ++lunasOrderSeq;
   }

   const pendingList = Object.values(pendingOrdersMap);
   const lunasList = Object.values(lunasOrdersMap);
   const belumBayarList = Object.values(belumBayarMap);
   const ditolakList = Object.values(ditolakOrdersMap);

  return NextResponse.json({
   success: true,
   data: {
    pending: pendingList,
    lunas: lunasList,
    belumBayar: belumBayarList,
    ditolak: ditolakList,
   },
  });
 } catch (error: any) {
  console.error("pending-validations error:", error);
  return NextResponse.json(
   {success: false, message: "Terjadi kesalahan internal."},
   {status: 500},
  );
 }
}
