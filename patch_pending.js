const fs = require('fs');
fs.mkdirSync('app/api/pending-validations', { recursive: true });
fs.writeFileSync('app/api/pending-validations/route.ts', 
import { NextResponse } from 'next/server';

const GAS_URL = process.env.SCORE_VIEWER_GAS_URL || '';
const MASTER_SPREADSHEET_ID = '1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8';

export async function GET() {
  try {
    const response = await fetch(GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'get-pending-payments',
        spreadsheetId: MASTER_SPREADSHEET_ID,
        isMaster: true
      })
    });

    const data = await response.json();
    if (data.status === 'success') {
      return NextResponse.json({ success: true, data: data.data });
    } else {
      return NextResponse.json({ success: false, message: data.message }, { status: 400 });
    }
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
);
console.log('Created pending-validations API');
