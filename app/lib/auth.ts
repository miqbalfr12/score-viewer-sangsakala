import Papa from "papaparse";

const MASTER_SPREADSHEET_ID = '1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8';
const CSV_URL = `https://docs.google.com/spreadsheets/d/${MASTER_SPREADSHEET_ID}/gviz/tq?tqx=out:csv&sheet=Data%20Panitia`;

// In-memory cache role check (TTL: 30 detik untuk efisiensi)
const roleCache = new Map<string, { result: boolean; expiresAt: number }>();

export async function verifyRole(pin: string, requestedRole: string): Promise<boolean> {
  if (!pin) return false;
  
  const pinStr = pin.toString().trim();
  const MASTER_PIN = process.env.MASTER_PIN || "082026";
  if (pinStr === MASTER_PIN) return true;

  const normalizedRole = requestedRole.toLowerCase().trim();
  const cacheKey = `${pinStr}:${normalizedRole}`;
  const cached = roleCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.result;
  }

  const API_URL =
    process.env.SANGSAKALA_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:4000";

  // 1. Cek via Sangsakala API (PostgreSQL VPS - Utama)
  try {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pin: pinStr,
        role: normalizedRole,
      }),
      cache: "no-store",
    });

    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      if (data.success) {
        roleCache.set(cacheKey, { result: true, expiresAt: Date.now() + 30000 });
        return true;
      }
    } else if (res.status === 401 || res.status === 403) {
      // API merespons PIN salah / role tidak cocok / dinonaktifkan
      roleCache.set(cacheKey, { result: false, expiresAt: Date.now() + 10000 });
      return false;
    }
  } catch (apiError) {
    console.warn("⚠️ [Auth verifyRole] Sangsakala API tidak dapat dijangkau, fallback ke Spreadsheet/ENV:", apiError);
  }

  // 2. Fallback ke Spreadsheet Master (hanya jika API VPS offline)
  try {
    const response = await fetch(CSV_URL + '&cb=' + Date.now(), { cache: 'no-store' });
    if (response.ok) {
      const csvText = await response.text();
      const parsed = Papa.parse(csvText, { header: true, skipEmptyLines: true });
      const panitiaList = parsed.data as any[];

      const matchedPanitia = panitiaList.find(p => p["PIN"]?.toString().trim() === pinStr);
      if (matchedPanitia) {
        const status = (matchedPanitia["Status"] || "").toString().toLowerCase().trim();
        if (!status || status === "aktif" || status === "active") {
          const dbRole = (matchedPanitia["Role"] || matchedPanitia["Peran"] || "").toString().toLowerCase().trim();
          if (dbRole === normalizedRole || dbRole === "admin" || dbRole === "master" || dbRole === "runner_admin") {
            roleCache.set(cacheKey, { result: true, expiresAt: Date.now() + 30000 });
            return true;
          }
        }
      }
    }
  } catch (err) {
    // Abaikan kegagalan spreadsheet
  }

  // 3. Fallback terakhir ke PIN ENV
  let validPin = "123456";
  if (normalizedRole === "absen") validPin = process.env.PIN_ABSEN || "123456";
  else if (normalizedRole === "runner") validPin = process.env.PIN_RUNNER || "123456";
  else if (normalizedRole === "data-entry") validPin = process.env.PIN_DATA_ENTRY || "123456";
  else if (normalizedRole === "validasi") validPin = process.env.PIN_VALIDASI || "123456";

  const isEnvValid = pinStr === validPin;
  if (isEnvValid) {
    roleCache.set(cacheKey, { result: true, expiresAt: Date.now() + 30000 });
  }
  return isEnvValid;
}
