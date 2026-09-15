import {NextResponse} from "next/server";
import {renderToBuffer} from "@react-pdf/renderer";
import {ETicketPDF} from "./ETicketPDF";
import QRCode from "qrcode";
import CryptoJS from "crypto-js";
import React from "react";
import {KUMPULAN_SHEET} from "@/lib/constants";
import {verifyRole} from "@/app/lib/auth";

const GAS_URL =
 process.env.SCORE_VIEWER_GAS_URL ||
 "https://script.google.com/macros/s/GANTI_DENGAN_URL_GAS_ANDA/exec";
const WA_BOT_URL =
 process.env.URL_WABOT || "http://localhost:3001/webhook-kirim";
const QR_SECRET =
 process.env.QR_SECRET|| "sangsakala-secure-qr-2026";
const MASTER_SPREADSHEET_ID = "1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8";
// Gunakan env var untuk Subdomain Event, fallback ke 'event'
const EVENT_SUBDOMAIN = process.env.NEXT_PUBLIC_EVENT_SUBDOMAIN || "event";
const BASE_URL = `https://${EVENT_SUBDOMAIN}.sangsakala.com`;

function getCategorySheetId(kategoriString: string): string | null {
 if (!kategoriString) return null;
 const k = kategoriString.toLowerCase();

 let matchKey = "";
 if (k.includes("u9") && k.includes("putra")) matchKey = "u9-putra";
 else if (k.includes("u9") && k.includes("putri")) matchKey = "u9-putri";
 else if (k.includes("u12") && k.includes("putra")) matchKey = "u12-putra";
 else if (k.includes("u12") && k.includes("putri")) matchKey = "u12-putri";
 else if (k.includes("u15") && k.includes("putra")) matchKey = "u15-putra";
 else if (k.includes("u15") && k.includes("putri")) matchKey = "u15-putri";
 else if (k.includes("dewasa") && k.includes("putra"))
  matchKey = "dewasa-putra";
 else if (k.includes("dewasa") && k.includes("putri"))
  matchKey = "dewasa-putri";

 if (matchKey && KUMPULAN_SHEET[matchKey]) {
  return KUMPULAN_SHEET[matchKey].id;
 }
 return null;
}

const activeValidations = new Set<string>();

