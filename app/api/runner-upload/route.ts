import { NextResponse } from 'next/server';
import { verifyRole } from '@/app/lib/auth';

const GAS_URL = process.env.SCORE_VIEWER_GAS_URL || '';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { pin, runnerName, idPeserta, namaPeserta, kategori, tahapan, arrowCount, ssId, fileBase64, mimeType, fileName } = body;
    
    // VERIFY PIN
    const isAuthorized = await verifyRole(pin, "runner");
    if (!isAuthorized) {
      return NextResponse.json({ success: false, message: "Unauthorized: Invalid PIN" }, { status: 401 });
    }

    if (!idPeserta || !fileBase64) {
      return NextResponse.json({ success: false, message: 'Data tidak lengkap' }, { status: 400 });
    }

    // 🚀 PRIORITAS 1: Kirim ke sangsakala-api (PostgreSQL + Penyimpanan Lokal Kilat)
    const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";

    const clientIp =
      request.headers.get("x-forwarded-for") ||
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-real-ip") ||
      "";

    try {
      const apiRes = await fetch(`${API_URL}/queue/upload`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(clientIp ? { "x-forwarded-for": clientIp } : {}),
        },
        body: JSON.stringify(body),
      });
      if (apiRes.ok) {
        const apiData = await apiRes.json();
        const socketUrl = process.env.INTERNAL_SOCKET_URL || process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3002';
        fetch(`${socketUrl}/clear-cache`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-socket-secret': process.env.SOCKET_SECRET || 'SANGSAKALA_SECRET',
          },
          body: JSON.stringify({ kategori })
        }).catch(()=>console.log('socket failed'));
        return NextResponse.json({ success: true, message: apiData.message || "Scorecard tersimpan di server lokal!", id: apiData.id });
      }
      console.warn(`[runner-upload] ⚠️ sangsakala-api merespons error (${apiRes.status}), beralih ke fallback GAS...`);
    } catch (err: any) {
      console.warn(`[runner-upload] ⚠️ Server sangsakala-api offline (${err.message}), beralih otomatis ke fallback GAS!`);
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
            action: 'runner-upload',
            isMaster: true,
            spreadsheetId: "1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8",
            runnerName, idPeserta, namaPeserta, kategori, tahapan, arrowCount, ssId, fileBase64, mimeType, fileName
          })
        });

        const text = await response.text();
        const data = JSON.parse(text);
        
        if (data.status === 'success') {
          const socketUrl = process.env.INTERNAL_SOCKET_URL || process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3002';
          fetch(`${socketUrl}/clear-cache`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-socket-secret': process.env.SOCKET_SECRET || 'SANGSAKALA_SECRET',
            },
            body: JSON.stringify({ kategori }),
          }).catch(()=>console.log('socket failed'));
          return NextResponse.json({ success: true, message: data.message });
        } else {
          return NextResponse.json({ success: false, message: data.message }, { status: 400 });
        }
      } catch (err: any) {
        lastErrorMsg = "Server Google sedang sibuk atau menolak permintaan (Rate Limit).";
        console.warn(`[runner-upload] ⚠️ Gagal fetch/parse (Attempt ${attempt}/${maxRetries}). Error: ${err.message}`);
        
        if (attempt < maxRetries) {
          const delayMs = attempt * 2000;
          console.warn(`[runner-upload] 🔄 Mencoba lagi dalam ${delayMs/1000}s...`);
          await new Promise(r => setTimeout(r, delayMs));
          attempt++;
        } else {
          break;
        }
      }
    }

    // Jika sampai sini berarti semua retry gagal, simpan ke DLQ Proxy
    const payload = { runnerName, idPeserta, namaPeserta, kategori, tahapan, arrowCount, ssId, fileBase64, mimeType, fileName };
    const socketUrl = process.env.INTERNAL_SOCKET_URL || process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com";
    await fetch(`${socketUrl}/dlq`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: 'runner-upload', payload, errorMsg: lastErrorMsg || "Google Sibuk" })
    }).catch(e => console.error("Gagal nyimpan ke DLQ Proxy:", e));
    
    console.warn(`[runner-upload] 📦 Data disimpan di antrean Proxy Server karena Google sibuk.`);
    return NextResponse.json({ 
      success: true, 
      message: "Server Google sibuk. Data diamankan di server lokal dan akan diupload ulang oleh Admin.", 
      queued: true 
    });
  } catch (error: any) {
    console.error(`[runner-upload] ❌ Error internal:`, error.message);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
