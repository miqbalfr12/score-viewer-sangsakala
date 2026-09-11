import {NextResponse} from "next/server";
import Papa from "papaparse";
import { verifyRole } from '@/app/lib/auth';

const MASTER_SPREADSHEET_ID = '1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8';
const CSV_URL = `https://docs.google.com/spreadsheets/d/${MASTER_SPREADSHEET_ID}/gviz/tq?tqx=out:csv&sheet=Scorecard%20Uploads`;

export const revalidate = 0; // Disable cache to always get fresh data

export async function GET(req: Request) {
 try {
  const {searchParams} = new URL(req.url);
  const pin = searchParams.get("pin");

  // VERIFY PIN
  const isAuthorized = await verifyRole(pin || "", "data-entry");
  if (!isAuthorized) {
   return NextResponse.json(
    {success: false, message: "Unauthorized: Invalid PIN"},
    {status: 401},
   );
  }

  // 🚀 PRIORITAS 1: Ambil antrean langsung dari sangsakala-api (PostgreSQL < 10ms)
  const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";

  try {
    const apiRes = await fetch(`${API_URL}/queue?status=PENDING`, { cache: "no-store" });
    if (apiRes.ok) {
      const apiData = await apiRes.json();
      const items = (apiData.data || []).map((item: any) => {
        let photoUrl = item["URL Foto"] || item.photoUrl || "";
        if (photoUrl.includes("/uploads/")) {
          const idx = photoUrl.indexOf("/uploads/");
          photoUrl = photoUrl.substring(idx);
        }
        return {
          ...item,
          "URL Foto": photoUrl,
          photoUrl: photoUrl,
          queueId: item.queueId || item.id,
        };
      });
      return NextResponse.json({ success: true, data: items });
    }
    console.warn(`[get-score-queue] ⚠️ sangsakala-api error (${apiRes.status}), beralih ke CSV Google Sheets...`);
  } catch (err: any) {
    console.warn(`[get-score-queue] ⚠️ sangsakala-api offline (${err.message}), beralih otomatis ke CSV Google Sheets!`);
  }

  // 📋 FALLBACK / SISTEM LAMA: Fetch via CSV Google Sheets
  const MASTER_ID = "1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8";
  const csvUrl = `https://docs.google.com/spreadsheets/d/${MASTER_ID}/gviz/tq?tqx=out:csv&sheet=Antrean+Skor&headers=1`;
  
  const response = await fetch(csvUrl, { cache: 'no-store' });
  const csvText = await response.text();

  // Simple CSV parser
  const lines = csvText.split("\n");
  if (lines.length < 2) {
    return NextResponse.json({success: true, data: []});
  }

  // Extract headers
  const headers = lines[0].split('","').map(h => h.replace(/^"|"$/g, '').trim());
  
  const queueData = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    // Parse CSV line safely (handle commas inside quotes)
    const values = [];
    let currentVal = "";
    let insideQuotes = false;
    for (let j = 0; j < line.length; j++) {
      const char = line[j];
      if (char === '"') {
        insideQuotes = !insideQuotes;
      } else if (char === ',' && !insideQuotes) {
        values.push(currentVal);
        currentVal = "";
      } else {
        currentVal += char;
      }
    }
    values.push(currentVal);

    let item: any = {};
    for (let c = 0; c < headers.length; c++) {
      item[headers[c]] = values[c] ? values[c].replace(/^"|"$/g, '') : "";
    }
    
    // Convert Google Drive view URL to embeddable preview URL
    if (item["URL Foto"]) {
      let fileId = "";
      if (item["URL Foto"].includes("file/d/")) {
        const match = item["URL Foto"].match(/file\/d\/([a-zA-Z0-9_-]+)/);
        if (match && match[1]) fileId = match[1];
      } else if (item["URL Foto"].includes("id=")) {
        const match = item["URL Foto"].match(/id=([a-zA-Z0-9_-]+)/);
        if (match && match[1]) fileId = match[1];
      }
      
      if (fileId) {
        item["URL Foto"] = `https://drive.google.com/file/d/${fileId}/preview`;
      }
    }
    
    // Only add if status is not DONE
    if (item["Status"] !== "DONE") {
      item.rowIndex = i + 1; // Google Sheet row index (1 for header, i+1 for data row)
      queueData.push(item);
    }
  }

  return NextResponse.json({success: true, data: queueData});
 } catch (error: any) {
  return NextResponse.json(
   {success: false, message: error.message},
   {status: 500},
  );
 }
}
