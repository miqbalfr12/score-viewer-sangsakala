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
