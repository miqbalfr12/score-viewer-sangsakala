import { NextResponse } from 'next/server';

const GAS_URL = process.env.SCORE_VIEWER_GAS_URL || '';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { pin, idPeserta, namaPeserta, kategori, tahapan, ssId, fileBase64, mimeType, fileName } = body;
    
    // VERIFY PIN
    const MASTER_PIN = process.env.MASTER_PIN || "082026";
    const PIN_RUNNER = process.env.PIN_RUNNER || "123456";

    if (pin !== MASTER_PIN && pin !== PIN_RUNNER) {
      return NextResponse.json({ success: false, message: "Unauthorized: Invalid PIN" }, { status: 401 });
    }

    if (!idPeserta || !fileBase64) {
      return NextResponse.json({ success: false, message: 'Data tidak lengkap' }, { status: 400 });
    }

    const response = await fetch(GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'runner-upload',
        isMaster: true,
        spreadsheetId: "1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8",
        idPeserta, namaPeserta, kategori, tahapan, ssId, fileBase64, mimeType, fileName
      })
    });

    const data = await response.json();
    if (data.status === 'success') {
      return NextResponse.json({ success: true, message: data.message });
    } else {
      return NextResponse.json({ success: false, message: data.message }, { status: 400 });
    }
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
