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
