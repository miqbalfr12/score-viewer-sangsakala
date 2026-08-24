const fs = require('fs');

const code = \import { NextResponse } from 'next/server';
import { renderToBuffer } from '@react-pdf/renderer';
import { ETicketPDF } from './ETicketPDF';
import QRCode from 'qrcode';
import React from 'react';
import { KUMPULAN_SHEET } from '@/lib/constants';

const GAS_URL = process.env.SCORE_VIEWER_GAS_URL || 'https://script.google.com/macros/s/GANTI_DENGAN_URL_GAS_ANDA/exec';
const WA_BOT_URL = process.env.URL_WABOT || 'http://localhost:3001/webhook-kirim';
const MASTER_SPREADSHEET_ID = '1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8';
// Gunakan env var untuk Subdomain Event, fallback ke 'event'
const EVENT_SUBDOMAIN = process.env.NEXT_PUBLIC_EVENT_SUBDOMAIN || 'event';
const BASE_URL = \https://\.sangsakala.com\;

function getCategorySheetId(kategoriString: string): string | null {
  if (!kategoriString) return null;
  const k = kategoriString.toLowerCase();
  
  let matchKey = '';
  if (k.includes('u9') && k.includes('putra')) matchKey = 'u9-putra';
  else if (k.includes('u9') && k.includes('putri')) matchKey = 'u9-putri';
  else if (k.includes('u12') && k.includes('putra')) matchKey = 'u12-putra';
  else if (k.includes('u12') && k.includes('putri')) matchKey = 'u12-putri';
  else if (k.includes('u15') && k.includes('putra')) matchKey = 'u15-putra';
  else if (k.includes('u15') && k.includes('putri')) matchKey = 'u15-putri';
  else if (k.includes('dewasa') && k.includes('putra')) matchKey = 'dewasa-putra';
  else if (k.includes('dewasa') && k.includes('putri')) matchKey = 'dewasa-putri';

  if (matchKey && KUMPULAN_SHEET[matchKey]) {
    return KUMPULAN_SHEET[matchKey].id;
  }
  return null;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId } = body;

    if (!orderId) {
      return NextResponse.json({ success: false, message: 'Order ID harus diisi.' }, { status: 400 });
    }

    const gasResponse = await fetch(GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'validate-payment',
        orderId,
        spreadsheetId: MASTER_SPREADSHEET_ID,
        isMaster: true
      }),
    });
    
    const gasText = await gasResponse.text();
    let gasData;
    try {
      gasData = JSON.parse(gasText);
    } catch (e) {
      throw new Error("Gagal terhubung ke Google Apps Script.");
    }

    if (gasData.status !== 'success') {
      throw new Error(gasData.message || 'Gagal memvalidasi di Google Sheets');
    }

    const participants = gasData.participants;
    
    // Kelompokkan peserta berdasarkan nomor WhatsApp (Koordinator)
    const groupedByPhone: Record<string, any[]> = {};
    for (const p of participants) {
      const rawPhone = p['WhatsApp'] || p['No kontak'] || '';
      if (rawPhone) {
        const cleanPhone = rawPhone.toString().replace(/'/g, '');
        if (!groupedByPhone[cleanPhone]) groupedByPhone[cleanPhone] = [];
        groupedByPhone[cleanPhone].push(p);
      }
    }

    for (const [phone, group] of Object.entries(groupedByPhone)) {
      
      // Jika kolektif (lebih dari 1 peserta di nomor yang sama)
      if (group.length > 1) {
        const orderIdVal = group[0]['Order ID'] || orderId;
        const koordinator = group[0]['Koordinator'] || group[0]['Nama'] || 'Koordinator';
        
        let reportMsg = \? *LAPORAN PEMBAYARAN KOLEKTIF DIVALIDASI*\\n\\n\;
        reportMsg += \Halo *\*, pembayaran untuk Order ID *\* telah berhasil divalidasi.\\n\\n\;
        reportMsg += \Berikut adalah daftar \ peserta Anda:\\n\;
        
        group.forEach((p, idx) => {
          const nama = p['Name'] || p['Nama Peserta'] || p['Nama'] || 'Peserta';
          const id = p['ID Peserta'] || '-';
          const kat = p['Kategori'] || '-';
          reportMsg += \\. \ (\) - \\\n\;
        });

        reportMsg += \\\nSemua E-Ticket terlampir pada pesan di bawah ini.\\n\\n\;
        reportMsg += \Cek status & cetak ulang tiket kolektif Anda di dashboard:\\n\;
        reportMsg += \?? Dashboard Kolektif: \/dashboard?kolektif=\\\n\\n\;
        reportMsg += \Terima kasih!\;

        // 1. Kirim Laporan Kolektif
        try {
          await fetch(WA_BOT_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nomor: phone, pesan: reportMsg })
          });
        } catch (err) { console.error(err); }

        // 2. Kirim PDF masing-masing
        for (const p of group) {
          const categorySheetId = getCategorySheetId(p['Kategori'] || '') || MASTER_SPREADSHEET_ID;
          const qrPayload = JSON.stringify({ id: p['ID Peserta'], ssId: categorySheetId });
          const qrDataUrl = await QRCode.toDataURL(qrPayload, { errorCorrectionLevel: 'M', margin: 1, width: 300 });
          const pdfBuffer = await renderToBuffer(React.createElement(ETicketPDF, { participant: p, qrDataUrl }));
          const base64Pdf = pdfBuffer.toString('base64');
          
          const nama = p['Name'] || p['Nama Peserta'] || p['Nama'] || p['Koordinator'] || 'Peserta';
          const cleanName = nama.replace(/[^a-zA-Z0-9]/g, '_');

          try {
            await fetch(WA_BOT_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                nomor: phone,
                pesan: \?? E-Ticket: *\* (\)\\n\\n?? Dashboard Individu: \/dashboard?peserta=\\,
                file: {
                  mimetype: 'application/pdf',
                  filename: \E-Ticket_\.pdf\,
                  data: base64Pdf
                }
              })
            });
          } catch (err) { console.error(err); }
        }

      } else {
        // JIKA INDIVIDU (Hanya 1 orang)
        const p = group[0];
        const categorySheetId = getCategorySheetId(p['Kategori'] || '') || MASTER_SPREADSHEET_ID;
        const qrPayload = JSON.stringify({ id: p['ID Peserta'], ssId: categorySheetId });
        const qrDataUrl = await QRCode.toDataURL(qrPayload, { errorCorrectionLevel: 'M', margin: 1, width: 300 });
        const pdfBuffer = await renderToBuffer(React.createElement(ETicketPDF, { participant: p, qrDataUrl }));
        const base64Pdf = pdfBuffer.toString('base64');
        
        const namaPeserta = p['Name'] || p['Nama Peserta'] || p['Nama'] || p['Koordinator'] || 'Peserta';
        const idPeserta = p['ID Peserta'] || '-';
        const cleanName = namaPeserta.replace(/[^a-zA-Z0-9]/g, '_');

        let waMessage = \? *PEMBAYARAN DIVALIDASI*\\n\\n\;
        waMessage += \Halo, pembayaran untuk *\* (\) telah berhasil divalidasi.\\n\\n\;
        waMessage += \Terlampir adalah E-Ticket Anda. Silakan tunjukkan QR Code pada ID Card ini di lokasi pendaftaran ulang / absensi.\\n\\n\;
        waMessage += \Cek status & cetak ulang tiket kapan saja di dashboard:\\n\;
        waMessage += \?? Dashboard Peserta: \/dashboard?peserta=\\\n\\n\;
        waMessage += \Terima kasih!\;

        try {
          await fetch(WA_BOT_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              nomor: phone,
              pesan: waMessage,
              file: {
                mimetype: 'application/pdf',
                filename: \E-Ticket_\.pdf\,
                data: base64Pdf
              }
            })
          });
        } catch (err) { console.error(err); }
      }
    }

    return NextResponse.json({ success: true, message: 'Validasi berhasil. Status LUNAS dan Laporan/E-Ticket telah dikirim.' });
  } catch (error: any) {
    console.error('Validation Error:', error);
    return NextResponse.json({ success: false, message: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
\;

fs.writeFileSync('app/api/validate-payment/route.ts', code);
