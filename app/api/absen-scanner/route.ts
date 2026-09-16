import { NextResponse } from 'next/server';

const GAS_URL = process.env.SCORE_VIEWER_GAS_URL || '';
const MASTER_SPREADSHEET_ID = '1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { idPeserta, fileBase64, mimeType, fileName } = body;
    
    if (!idPeserta) {
      return NextResponse.json({ success: false, message: 'ID Peserta tidak valid' }, { status: 400 });
    }

    // 🚀 PRIORITAS 1: sangsakala-api (PostgreSQL + Penyimpanan Foto Lokal Kilat)
    const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";

    const clientIp =
      request.headers.get("x-forwarded-for") ||
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-real-ip") ||
      "";

    try {
      const apiRes = await fetch(`${API_URL}/absen`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(clientIp ? { "x-forwarded-for": clientIp } : {}),
        },
        body: JSON.stringify(body),
      });
      if (apiRes.ok) {
        const apiData = await apiRes.json();
        return NextResponse.json(apiData);
      }
      console.warn(`[absen-scanner] ⚠️ sangsakala-api error (${apiRes.status}), fallback ke GAS...`);
    } catch (err: any) {
      console.warn(`[absen-scanner] ⚠️ Server sangsakala-api offline (${err.message}), fallback ke GAS!`);
    }

    // 📋 FALLBACK / SISTEM LAMA: Google Apps Script
    const response = await fetch(GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'absen',
        spreadsheetId: MASTER_SPREADSHEET_ID,
        isMaster: true,
        idPeserta,
        fileBase64,
        mimeType,
        fileName
      })
    });

    const data = await response.json();
    if (data.status === 'success') {
      return NextResponse.json({ success: true, message: data.message, photoUrl: data.photoUrl });
    } else {
      return NextResponse.json({ success: false, message: data.message }, { status: 400 });
    }
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
