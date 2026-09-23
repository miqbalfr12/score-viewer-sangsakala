import {NextResponse} from "next/server";


export async function POST(request: Request) {
 try {
  const body = await request.json();
  const {orderId, participantId, fileBase64, mimeType, fileName, files, koordinator, klub, provinsi, kabupatenKota, totalTagihan} = body;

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
  const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";

  // 🚀 PRIORITAS 1: sangsakala-api (PostgreSQL + harddisk lokal)
    const apiRes = await fetch(`${API_URL}/payments/upload-bukti`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!apiRes.ok) {
      const apiErr = await apiRes.json().catch(() => null);
      throw new Error(apiErr?.message || `Gagal mengunggah bukti ke server (${apiRes.status})`);
    }
    const apiData = await apiRes.json();
    const rawUrls = (apiData.fileUrl || "").split(",");
    finalFileUrl = rawUrls
      .map((u: string) => {
        const clean = u.trim();
        return clean.startsWith("/") ? `https://api.sangsakala.com${clean}` : clean;
      })
      .filter(Boolean)
      .join("\n");
   // 🔥 Fire-and-forget: Kirim notifikasi WhatsApp ke Admin di background
   // TIDAK memblokir response ke user
   (async () => {
    try {
     const wabotUrl =
      process.env.URL_WABOT || "http://localhost:3001/webhook-kirim";
     const host = request.headers.get("host") || "";
     const isSelekcab =
      host.toLowerCase().includes("selekcab") ||
      host.toLowerCase().includes("scoring-day") ||
      Boolean(apiData?.eventSlug?.includes("selekcab"));

     const currentEventName = isSelekcab
      ? "Scoring Day & SELEKCAB FESPATI Garut 2026"
      : "Indonesia Horsebow Competition 2026";
     const currentSubdomain = isSelekcab
      ? "scoring-day-selekcab-garut-2026"
      : "indonesia-horsebow-competition-2026";
     const targetWag = isSelekcab
      ? "120363429580179622@g.us"
      : "120363413734879078@g.us";

     const contacts = [
      {name: isSelekcab ? "Grup Panitia WAG Selekcab" : "Grup Panitia WAG IHC", phone: targetWag},
     ];

     let adminMessage = `💰 *BUKTI PEMBAYARAN DIUNGGAH / DIGANTI* 💰\n\n`;
     adminMessage += `Event: *${currentEventName}*\n`;
     adminMessage += `Order ID: *${orderId}*${participantId ? ` (Peserta: *${participantId}*)` : ""} baru saja mengunggah (${fileList.length} file) bukti pembayaran.\n\n`;
     adminMessage += `Koordinator: ${koordinator || "-"}\n`;
     adminMessage += `> Klub/Utusan: ${klub || "-"}\n`;
     adminMessage += `> Wilayah: ${kabupatenKota || "-"}, ${provinsi || "-"}\n\n`;

     const rawParts = apiData?.participants || body?.participants || [];
     const partsList = Array.isArray(rawParts)
      ? rawParts.map((p: any) => ({
          uniqueId: p.uniqueId || p["ID Peserta"] || p.id || "-",
          name: p.name || p["Nama Atlet"] || p["Nama Peserta"] || p.nama || "-",
          asalSekolah: p.asalSekolah || p["Asal Sekolah"],
          nisn: p.nisn || p["NISN"],
          noKta: p.noKta || p["No KTA"] || p.kta,
          kategori: p.kategori || p["Kategori"] || (Array.isArray(p.kategoriSlugs) ? p.kategoriSlugs.join(", ") : p.kategoriKeys) || "",
        }))
      : [];

     if (partsList.length > 0) {
      adminMessage += `*DATA PESERTA:*\n`;
      partsList.forEach((p: any, idx: number) => {
       adminMessage += `[${p.uniqueId}] ${p.name}\n`;
       const cleanSekolah = p.asalSekolah?.trim();
       if (cleanSekolah && cleanSekolah !== "-" && cleanSekolah.toLowerCase() !== "none") {
        adminMessage += `> Asal sekolah : ${cleanSekolah}\n`;
       }
       const cleanNisn = p.nisn?.trim();
       if (cleanNisn && cleanNisn !== "-" && cleanNisn.toLowerCase() !== "none") {
        adminMessage += `> NISN : ${cleanNisn}\n`;
       }
       const cleanKta = p.noKta?.trim();
       if (cleanKta && cleanKta !== "-" && cleanKta.toLowerCase() !== "none") {
        adminMessage += `> KTA: ${cleanKta}\n`;
       }
       if (p.kategori) {
        adminMessage += `> Kategori : ${p.kategori}\n`;
       }
       if (idx < partsList.length - 1) {
        adminMessage += `\n`;
       }
      });
      adminMessage += `\n`;
     }

     adminMessage += `Total Tagihan: *Rp ${Number(totalTagihan || 0).toLocaleString("id-ID")}*\n\n`;
     adminMessage += `Harap segera lakukan validasi melalui dashboard Data Entry:\n`;
     adminMessage += `👉 https://${currentSubdomain}.sangsakala.com/validasi-pembayaran\n\n`;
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
