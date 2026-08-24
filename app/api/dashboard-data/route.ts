import { NextResponse } from 'next/server';
import Papa from 'papaparse';

const MASTER_SPREADSHEET_ID = '1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8';
// Gunakan CSV endpoint yang sama seperti Live Scoring
const CSV_URL = `https://docs.google.com/spreadsheets/d/${MASTER_SPREADSHEET_ID}/gviz/tq?tqx=out:csv&sheet=Pendaftaran%20Event`;

// Agar selalu fetch data terbaru dan tidak menggunakan cache lama
export const revalidate = 0;

export async function POST(request: Request) {
  try {
    const { id } = await request.json();
    if (!id) return NextResponse.json({ success: false, message: 'ID diperlukan' }, { status: 400 });

    const response = await fetch(CSV_URL, { cache: 'no-store' });
    if (!response.ok) {
      throw new Error('Gagal mengakses Spreadsheet Master. Pastikan aksesnya "Siapa saja yang memiliki link".');
    }
    
    const csvText = await response.text();
    
    const { data } = Papa.parse(csvText, {
      header: true,
      skipEmptyLines: true,
    });

    let foundData = false;
    let orderStatus = "";
    let buktiUrl = "";
    let total = 0;
    let koordinator = "";
    const participants: any[] = [];

    for (const row of data as any[]) {
      const oid = row['Order ID'];
      const pid = row['ID Peserta'];
      
      if (oid === id || pid === id) {
        if (!foundData) {
          orderStatus = row['Status Tagihan'] || '';
          buktiUrl = row['Bukti Pembayaran'] || '';
          
          const totalRaw = row['Total Tagihan'] || row['Total Price'] || row['Total Harga'] || '0';
          total = parseFloat(totalRaw.toString().replace(/[^0-9]/g, '')) || 0;
          
          koordinator = row['Koordinator'] || 'Anonim';
          foundData = true;
        }
        participants.push(row);
      }
    }

    if (!foundData) {
      return NextResponse.json({ success: false, message: 'Data tidak ditemukan.' }, { status: 404 });
    }

    const payload = {
      orderId: participants[0]['Order ID'],
      statusTagihan: orderStatus,
      buktiUrl: buktiUrl,
      total: total,
      koordinator: koordinator,
      participants: participants
    };

    return NextResponse.json({ success: true, data: payload });

  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
