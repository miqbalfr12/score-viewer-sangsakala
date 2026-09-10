import {NextResponse} from "next/server";

const GAS_URL = process.env.SCORE_VIEWER_GAS_URL || "";
const MASTER_SPREADSHEET_ID = "1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8";

export async function POST(request: Request) {
 try {
  const body = await request.json();
  const {orderId, fileBase64, mimeType, fileName, files, koordinator, klub, provinsi, kabupatenKota, totalTagihan} = body;

  if (!orderId || (!fileBase64 && (!files || files.length === 0))) {
   return NextResponse.json(
    {success: false, message: "Data tidak lengkap"},
    {status: 400},
   );
  }

  // Jika mengirim array files
  const fileList = files && Array.isArray(files) && files.length > 0
    ? files
    : [{ fileBase64, mimeType, fileName }];

  let finalFileUrl = "";
  const USE_NEW_BACKEND = process.env.NEXT_PUBLIC_USE_NEW_BACKEND === "true";
  const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";

  if (USE_NEW_BACKEND) {
    try {
      const apiRes = await fetch(`${API_URL}/payments/upload-bukti`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (apiRes.ok) {
        const apiData = await apiRes.json();
        const rawUrls = (apiData.fileUrl || "").split(",");
        finalFileUrl = rawUrls
          .map((u: string) => {
            const clean = u.trim();
            return clean.startsWith("/") ? `https://api.sangsakala.com${clean}` : clean;
          })
          .filter(Boolean)
          .join("\n");
      } else {
        console.warn(`[upload-bukti] ⚠️ sangsakala-api error (${apiRes.status}), fallback ke GAS...`);
      }
    } catch (err: any) {
      console.warn(`[upload-bukti] ⚠️ Server sangsakala-api offline (${err.message}), fallback ke GAS!`);
    }
  }

  if (!finalFileUrl) {
    // 📋 FALLBACK / SISTEM LAMA: Google Apps Script
    const response = await fetch(GAS_URL, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({
        action: "upload-bukti",
        spreadsheetId: MASTER_SPREADSHEET_ID,
        isMaster: true,
        orderId,
        files: fileList,
        // fallback jika GAS lama
        fileBase64: fileList[0].fileBase64,
        mimeType: fileList[0].mimeType || "image/jpeg",
        fileName: fileList[0].fileName || `Bukti_${orderId}.jpg`,
      }),
    });

    const data = await response.json();
    if (data.status !== "success") {
      throw new Error(data.message || "Gagal mengunggah bukti pembayaran.");
    }

    const rawUrls = (data.fileUrl || "").split(",");
    finalFileUrl = rawUrls
      .map((u: string) => u.trim())
      .filter(Boolean)
      .join("\n");
  }
   // 🔥 Fire-and-forget: Kirim notifikasi WhatsApp ke Admin di background
   // TIDAK memblokir response ke user
   (async () => {
    try {
     const wabotUrl =
      process.env.URL_WABOT || "http://localhost:3001/webhook-kirim";
     const contacts = [
      //    {name: "Ery", phone: "0821-7381-4916"},
      //    {name: "Ratih", phone: "0881-0223-99080"},
      //    {name: "Apih", phone: "082-1159-75090"},
      {name: "Grup Panitia WAG", phone: "120363413734879078@g.us"},
     ];

          let adminMessage = `\uD83D\uDCB0 *BUKTI PEMBAYARAN DIUNGGAH / DIGANTI* \uD83D\uDCB0\n\n`;
      adminMessage += `Order ID: *${orderId}* baru saja mengunggah (${fileList.length} file) bukti pembayaran.\n\n`;
      adminMessage += `Koordinator: ${koordinator || "-"}\n`;
      adminMessage += `Klub/Utusan: ${klub || "-"}\n`;
      adminMessage += `Wilayah: ${kabupatenKota || "-"}, ${provinsi || "-"}\n`;
      adminMessage += `Total Tagihan: *Rp ${Number(totalTagihan || 0).toLocaleString("id-ID")}*\n\n`;
     adminMessage += `Harap segera lakukan validasi melalui dashboard Data Entry:\n`;
     const subdomain = process.env.NEXT_PUBLIC_EVENT_SUBDOMAIN || "event";
     adminMessage += `👉 https://${subdomain}.sangsakala.com/validasi-pembayaran\n\n`;
     adminMessage += `Link Foto Bukti:\n${finalFileUrl}`;

     for (const contact of contacts) {
      await fetch(wabotUrl, {
       method: "POST",
       headers: {
         "Content-Type": "application/json",
         "x-api-key": process.env.WABOT_API_KEY || "SANGSAKALA_RAHASIA_123"
       },
       body: JSON.stringify({
        nomor: contact.phone,
        pesan: adminMessage,
       }),
      });
     }
    } catch (waError) {
     console.error("Gagal mengirim WA notifikasi:", waError);
    }
   })();

   return NextResponse.json({
    success: true,
    message: "Bukti berhasil diupload",
    fileUrl: finalFileUrl,
   });

 } catch (error: any) {
  return NextResponse.json(
   {success: false, message: error.message},
   {status: 500},
  );
 }
}
