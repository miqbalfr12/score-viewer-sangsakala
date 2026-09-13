import { NextResponse } from 'next/server';
import Papa from 'papaparse';

const MASTER_SPREADSHEET_ID = '1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8';
// Gunakan CSV endpoint yang sama seperti Live Scoring
const CSV_URL = `https://docs.google.com/spreadsheets/d/${MASTER_SPREADSHEET_ID}/gviz/tq?tqx=out:csv&sheet=Pendaftaran%20Event`;
const API_URL = process.env.SANGSAKALA_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

// Agar selalu fetch data terbaru dan tidak menggunakan cache lama
export const revalidate = 5;

export async function POST(request: Request) {
  try {
    const { id } = await request.json();
    if (!id) return NextResponse.json({ success: false, message: 'ID diperlukan' }, { status: 400 });

    // 1. PRIORITAS 1: Ambil dari database PostgreSQL lokal via sangsakala-api
    try {
      const apiRes = await fetch(`${API_URL}/register/dashboard-data`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
        cache: "no-store",
      });
      if (apiRes.ok) {
        const json = await apiRes.json();
        if (json.success && json.data) {
          return NextResponse.json(json);
        }
      }
    } catch (apiErr: any) {
      console.warn("[dashboard-data] Local API error, fallback ke sheets:", apiErr.message);
    }

    // 2. FALLBACK: Ambil dari CSV Google Sheets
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
        if (!foundData || pid === id) {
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
