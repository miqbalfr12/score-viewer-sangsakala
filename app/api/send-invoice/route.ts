import {NextResponse} from "next/server";
import {verifyRole} from "@/app/lib/auth";

const WA_BOT_URL =
 process.env.URL_WABOT || "http://localhost:3001/webhook-kirim";
const EVENT_SUBDOMAIN = process.env.NEXT_PUBLIC_EVENT_SUBDOMAIN || "event";
const BASE_URL = `https://${EVENT_SUBDOMAIN}.sangsakala.com`;

const activeInvoiceSends = new Set<string>();

export async function POST(request: Request) {
 try {
  const {
   orderId,
   koordinator,
   total,
   totalLunas,
   totalBelumBayar,
   tipe,
   participants,
   whatsapp,
   pin,
   jumlahPeserta,
   jumlahSlotsOfficial,
   eventSlug,
  } = await request.json();

  // ── Auth: hanya role "validasi" atau master PIN ──
  const authorized = await verifyRole(pin || "", "validasi");
  if (!authorized) {
   return NextResponse.json(
    {success: false, message: "Akses ditolak. PIN tidak valid."},
    {status: 401},
   );
  }

  if (!orderId || !koordinator || total === undefined || total === null) {
   return NextResponse.json(
    {success: false, message: "Data tidak lengkap"},
    {status: 400},
   );
  }

  // ── Anti Double Send Lock ──
  if (activeInvoiceSends.has(orderId)) {
   return NextResponse.json(
    {
     success: false,
     message: "Pemberitahuan untuk Order ID ini sedang dikirim. Mohon tunggu.",
    },
    {status: 429},
   );
  }
  activeInvoiceSends.add(orderId);

  try {
   // Cari nomor kontak WhatsApp: utamakan nomor koordinator dari order, lalu cari dari list peserta
   let targetPhone = (whatsapp || "").toString().replace(/[^0-9]/g, "");
   if (!targetPhone && participants && participants.length > 0) {
    for (const p of participants) {
     if (p.noKontak) {
      const cleanP = p.noKontak.toString().replace(/[^0-9]/g, "");
      if (cleanP) {
       targetPhone = cleanP;
       break;
      }
     }
    }
   }

   if (!targetPhone) {
    return NextResponse.json(
     {success: false, message: "Tidak ada nomor WhatsApp yang bisa dihubungi"},
     {status: 400},
    );
   }

   const isPartial = Boolean(totalLunas && Number(totalLunas) > 0);
   const nominalSisa =
    totalBelumBayar !== undefined ? Number(totalBelumBayar) : Number(total);

   // Hitung total kepala dalam order (peserta + official).
   // Jika ada official ATAU total > 1, gunakan link kolektif.
   // Fallback ke participants.length hanya jika data jumlah tidak dikirim.
   const totalHeads =
    (Number(jumlahPeserta) || 0) + (Number(jumlahSlotsOfficial) || 0);
   const resolvedTotalHeads =
    totalHeads > 0 ? totalHeads : (participants?.length ?? 0);
   const isIndividu = resolvedTotalHeads === 1 && participants?.[0]?.id;
   const dashboardUrl = isIndividu
    ? `${BASE_URL}/dashboard?peserta=${participants[0].id}`
    : `${BASE_URL}/dashboard?kolektif=${orderId}`;

   const host = request.headers.get("host") || "";
   const isSelekcab =
    (Boolean(eventSlug) && (eventSlug.includes("selekcab") || eventSlug.includes("scoring-day"))) ||
    host.includes("selekcab") ||
    host.includes("scoring-day");
   const bankName = isSelekcab ? "Bank Mandiri" : "Bank BCA";
   const rekNum = isSelekcab ? "1770026066255" : "4460447688";
   const anName = isSelekcab ? "ALIF FIRMANSYAH" : "Ratih";

   let invoiceMsg = "";

   if (isPartial) {
    // Format khusus jika sebagian peserta/kategori dalam order ini SUDAH LUNAS
    invoiceMsg = `⏳ *PEMBERITAHUAN SISA PEMBAYARAN* ⏳\n\n`;
    invoiceMsg += `Halo *${koordinator}*,\n\n`;
    invoiceMsg += `Kami menginformasikan update status pendaftaran Anda untuk Order ID: *${orderId}*\n\n`;
    invoiceMsg += `✅ *Pembayaran Terverifikasi Sebelumnya (Lunas):*\nRp ${Number(totalLunas).toLocaleString("id-ID")}\n\n`;
    invoiceMsg += `⚠️ *Sisa Tagihan Belum Lunas:*\n*Rp ${nominalSisa.toLocaleString("id-ID")}*\n\n`;

    if (participants && participants.length > 0) {
     invoiceMsg += `📋 *Rincian Peserta/Official Belum Lunas:*\n`;
     participants.forEach((p: any, idx: number) => {
      const kat = p.kategori || "-";
      invoiceMsg += `${idx + 1}. ${p.nama} (${kat})\n`;
     });
     invoiceMsg += `\n`;
    }

    invoiceMsg += `💳 *Pembayaran sisa ditransfer ke rekening resmi:*\n`;
    invoiceMsg += `${bankName}: *${rekNum}*\n`;
    invoiceMsg += `a.n: *${anName}*\n\n`;
    invoiceMsg += `Mohon segera selesaikan sisa pembayaran dan unggah bukti transfer baru melalui link berikut agar seluruh pendaftaran segera divalidasi:\n`;
    invoiceMsg += `🔗 *Link Upload Bukti:*\n${dashboardUrl}\n\n`;
    invoiceMsg += `_Abaikan pesan ini jika Anda baru saja melakukan transfer. Hubungi admin panitia jika Anda membutuhkan bantuan._\n\nTerima kasih! 🙏`;
   } else {
    // Format standar untuk order yang 100% belum bayar
    invoiceMsg = `⏳ *PEMBERITAHUAN PEMBAYARAN PENDING* ⏳\n\n`;
    invoiceMsg += `Halo *${koordinator}*,\n\n`;
    invoiceMsg += `Kami menginformasikan bahwa pendaftaran Anda dengan Order ID: *${orderId}* telah masuk ke sistem kami, namun kami *belum menerima konfirmasi pembayaran / unggahan bukti transfer*.\n\n`;
    invoiceMsg += `💰 *Total Tagihan:* *Rp ${nominalSisa.toLocaleString("id-ID")}*\n\n`;

    if (participants && participants.length > 0) {
     invoiceMsg += `📋 *Rincian Pendaftaran:*\n`;
     participants.forEach((p: any, idx: number) => {
      const kat = p.kategori || "-";
      invoiceMsg += `${idx + 1}. ${p.nama} (${kat})\n`;
     });
     invoiceMsg += `\n`;
    }

    invoiceMsg += `💳 *Pembayaran ditransfer ke rekening resmi:*\n`;
    invoiceMsg += `${bankName}: *${rekNum}*\n`;
    invoiceMsg += `a.n: *${anName}*\n\n`;
    invoiceMsg += `Segera selesaikan pembayaran Anda dan unggah bukti transfer melalui link berikut agar tiket dan jadwal pertandingan segera terbit:\n`;
    invoiceMsg += `🔗 *Link Upload Bukti:*\n${dashboardUrl}\n\n`;
    invoiceMsg += `_Abaikan pesan ini jika Anda merasa sudah melakukan transfer. Hubungi panitia jika Anda mengalami kendala._\n\nTerima kasih! 🙏`;
   }

   const waRes = await fetch(WA_BOT_URL, {
    method: "POST",
    headers: {
     "Content-Type": "application/json",
     "x-api-key": process.env.WABOT_API_KEY || "SANGSAKALA_RAHASIA_123",
    },
    body: JSON.stringify({nomor: targetPhone, pesan: invoiceMsg}),
   });

   if (!waRes.ok) {
    throw new Error("Gagal mengirim pesan WhatsApp");
   }

   return NextResponse.json({
    success: true,
    message: isPartial
     ? "Pemberitahuan sisa pembayaran berhasil dikirim!"
     : "Pemberitahuan pembayaran berhasil dikirim!",
   });
  } finally {
   activeInvoiceSends.delete(orderId);
  }
 } catch (error: any) {
  console.error("send-invoice error:", error);
  return NextResponse.json(
   {success: false, message: error.message || "Terjadi kesalahan internal."},
   {status: 500},
  );
 }
}