export async function POST(request: Request) {
 try {
  const body = await request.json();
  const {orderId, isResend, pin} = body;

  // ── Auth: hanya role "validasi" atau master PIN ──
  const authorized = await verifyRole(pin || "", "validasi");
  if (!authorized) {
   return NextResponse.json(
    {success: false, message: "Akses ditolak. PIN tidak valid."},
    {status: 401},
   );
  }

  if (!orderId) {
   return NextResponse.json(
    {success: false, message: "Order ID harus diisi."},
    {status: 400},
   );
  }

  const lockKey = `${orderId}_${isResend ? "resend" : "validate"}`;
  if (activeValidations.has(lockKey)) {
    return NextResponse.json(
      { success: false, message: "Permintaan pengiriman untuk Order ini sedang berjalan. Mohon tunggu." },
      { status: 429 }
    );
  }
  activeValidations.add(lockKey);

  try {

  let participants: any[] | null = null;
  const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";

  // 🚀 PRIORITAS 1: sangsakala-api (PostgreSQL Single Source of Truth)
  try {
    const apiRes = await fetch(`${API_URL}/payments/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, isResend, pin }),
    });
    if (apiRes.ok) {
      const apiData = await apiRes.json();
      if (apiData.success && apiData.participants) {
        participants = apiData.participants;
      }
    } else {
      console.warn(`[validate-payment] ⚠️ sangsakala-api error (${apiRes.status}), fallback ke GAS...`);
    }
  } catch (err: any) {
    console.warn(`[validate-payment] ⚠️ Server sangsakala-api offline (${err.message}), fallback ke GAS!`);
  }

  if (!participants) {
    // 📋 FALLBACK / SISTEM LAMA: Google Apps Script
    const gasResponse = await fetch(GAS_URL, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({
        action: "validate-payment",
        orderId,
        spreadsheetId: MASTER_SPREADSHEET_ID,
        isMaster: true,
      }),
    });

    const gasText = await gasResponse.text();
    let gasData;
    try {
      gasData = JSON.parse(gasText);
    } catch (e) {
      throw new Error("Gagal terhubung ke Google Apps Script.");
    }

    if (gasData.status !== "success") {
      throw new Error(gasData.message || "Gagal memvalidasi di Google Sheets");
    }

    participants = gasData.participants;
  }

  // ── Guard: pastikan participants tidak kosong ──
  if (!participants || participants.length === 0) {
   return NextResponse.json(
    {success: false, message: "Tidak ada peserta ditemukan untuk Order ID ini."},
    {status: 404},
   );
  }

  // Ambil nomor koordinator yang benar sebagai acuan Order ini
  // Cari apakah ada field koordinatorWhatsapp yang terisi atau cari peserta yang bertindak sebagai koordinator
  let rawCoordPhone = "";
  let koordinatorName = "";

  for (const p of participants) {
    if (p["Koordinator WhatsApp"] || p["koordinatorWhatsapp"]) {
      rawCoordPhone = p["Koordinator WhatsApp"] || p["koordinatorWhatsapp"];
      koordinatorName = p["Koordinator"] || "";
      break;
    }
  }

  if (!rawCoordPhone) {
    // Fallback: cari peserta yang namanya sama dengan koordinator
    const coordMatch = participants.find(
      (p: any) =>
        p["Koordinator"] &&
        (p["Nama Atlet"] === p["Koordinator"] ||
          p["Name"] === p["Koordinator"] ||
          p["Nama Peserta"] === p["Koordinator"])
    );
    if (coordMatch) {
      rawCoordPhone = coordMatch["WhatsApp"] || coordMatch["No kontak"] || "";
      koordinatorName = coordMatch["Koordinator"] || coordMatch["Nama Atlet"] || "";
    }
  }

  if (!rawCoordPhone) {
    // Fallback terakhir: ambil dari peserta pertama
    const p0Base = participants[0];
    rawCoordPhone = p0Base["WhatsApp"] || p0Base["No kontak"] || "";
    koordinatorName =
      p0Base["Koordinator"] ||
      p0Base["Nama Atlet"] ||
      p0Base["Name"] ||
      "Koordinator";
  }

  const coordPhone = rawCoordPhone.toString().replace(/[^0-9]/g, "");

  // 1. Kirim Laporan Rekap ke Koordinator HANYA jika peserta kolektif > 1
  // Untuk individu (1 peserta), JANGAN kirim rekap terpisah agar tidak terkesan double dengan PDF E-Ticket!
  if (coordPhone && participants.length > 1) {
   let reportMsg = isResend
    ? `✅ *KIRIM ULANG E-TICKET (KOLEKTIF)*\n\n`
    : `✅ *LAPORAN PEMBAYARAN DIVALIDASI*\n\n`;
   reportMsg += isResend
    ? `Halo *${koordinatorName}*, ini adalah pengiriman ulang E-Ticket untuk Order ID *${orderId}*.\n\n`
    : `Halo *${koordinatorName}*, pembayaran untuk Order ID *${orderId}* telah berhasil divalidasi.\n\n`;
   reportMsg += `Berikut adalah daftar ${participants.length} peserta/atlet Anda:\n`;

   participants.forEach((p: any, idx: number) => {
    const nama = p["Nama Atlet"] || p["Name"] || p["Nama Peserta"] || "Peserta";
    const id = p["ID Peserta"] || "-";
    const kat = p["Kategori"] || "-";
    reportMsg += `${idx + 1}. ${nama} (${id}) - ${kat}\n`;
   });
   reportMsg += `\nCek status & cetak ulang tiket Anda di dashboard:\n`;
   reportMsg += `🔗 Dashboard Kolektif: ${BASE_URL}/dashboard?kolektif=${orderId}\n\n`;
   reportMsg += `Terima kasih!`;

   try {
     await fetch(WA_BOT_URL, {
       method: "POST",
       headers: {
         "Content-Type": "application/json",
         "x-api-key": process.env.WABOT_API_KEY || "SANGSAKALA_RAHASIA_123"
       },
       body: JSON.stringify({nomor: coordPhone, pesan: reportMsg}),
    });
   } catch (err) {
    console.error(err);
   }
  }

  // 2. Kirim PDF E-Ticket masing-masing
  for (let i = 0; i < participants.length; i++) {
   const p = participants[i];
   if (i > 0) {
    // Jeda 600ms antar pengiriman tiket agar antrean WhatsApp rapi dan tidak spamming
    await new Promise((r) => setTimeout(r, 600));
   }

   const categorySheetId =
    getCategorySheetId(p["Kategori"] || "") || MASTER_SPREADSHEET_ID;
   const qrPayload = JSON.stringify({
    id: p["ID Peserta"],
    ssId: categorySheetId,
   });
   const encryptedPayload = CryptoJS.AES.encrypt(
    qrPayload,
    QR_SECRET,
   ).toString();
   const qrDataUrl = await QRCode.toDataURL(encryptedPayload, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 500,
   });
   const pdfBuffer = await renderToBuffer(
    React.createElement(ETicketPDF, {participant: p, qrDataUrl}) as any,
   );
   const base64Pdf = pdfBuffer.toString("base64");

   const athleteName =
    p["Nama Atlet"] || p["Name"] || p["Nama Peserta"] || "Peserta";
   const cleanName = athleteName.replace(/[^a-zA-Z0-9]/g, "_");
   const rawAthletePhone = p["No kontak"] || "";
   const athletePhone = rawAthletePhone.toString().replace(/'/g, "");
   const idPeserta = p["ID Peserta"] || "-";

   let targetPhone = athletePhone;
   let extraNote = "";

   // Jika atlet tidak menyertakan nomor WA saat daftar, kirim tiketnya ke Koordinator
   if (!athletePhone || athletePhone === coordPhone) {
    targetPhone = coordPhone;
    // Hanya tambahkan note jika ini pola kolektif dan memang kosong
    if (!athletePhone && participants.length > 1) {
     extraNote = `\n\n_Catatan: Atlet ini tidak menerima etiket secara langsung karena tidak diinputkan no WhatsApp-nya ketika daftar._`;
    }
   }

   if (targetPhone) {
    try {
      await fetch(WA_BOT_URL, {
       method: "POST",
       headers: {
         "Content-Type": "application/json",
         "x-api-key": process.env.WABOT_API_KEY || "SANGSAKALA_RAHASIA_123"
       },
       body: JSON.stringify({
        nomor: targetPhone,
        pesan:
         (isResend ? `[KIRIM ULANG] ` : ``) +
         `E-Ticket: *${athleteName}* (${idPeserta})\n\nDashboard Individu: ${BASE_URL}/dashboard?peserta=${idPeserta}${extraNote}`,
        file: {
         mimetype: "application/pdf",
         filename: `E-Ticket_${cleanName}.pdf`,
         data: base64Pdf,
        },
       }),
      });
    } catch (err) {
     console.error(err);
    }
   }
  }

  return NextResponse.json({
   success: true,
   message:
    "Validasi berhasil. Status LUNAS dan Laporan/E-Ticket telah dikirim.",
  });
 } finally {
  activeValidations.delete(lockKey);
 }
 } catch (error: any) {
  console.error("Validation Error:", error);
  return NextResponse.json(
   {success: false, message: "Terjadi kesalahan internal. Coba lagi."},
   {status: 500},
  );
 }
}
