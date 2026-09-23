import {NextResponse} from "next/server";
import {renderToBuffer} from "@react-pdf/renderer";
import {ETicketPDF} from "./ETicketPDF";
import QRCode from "qrcode";
import CryptoJS from "crypto-js";
import React from "react";
import {KUMPULAN_SHEET} from "@/lib/constants";
import {verifyRole} from "@/app/lib/auth";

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

  const targetId = (orderId || "").trim();
  if (!targetId) {
   return NextResponse.json(
    {success: false, message: "Order ID atau ID Peserta harus diisi."},
    {status: 400},
   );
  }

  const lockKey = `${targetId}_${isResend ? "resend" : "validate"}`;
  if (activeValidations.has(lockKey)) {
    return NextResponse.json(
      { success: false, message: "Permintaan pengiriman untuk Order/Peserta ini sedang berjalan. Mohon tunggu." },
      { status: 429 }
    );
  }
  activeValidations.add(lockKey);

  try {
    let participants: any[] = [];
    const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";

    // 🚀 Backend sangsakala-api (PostgreSQL Single Source of Truth)
    try {
      const clientIp =
        request.headers.get("x-forwarded-for") ||
        request.headers.get("cf-connecting-ip") ||
        request.headers.get("x-real-ip") ||
        "";

      const apiRes = await fetch(`${API_URL}/payments/validate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(clientIp ? { "x-forwarded-for": clientIp } : {}),
        },
        body: JSON.stringify({ orderId: targetId, isResend, pin }),
      });

      const apiData = await apiRes.json().catch(() => null);
      if (!apiRes.ok || !apiData?.success) {
        return NextResponse.json(
          { success: false, message: apiData?.message || `Gagal validasi di server backend (${apiRes.status})` },
          { status: apiRes.status || 500 }
        );
      }

      participants = apiData.participants || [];
    } catch (err: any) {
      console.error("❌ [validate-payment] Gagal menghubungi backend API:", err);
      return NextResponse.json(
        { success: false, message: `Gagal menghubungi backend sangsakala-api: ${err.message}` },
        { status: 502 }
      );
    }

    // ── Guard: pastikan participants tidak kosong ──
    if (!participants || participants.length === 0) {
      return NextResponse.json(
        { success: false, message: `Tidak ada peserta ditemukan untuk Order ID / ID Peserta: "${targetId}".` },
        { status: 404 }
      );
    }

    // Ambil nomor koordinator yang benar sebagai acuan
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
      const p0Base = participants[0];
      rawCoordPhone = p0Base["WhatsApp"] || p0Base["No kontak"] || "";
      koordinatorName = p0Base["Koordinator"] || p0Base["Nama Atlet"] || p0Base["Name"] || "Koordinator";
    }

    const coordPhone = rawCoordPhone.toString().replace(/\D/g, "");
    const isSingleParticipant = targetId.startsWith("P-") || participants.length === 1;

    const host = request.headers.get("host") || "";
    const isSelekcab = host.toLowerCase().includes("selekcab") || host.toLowerCase().includes("scoring-day") || Boolean(participants[0]?.eventSlug?.includes("selekcab"));
    const currentEventName = participants[0]?.eventName || (isSelekcab ? "Scoring Day dan SELEKCAB FESPATI Garut 2026" : "Indonesia Horsebow Competition 2026");
    const currentEventSlug = participants[0]?.eventSlug || (isSelekcab ? "scoring-day-selekcab-garut-2026" : "indonesia-horsebow-competition-2026");
    const eventBaseUrl = `https://${currentEventSlug}.sangsakala.com`;

    // 1. Kirim Laporan Rekap ke Koordinator HANYA jika kolektif (> 1 peserta) dan bukan resend per-peserta
    if (coordPhone && participants.length > 1 && !targetId.startsWith("P-")) {
      let reportMsg = isResend
        ? `✅ *KIRIM ULANG E-TICKET (KOLEKTIF)*\n\n`
        : `✅ *LAPORAN PEMBAYARAN DIVALIDASI*\n\n`;
      reportMsg += isResend
        ? `Halo *${koordinatorName}*, ini adalah pengiriman ulang E-Ticket untuk Order ID *${targetId}*.\n\n`
        : `Halo *${koordinatorName}*, pembayaran untuk Order ID *${targetId}* telah berhasil divalidasi.\n\n`;
      reportMsg += `Berikut adalah daftar ${participants.length} peserta/atlet Anda:\n`;

      participants.forEach((p: any, idx: number) => {
        const nama = p["Nama Atlet"] || p["Name"] || p["Nama Peserta"] || "Peserta";
        const id = p["ID Peserta"] || "-";
        const kat = p["Kategori"] || "-";
        reportMsg += `${idx + 1}. ${nama} (${id}) - ${kat}\n`;
      });
      reportMsg += `\nCek status & cetak ulang tiket Anda di dashboard:\n`;
      reportMsg += `🔗 Dashboard Kolektif: ${eventBaseUrl}/dashboard?kolektif=${targetId}\n\n`;
      reportMsg += `Terima kasih!`;

      try {
        await fetch(WA_BOT_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": process.env.WABOT_API_KEY || "SANGSAKALA_RAHASIA_123"
          },
          body: JSON.stringify({ nomor: coordPhone, pesan: reportMsg }),
        });
      } catch (err) {
        console.error("Gagal kirim rekap koordinator:", err);
      }
    }

    // 2. Kirim PDF E-Ticket LANGSUNG KE PESERTA MASING-MASING
    for (let i = 0; i < participants.length; i++) {
      const p = participants[i];
      if (i > 0) {
        // Jeda 800ms antar pengiriman tiket agar antrean WhatsApp rapi dan stabil
        await new Promise((r) => setTimeout(r, 800));
      }

      const categorySheetId = getCategorySheetId(p["Kategori"] || "") || MASTER_SPREADSHEET_ID;
      const qrPayload = JSON.stringify({
        id: p["ID Peserta"],
        ssId: categorySheetId,
      });
      const encryptedPayload = CryptoJS.AES.encrypt(qrPayload, QR_SECRET).toString();
      const qrDataUrl = await QRCode.toDataURL(encryptedPayload, {
        errorCorrectionLevel: "M",
        margin: 1,
        width: 500,
      });
      const pdfBuffer = await renderToBuffer(
        React.createElement(ETicketPDF, { participant: p, qrDataUrl, eventName: currentEventName }) as any,
      );
      const base64Pdf = pdfBuffer.toString("base64");

      const athleteName = p["Nama Atlet"] || p["Name"] || p["Nama Peserta"] || "Peserta";
      const cleanName = athleteName.replace(/[^a-zA-Z0-9]/g, "_");
      const rawAthletePhone = (p["WhatsApp"] || p["No kontak"] || "").toString().replace(/\D/g, "");
      const idPeserta = p["ID Peserta"] || "-";

      // Prioritas: Kirim ke nomor WhatsApp peserta masing-masing!
      // Hanya jika peserta tidak memiliki nomor WA, fallback ke koordinator
      let targetPhone = rawAthletePhone;
      let extraNote = "";

      if (!targetPhone || targetPhone.length < 9) {
        targetPhone = coordPhone;
        if (participants.length > 1) {
          extraNote = `\n\n_Catatan: Tiket ini dikirimkan ke Koordinator karena no WhatsApp peserta (${athleteName}) tidak tercantum saat pendaftaran._`;
        }
      }

      if (targetPhone) {
        try {
          const tiketPesan =
            (isResend ? `[KIRIM ULANG] ` : ``) +
            `*E-TICKET RESMI ${currentEventName.toUpperCase()}*\n\n` +
            `👤 Nama Atlet: *${athleteName}*\n` +
            `🆔 ID Peserta: *${idPeserta}*\n` +
            `🏹 Kategori: *${p["Kategori"] || "-"}*\n` +
            `🎯 G-BT: *${p["gbtKualLabel"] || "Sesuai Jadwal"}*\n\n` +
            `Lihat detail tiket, barcode & cetak mandiri di Dashboard:\n` +
            `🔗 ${eventBaseUrl}/dashboard?peserta=${idPeserta}${extraNote}\n\n` +
            `_Simpan pesan ini sebagai bukti pendaftaran & registrasi ulang saat kompetisi._`;

          const waRes = await fetch(WA_BOT_URL, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-api-key": process.env.WABOT_API_KEY || "SANGSAKALA_RAHASIA_123"
            },
            body: JSON.stringify({
              nomor: targetPhone,
              pesan: tiketPesan,
            }),
          });
          const waData = await waRes.json().catch(() => null);
          if (!waRes.ok || !waData?.success) {
            console.warn(`[validate-payment] ⚠️ WA Bot warning untuk ${targetPhone}:`, waData?.error || waRes.statusText);
          } else {
            console.log(`[validate-payment] ✅ E-Ticket ${idPeserta} berhasil dikirim ke ${targetPhone}`);
          }
        } catch (err: any) {
          console.error(`[validate-payment] ❌ Gagal kirim WA ke ${targetPhone}:`, err.message);
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: isSingleParticipant
        ? `E-Ticket untuk ${participants[0]["Nama Atlet"] || participants[0]["Name"] || targetId} berhasil diproses dan dikirim!`
        : `Validasi berhasil. ${participants.length} E-Ticket telah dikirim ke peserta masing-masing.`,
    });
  } finally {
    activeValidations.delete(lockKey);
  }
 } catch (error: any) {
  console.error("Validation Error:", error);
  return NextResponse.json(
   {success: false, message: error.message || "Terjadi kesalahan internal. Coba lagi."},
   {status: 500},
  );
 }
}
