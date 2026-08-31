import {NextResponse} from "next/server";
import { verifyRole } from '@/app/lib/auth';

export const revalidate = 0; // Disable cache to always get fresh data

export async function GET(req: Request) {
 try {
  const {searchParams} = new URL(req.url);
  const pin = searchParams.get("pin");
  
  // VERIFY PIN (Runner or Data Entry)
  const isRunner = await verifyRole(pin || "", "runner");
  const isDataEntry = await verifyRole(pin || "", "data-entry");
  if (!isRunner && !isDataEntry) {
   return NextResponse.json(
    {success: false, message: "Unauthorized: Invalid PIN"},
    {status: 401},
   );
  }

  // Fetch via CSV
  const MASTER_ID = "1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8";
  const csvUrl = `https://docs.google.com/spreadsheets/d/${MASTER_ID}/gviz/tq?tqx=out:csv&sheet=Antrean+Skor&headers=1`;
  
  const response = await fetch(csvUrl, { cache: 'no-store' });
  const csvText = await response.text();

  const lines = csvText.split("\n");
  if (lines.length < 2) {
    return NextResponse.json({success: true, data: []});
  }

  const headers = lines[0].split('","').map(h => h.replace(/^"|"$/g, '').trim());
  
  const historyData = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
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
    
    // Include all rows, we want history!
    historyData.push(item);
  }

  // Reverse so newest is first
  historyData.reverse();

  return NextResponse.json({success: true, data: historyData});
 } catch (error: any) {
  return NextResponse.json(
   {success: false, message: error.message},
   {status: 500},
  );
 }
}
