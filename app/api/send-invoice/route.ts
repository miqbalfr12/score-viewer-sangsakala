import {NextResponse} from "next/server";
import {verifyRole} from "@/app/lib/auth";

const WA_BOT_URL =
 process.env.URL_WABOT || "http://localhost:3001/webhook-kirim";
const EVENT_SUBDOMAIN = process.env.NEXT_PUBLIC_EVENT_SUBDOMAIN || "event";
const BASE_URL = `https://${EVENT_SUBDOMAIN}.sangsakala.com`;

export async function POST(request: Request) {
 try {
  const {orderId, koordinator, total, tipe, participants, pin} =
   await request.json();

  // ── Auth: hanya role "validasi" atau master PIN ──
  const authorized = await verifyRole(pin || "", "validasi");
  if (!authorized) {
   return NextResponse.json(
    {success: false, message: "Akses ditolak. PIN tidak valid."},
    {status: 401},
   );
  }

  if (!orderId || !koordinator || !total) {
   return NextResponse.json(
    {success: false, message: "Data tidak lengkap"},
    {status: 400},
   );
  }

  // Cari nomor kontak dari peserta pertama
  let targetPhone = "";
  if (participants && participants.length > 0) {
   targetPhone = participants[0].noKontak || "";
  }
  if (targetPhone) {
   targetPhone = targetPhone.toString().replace(/'/g, "");
  }

  if (!targetPhone) {
   return NextResponse.json(
    {success: false, message: "Tidak ada nomor WhatsApp yang bisa dihubungi"},
    {status: 400},
   );
  }

  const invoiceMsg = `⏳ *PEMBERITAHUAN PEMBAYARAN PENDING* ⏳\n\nHalo *${koordinator}*,\n\nKami menginformasikan bahwa pendaftaran Anda dengan Order ID *${orderId}* telah masuk ke sistem kami, namun kami *belum menerima pembayaran / unggahan bukti transfer*.\n\nTotal tagihan Anda adalah: *Rp ${Number(total).toLocaleString("id-ID")}*\n\n💳 *Pembayaran ditransfer ke rekening:*\nBCA 4460447688\na.n Ratih\n\nSegera selesaikan pembayaran Anda dan unggah bukti transfer melalui link berikut agar pendaftaran dapat segera kami validasi:\n\n🔗 *Link Upload Bukti:*\n${BASE_URL}/dashboard?kolektif=${orderId}\n\nAbaikan pesan ini jika Anda merasa sudah melakukan pembayaran. Hubungi panitia jika Anda mengalami kendala.\n\nTerima kasih!`;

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
   message: "Pemberitahuan berhasil dikirim!",
  });
 } catch (error: any) {
  console.error("send-invoice error:", error);
  return NextResponse.json(
   {success: false, message: "Terjadi kesalahan internal."},
   {status: 500},
  );
 }
}
