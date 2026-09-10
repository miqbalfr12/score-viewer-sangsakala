import { NextResponse } from 'next/server';
import { verifyRole } from '@/app/lib/auth';

const GAS_URL = process.env.SCORE_VIEWER_GAS_URL || '';
const MASTER_SPREADSHEET_ID = '1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8';

export async function POST(request: Request) {
  try {
    const { orderId, pin } = await request.json();

    // ── Auth: hanya role "validasi" atau master PIN ──
    const authorized = await verifyRole(pin || "", "validasi");
    if (!authorized) {
      return NextResponse.json({ success: false, message: 'Akses ditolak. PIN tidak valid.' }, { status: 401 });
    }
    
    if (!orderId) {
      return NextResponse.json({ success: false, message: 'Order ID tidak valid' }, { status: 400 });
    }

    // 🚀 PRIORITAS 1: sangsakala-api (PostgreSQL)
    const USE_NEW_BACKEND = process.env.NEXT_PUBLIC_USE_NEW_BACKEND === "true";
    const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";

    if (USE_NEW_BACKEND) {
      try {
        const apiRes = await fetch(`${API_URL}/payments/reject`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId, pin }),
        });
        if (apiRes.ok) {
          const apiData = await apiRes.json();
          return NextResponse.json(apiData);
        }
        console.warn(`[reject-payment] ⚠️ sangsakala-api error (${apiRes.status}), fallback ke GAS...`);
      } catch (err: any) {
        console.warn(`[reject-payment] ⚠️ Server sangsakala-api offline (${err.message}), fallback ke GAS!`);
      }
    }

    // 📋 FALLBACK / SISTEM LAMA: Google Apps Script
    const response = await fetch(GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'reject-pembayaran',
        spreadsheetId: MASTER_SPREADSHEET_ID,
        isMaster: true,
        orderId
      })
    });

    const data = await response.json();
    if (data.status === 'success') {
      // Kirim notifikasi WA penolakan ke peserta
      try {
        const wabotUrl = process.env.URL_WABOT || "http://localhost:3001/webhook-kirim";
        if (data.whatsapp) {
          const dashboardId = (data.tipe === "Individu" && data.idPeserta) 
            ? `peserta=${data.idPeserta}` 
            : `kolektif=${data.orderId || orderId}`;
            
          const subdomain = process.env.NEXT_PUBLIC_EVENT_SUBDOMAIN || "event";
          let rejectMsg = `❌ *BUKTI PEMBAYARAN DITOLAK* ❌\n\n`;
          rejectMsg += `Halo ${data.nama},\n\n`;
          rejectMsg += `Bukti pembayaran untuk Order ID: *${data.orderId || orderId}* ditolak oleh panitia (Bukti tidak valid atau tidak terbaca).\n\n`;
          rejectMsg += `Harap segera MENGUNGGAH ULANG bukti pembayaran yang valid (struk transfer yang jelas) melalui link berikut:\n`;
          rejectMsg += `👉 https://${subdomain}.sangsakala.com/dashboard?${dashboardId}\n\n`;
          rejectMsg += `Terima kasih atas pengertiannya.`;
          
          await fetch(wabotUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-api-key": process.env.WABOT_API_KEY || "SANGSAKALA_RAHASIA_123"
            },
            body: JSON.stringify({
              nomor: data.whatsapp,
              pesan: rejectMsg,
            }),
          });
        }
      } catch (waError) {
        console.error("Gagal mengirim WA notifikasi reject:", waError);
      }

      return NextResponse.json({ success: true, message: data.message });
    } else {
      return NextResponse.json({ success: false, message: data.message }, { status: 400 });
    }
  } catch (error: any) {
    console.error("Reject payment error:", error);
    return NextResponse.json({ success: false, message: 'Terjadi kesalahan internal.' }, { status: 500 });
  }
}

