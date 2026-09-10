import { NextResponse } from 'next/server';

const API_URL = process.env.SANGSAKALA_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
const GAS_URL = process.env.SCORE_VIEWER_GAS_URL || 'https://script.google.com/macros/s/AKfycbzVSzJ4EJBpMYr4rK-3OJ-eHMC1WXI_kSu19yxbdS9YDf-xI8ltmVHuBvW0MTlxXnMq/exec';

export async function POST(request: Request) {
  try {
    const { id, provinsi, kabupatenKota } = await request.json();
    
    if (!id || !provinsi || !kabupatenKota) {
      return NextResponse.json({ success: false, message: "Data tidak lengkap" }, { status: 400 });
    }

    // 1. Simpan ke database PostgreSQL lokal VPS via Sangsakala API
    let pgSuccess = false;
    try {
      const apiRes = await fetch(`${API_URL}/register/update-wilayah`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, provinsi, kabupatenKota }),
      });
      if (apiRes.ok) {
        const apiJson = await apiRes.json();
        if (apiJson.success) pgSuccess = true;
      }
    } catch (err: any) {
      console.warn("[update-wilayah] Sangsakala API call warning:", err.message);
    }

    // 2. Dual-write fallback ke Google Apps Script (Spreadsheet)
    let gasSuccess = false;
    let gasMessage = "";
    try {
      const payload = {
        action: "update-wilayah",
        isMaster: true,
        spreadsheetId: "1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8",
        id,
        provinsi,
        kabupatenKota
      };

      const response = await fetch(GAS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const text = await response.text();
      const data = JSON.parse(text);
      if (data.status === "success") {
        gasSuccess = true;
        gasMessage = data.message;
      }
    } catch (err: any) {
      console.warn("[update-wilayah] GAS call warning:", err.message);
    }

    if (pgSuccess || gasSuccess) {
      // Trigger proxy clear cache
      const socketUrl = process.env.INTERNAL_SOCKET_URL || process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com";
      fetch(`${socketUrl}/clear-cache`, { method: "POST" }).catch(() => {});
      
      return NextResponse.json({
        success: true,
        message: gasMessage || "Data wilayah berhasil diperbarui!"
      });
    } else {
      return NextResponse.json({ success: false, message: "Gagal memperbarui data wilayah." }, { status: 500 });
    }

  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
