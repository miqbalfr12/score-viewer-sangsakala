import { NextResponse } from 'next/server';
import { verifyRole } from '@/app/lib/auth';

const GAS_URL = process.env.SCORE_VIEWER_GAS_URL || '';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { pin, dataEntryName, queueRowIndex, idPeserta, kategori, tahapan, rambahan, scores, photoUrl } = body;
    
    // VERIFY PIN
    const isAuthorized = await verifyRole(pin, "data-entry");
    if (!isAuthorized) {
      return NextResponse.json({ success: false, message: "Unauthorized: Invalid PIN" }, { status: 401 });
    }

    // 🚀 PRIORITAS 1: Kirim skor ke sangsakala-api (PostgreSQL + Kalkulasi Klasemen Instan)
    const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";

    const clientIp =
      request.headers.get("x-forwarded-for") ||
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-real-ip") ||
      "";

    try {
      const apiRes = await fetch(`${API_URL}/scores/input`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(clientIp ? { "x-forwarded-for": clientIp } : {}),
        },
        body: JSON.stringify(body),
      });
      if (apiRes.ok) {
        const apiData = await apiRes.json();
        return NextResponse.json({ success: true, message: apiData.message || "Skor berhasil dicatat!" });
      }
      console.warn(`[input-score] ⚠️ sangsakala-api error (${apiRes.status}), beralih ke fallback GAS...`);
    } catch (err: any) {
      console.warn(`[input-score] ⚠️ Server sangsakala-api offline (${err.message}), beralih otomatis ke fallback GAS!`);
    }

    // 📋 FALLBACK / SISTEM LAMA: Kirim ke Google Apps Script
    let lastErrorMsg = "";
    let attempt = 1;
    const maxRetries = 3;

    while (attempt <= maxRetries) {
      try {
        const response = await fetch(GAS_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'input-score',
            isMaster: true,
            spreadsheetId: "1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8",
            dataEntryName, queueRowIndex, idPeserta, kategori, tahapan, rambahan, scores, photoUrl
          })
        });

        const text = await response.text();
        const data = JSON.parse(text);
        
        if (data.status === 'success') {
          
          return NextResponse.json({ success: true, message: data.message });
        } else {
          return NextResponse.json({ success: false, message: data.message }, { status: 400 });
        }
      } catch (err: any) {
        lastErrorMsg = "Server Google sedang sibuk atau menolak permintaan (Rate Limit).";
        console.warn(`[input-score] ⚠️ Gagal fetch/parse (Attempt ${attempt}/${maxRetries}). Error: ${err.message}`);
        
        if (attempt < maxRetries) {
          const delayMs = attempt * 2000;
          console.warn(`[input-score] 🔄 Mencoba lagi dalam ${delayMs/1000}s...`);
          await new Promise(r => setTimeout(r, delayMs));
          attempt++;
        } else {
          break;
        }
      }
    }

    // Jika sampai sini berarti semua retry gagal, kita simpan di antrean proxy server
    const payload = { dataEntryName, queueRowIndex, idPeserta, kategori, tahapan, rambahan, scores, photoUrl };
    
    const socketUrl = process.env.INTERNAL_SOCKET_URL || process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com";
    await fetch(`${socketUrl}/dlq`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: 'input-score', payload, errorMsg: lastErrorMsg || "Google Sibuk" })
    }).catch(e => console.error("Gagal nyimpan ke DLQ Proxy:", e));

    console.warn(`[input-score] 📦 Data disimpan di antrean Proxy Server karena Google sibuk.`);
    return NextResponse.json({ 
      success: true, 
      message: "Server Google sibuk. Data diamankan di server lokal dan akan diupload ulang oleh Admin.", 
      queued: true 
    });
  } catch (error: any) {
    console.error(`[input-score] ❌ Error internal:`, error.message);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
