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

    let lastErrorMsg = "";
    let attempt = 1;
    const maxRetries = 3;

    while (attempt <= maxRetries) {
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
      try {
        const data = JSON.parse(text);
        if (data.status === 'success') {
          return NextResponse.json({ success: true, message: data.message });
        } else {
          return NextResponse.json({ success: false, message: data.message }, { status: 400 });
        }
      } catch (err: any) {
        // Gagal parse JSON (biasanya dapat HTML karena 429 atau 500 dari Google)
        lastErrorMsg = "Server Google sedang sibuk atau menolak permintaan (Rate Limit).";
        console.warn(`[input-score] ⚠️ Gagal parse JSON (Attempt ${attempt}/${maxRetries}). Response Google: ${text.substring(0, 100)}...`);
        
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

    // Jika sampai sini berarti semua retry gagal
    return NextResponse.json({ success: false, message: lastErrorMsg || "Gagal menghubungi server Google." }, { status: 500 });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
