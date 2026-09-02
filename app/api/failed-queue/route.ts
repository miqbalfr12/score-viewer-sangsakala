import { NextResponse } from 'next/server';
import { verifyRole } from '@/app/lib/auth';

const GAS_URL = process.env.SCORE_VIEWER_GAS_URL || '';
const SOCKET_URL = process.env.INTERNAL_SOCKET_URL || process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const pin = searchParams.get("pin");
    
    // Hanya Komandan/Data Entry yang boleh lihat
    const isAuthorized = await verifyRole(pin || "", "data-entry");
    if (!isAuthorized) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const res = await fetch(`${SOCKET_URL}/dlq`);
    const json = await res.json();
    const queue = json.data || [];

    // Supaya aman, jangan kirim base64 ke frontend karena berat
    const safeQueue = queue.map((item: any) => {
      const safePayload = { ...item.payload };
      if (safePayload.fileBase64) {
        safePayload.fileBase64 = "[BASE64_IMAGE_OMITTED]";
      }
      return { ...item, payload: safePayload };
    });

    return NextResponse.json({ success: true, data: safeQueue });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { pin, action, id } = await request.json();
    
    const isAuthorized = await verifyRole(pin || "", "data-entry");
    if (!isAuthorized) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    if (action === 'delete') {
      await fetch(`${SOCKET_URL}/dlq/${id}`, { method: 'DELETE' });
      return NextResponse.json({ success: true, message: "Item dihapus dari antrean" });
    }

    if (action === 'retry') {
      const resQ = await fetch(`${SOCKET_URL}/dlq`);
      const jsonQ = await resQ.json();
      const queue = jsonQ.data || [];
      const item = queue.find((q: any) => q.id === id);
      
      if (!item) {
        return NextResponse.json({ success: false, message: "Item tidak ditemukan" }, { status: 404 });
      }

      // Tembak lagi ke Google
      const actionType = item.type; // 'input-score' | 'runner-upload'
      const googlePayload = {
        action: actionType,
        isMaster: true,
        spreadsheetId: "1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8",
        ...item.payload
      };

      const response = await fetch(GAS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(googlePayload)
      });
      const text = await response.text();

      try {
        const data = JSON.parse(text);
        if (data.status === 'success') {
          // Berhasil! Hapus dari queue proxy
          await fetch(`${SOCKET_URL}/dlq/${id}`, { method: 'DELETE' });
          return NextResponse.json({ success: true, message: data.message });
        } else {
          return NextResponse.json({ success: false, message: data.message }, { status: 400 });
        }
      } catch (err) {
        return NextResponse.json({ success: false, message: "Server Google tetap sibuk. Coba lagi nanti." }, { status: 500 });
      }
    }

    return NextResponse.json({ success: false, message: "Action tidak valid" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
