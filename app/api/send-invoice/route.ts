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
   ktaBundleInfo,
   origin,
   eventSlug,
  } = await request.json();

  // -- Auth: hanya role "validasi" atau master PIN --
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

  // -- Anti Double Send Lock --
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
   const totalHeads =
    (Number(jumlahPeserta) || 0) + (Number(jumlahSlotsOfficial) || 0);
   const resolvedTotalHeads =
    totalHeads > 0 ? totalHeads : (participants?.length ?? 0);
   const isIndividu = resolvedTotalHeads === 1 && participants?.[0]?.id;

   // -- Resolve Host & Dynamic Base URL --
   const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
   const proto = request.headers.get("x-forwarded-proto") || "https";

   let resolvedBaseUrl = "";
   if (origin && typeof origin === "string" && !origin.includes("localhost") && !origin.includes("127.0.0.1")) {
     resolvedBaseUrl = origin.replace(/\/$/, "");
   } else if (host && !host.includes("localhost") && !host.includes("127.0.0.1")) {
     resolvedBaseUrl = `${proto}://${host}`;
   } else if (eventSlug && !eventSlug.includes("localhost")) {
     resolvedBaseUrl = `https://${eventSlug}.sangsakala.com`;
   } else {
     resolvedBaseUrl = BASE_URL;
   }

   const dashboardUrl = isIndividu
    ? `${resolvedBaseUrl}/dashboard?peserta=${participants[0].id}`
    : `${resolvedBaseUrl}/dashboard?kolektif=${orderId}`;

   let invoiceMsg = "";

   if (isPartial) {
    // Format khusus jika sebagian peserta/kategori dalam order ini SUDAH LUNAS
    invoiceMsg = `⏳ *PEMBERITAHUAN SISA PEMBAYARAN* ⏳\n\n`;
    invoiceMsg += `Halo *${koordinator}*,\n\n`;
    invoiceMsg += `Kami menginformasikan update status pendaftaran Anda untuk Order ID: *${orderId}*\n\n`;
    invoiceMsg += `✅ *Pembayaran Terverifikasi Sebelumnya (Lunas):*\nRp ${Number(totalLunas).toLocaleString("id-ID")}\n\n`;
    invoiceMsg += `⚠️ *Sisa Tagihan Belum Lunas:* *Rp ${nominalSisa.toLocaleString("id-ID")}*\n`;
    if (ktaBundleInfo && ktaBundleInfo.fee > 0) {
      const eventFee = Math.max(0, nominalSisa - Number(ktaBundleInfo.fee));
      invoiceMsg += `> Sisa Biaya Event: Rp ${eventFee.toLocaleString("id-ID")}\n`;
      invoiceMsg += `> Layanan KTA (${ktaBundleInfo.type}): Rp ${Number(ktaBundleInfo.fee).toLocaleString("id-ID")}\n`;
    }
    invoiceMsg += `\n`;

    if (participants && participants.length > 0) {
     invoiceMsg += `📋 *Rincian Peserta/Official Belum Lunas:*\n`;
     participants.forEach((p: any, idx: number) => {
      let catText = "";
      if (p.categories && Array.isArray(p.categories) && p.categories.length > 0) {
        catText = p.categories
          .map((c: any) => {
            if (c.isFreePass) return `${c.name} (Free Pass)`;
            if (c.price) return `${c.name} (Rp ${Number(c.price).toLocaleString("id-ID")})`;
            return c.name;
          })
          .join(", ");
      } else {
        catText = p.kategori || "-";
      }
      invoiceMsg += `${idx + 1}. *${p.nama}*${p.id ? ` (${p.id})` : ""}\n`;
      invoiceMsg += `   > Kategori: ${catText}\n`;
     });
     if (ktaBundleInfo && ktaBundleInfo.fee > 0) {
       invoiceMsg += `   > Layanan KTA: ${ktaBundleInfo.type} (+Rp ${Number(ktaBundleInfo.fee).toLocaleString("id-ID")})\n`;
     }
     invoiceMsg += `\n`;
    }

    invoiceMsg += `💳 *Cara Pembayaran:*\n`;
    invoiceMsg += `Segera selesaikan sisa pembayaran Anda via *QRIS / Virtual Account Otomatis* (atau konfirmasi transfer manual) melalui Dashboard Peserta:\n\n`;
    invoiceMsg += `🔗 *Link Pembayaran & Dashboard:*\n${dashboardUrl}\n\n`;
    invoiceMsg += `_Abaikan pesan ini jika Anda baru saja melakukan pembayaran. Hubungi admin panitia jika Anda membutuhkan bantuan._\n\nTerima kasih! 🙏`;
   } else {
    // Format standar untuk order yang 100% belum bayar
    invoiceMsg = `⏳ *PEMBERITAHUAN PEMBAYARAN PENDING* ⏳\n\n`;
    invoiceMsg += `Halo *${koordinator}*,\n\n`;
    invoiceMsg += `Kami menginformasikan bahwa pendaftaran Anda dengan Order ID: *${orderId}* telah masuk ke sistem kami, namun kami *belum menerima pembayaran yang terselesaikan*.\n\n`;
    invoiceMsg += `💰 *Total Tagihan:* *Rp ${nominalSisa.toLocaleString("id-ID")}*\n`;
    if (ktaBundleInfo && ktaBundleInfo.fee > 0) {
      const eventFee = Math.max(0, nominalSisa - Number(ktaBundleInfo.fee));
      invoiceMsg += `> Biaya Event: Rp ${eventFee.toLocaleString("id-ID")}\n`;
      invoiceMsg += `> Layanan KTA (${ktaBundleInfo.type}): Rp ${Number(ktaBundleInfo.fee).toLocaleString("id-ID")}\n`;
    }
    invoiceMsg += `\n`;

    if (participants && participants.length > 0) {
     invoiceMsg += `📋 *Rincian Pendaftaran:*\n`;
     participants.forEach((p: any, idx: number) => {
      let catText = "";
      if (p.categories && Array.isArray(p.categories) && p.categories.length > 0) {
        catText = p.categories
          .map((c: any) => {
            if (c.isFreePass) return `${c.name} (Free Pass)`;
            if (c.price) return `${c.name} (Rp ${Number(c.price).toLocaleString("id-ID")})`;
            return c.name;
          })
          .join(", ");
      } else {
        catText = p.kategori || "-";
      }
      invoiceMsg += `${idx + 1}. *${p.nama}*${p.id ? ` (${p.id})` : ""}\n`;
      invoiceMsg += `   > Kategori: ${catText}\n`;
     });
     if (ktaBundleInfo && ktaBundleInfo.fee > 0) {
       invoiceMsg += `   > Layanan KTA: ${ktaBundleInfo.type} (+Rp ${Number(ktaBundleInfo.fee).toLocaleString("id-ID")})\n`;
     }
     invoiceMsg += `\n`;
    }

    invoiceMsg += `💳 *Cara Pembayaran:*\n`;
    invoiceMsg += `Segera selesaikan pembayaran Anda via *QRIS / Virtual Account Otomatis* (atau konfirmasi transfer manual) melalui Dashboard Peserta:\n\n`;
    invoiceMsg += `🔗 *Link Pembayaran & Dashboard:*\n${dashboardUrl}\n\n`;
    invoiceMsg += `_Abaikan pesan ini jika Anda merasa sudah melakukan pembayaran. Hubungi panitia jika Anda mengalami kendala._\n\nTerima kasih! 🙏`;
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
