import { NextResponse } from 'next/server';

const GAS_URL = process.env.SCORE_VIEWER_GAS_URL || 'https://script.google.com/macros/s/AKfycbzVSzJ4EJBpMYr4rK-3OJ-eHMC1WXI_kSu19yxbdS9YDf-xI8ltmVHuBvW0MTlxXnMq/exec';

export async function POST(request: Request) {
  try {
    const { id, provinsi, kabupatenKota } = await request.json();
    
    if (!id || !provinsi || !kabupatenKota) {
      return NextResponse.json({ success: false, message: "Data tidak lengkap" }, { status: 400 });
    }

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
    let data;
    try {
      data = JSON.parse(text);
    } catch(e) {
      return NextResponse.json({ success: false, message: "Gagal memproses respons dari server." }, { status: 500 });
    }

    if (data.status === "success") {
      // Trigger proxy clear cache (optional, but good so they see it right away)
      const socketUrl = process.env.INTERNAL_SOCKET_URL || process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com";
      fetch(`${socketUrl}/clear-cache`, { method: "POST" }).catch(() => {});
      
      return NextResponse.json({ success: true, message: data.message });
    } else {
      return NextResponse.json({ success: false, message: data.message }, { status: 400 });
    }

  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
