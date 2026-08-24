import { NextResponse } from 'next/server';

const GAS_URL = process.env.SCORE_VIEWER_GAS_URL || '';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { queueRowIndex, idPeserta, kategori, tahapan, rambahan, scores, photoUrl } = body;
    
    const response = await fetch(GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'input-score',
        queueRowIndex, idPeserta, kategori, tahapan, rambahan, scores, photoUrl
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
