import Papa from "papaparse";

const MASTER_SPREADSHEET_ID = '1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8';
const CSV_URL = `https://docs.google.com/spreadsheets/d/${MASTER_SPREADSHEET_ID}/gviz/tq?tqx=out:csv&sheet=Data%20Panitia`;

export async function verifyRole(pin: string, requestedRole: string): Promise<boolean> {
  if (!pin) return false;
  
  const MASTER_PIN = process.env.MASTER_PIN || "082026";
  if (pin.toString() === MASTER_PIN) return true;

  try {
    const response = await fetch(CSV_URL + '&cb=' + Date.now(), { cache: 'no-store' });
    if (!response.ok) throw new Error("Fetch failed");
    
    const csvText = await response.text();
    const parsed = Papa.parse(csvText, { header: true, skipEmptyLines: true });
    const panitiaList = parsed.data as any[];

    const matchedPanitia = panitiaList.find(p => p["PIN"]?.toString().trim() === pin.toString().trim());
    if (!matchedPanitia) return false;

    const status = (matchedPanitia["Status"] || "").toString().toLowerCase().trim();
    if (status && status !== "aktif" && status !== "active") return false;

    const dbRole = (matchedPanitia["Role"] || matchedPanitia["Peran"] || "").toString().toLowerCase().trim();
    if (dbRole === requestedRole.toLowerCase() || dbRole === "admin") return true;

    return false;
  } catch (err) {
    let validPin = "123456";
    if (requestedRole === "absen") validPin = process.env.PIN_ABSEN || "123456";
    else if (requestedRole === "runner") validPin = process.env.PIN_RUNNER || "123456";
    else if (requestedRole === "data-entry") validPin = process.env.PIN_DATA_ENTRY || "123456";
    else if (requestedRole === "validasi") validPin = process.env.PIN_VALIDASI || "123456";

    return pin.toString() === validPin;
  }
}
