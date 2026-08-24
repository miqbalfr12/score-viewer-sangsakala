const fs = require('fs');
fs.mkdirSync('app/api/dashboard-data', { recursive: true });
fs.writeFileSync('app/api/dashboard-data/route.ts', 
import { NextResponse } from 'next/server';

const GAS_URL = process.env.SCORE_VIEWER_GAS_URL || '';
const MASTER_SPREADSHEET_ID = '1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8';

export async function POST(request: Request) {
  try {
    const { id } = await request.json();
    if (!id) return NextResponse.json({ success: false, message: 'ID diperlukan' }, { status: 400 });

    const response = await fetch(GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'get-order-info',
        spreadsheetId: MASTER_SPREADSHEET_ID,
        isMaster: true,
        orderId: id
      })
    });

    const data = await response.json();
    if (data.status === 'success') {
      return NextResponse.json({ success: true, data });
    } else {
      return NextResponse.json({ success: false, message: data.message }, { status: 404 });
    }
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
);
console.log('Created dashboard-data route');
