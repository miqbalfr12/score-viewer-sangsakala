import crypto from "crypto";

const isProd = process.env.NODE_ENV === "production";
const SESSION_SECRET = process.env.JWT_SECRET || process.env.MASTER_PIN || (isProd ? "" : "sangsakala-session-secret-salt-2026");

export interface SessionPayload {
  role: string;
  name?: string;
  userId?: string;
  createdAt: number;
}

/**
 * Membuat token session bertanda tangan HMAC SHA-256 (Anti-Tampering)
 * Task S1.10: Mencegah manipulasi session cookie Base64 polos
 */
export function createSignedSessionToken(payload: Omit<SessionPayload, "createdAt">): string {
  const secret = SESSION_SECRET || "sangsakala-fallback-sign-key";
  const fullPayload: SessionPayload = {
    ...payload,
    createdAt: Date.now(),
  };
  const dataB64 = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", secret)
    .update(dataB64)
    .digest("base64url");
  return `${dataB64}.${signature}`;
}

/**
 * Memvalidasi token session bertanda tangan HMAC
 */
export function verifySignedSessionToken(token: string, maxAgeMs: number = 7 * 24 * 60 * 60 * 1000): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [dataB64, signature] = token.split(".");
  if (!dataB64 || !signature) return null;

  try {
    const secret = SESSION_SECRET || "sangsakala-fallback-sign-key";
    const expectedSig = crypto
      .createHmac("sha256", secret)
      .update(dataB64)
      .digest("base64url");

    if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig))) {
      return null;
    }

    const payload: SessionPayload = JSON.parse(Buffer.from(dataB64, "base64url").toString("utf8"));
    if (Date.now() - payload.createdAt > maxAgeMs) {
      return null; // Expired
    }
    return payload;
  } catch {
    return null;
  }
}

// In-memory cache role check (TTL: 30 detik untuk efisiensi)
const roleCache = new Map<string, { result: boolean; expiresAt: number }>();

export async function verifyRole(pin: string, requestedRole: string): Promise<boolean> {
  if (!pin) return false;
  
  const pinStr = pin.toString().trim();
  const isProd = process.env.NODE_ENV === "production";
  const MASTER_PIN = process.env.MASTER_PIN || (isProd ? null : "082026");
  if (MASTER_PIN && pinStr === MASTER_PIN) return true;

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
    console.warn("⚠️ [Auth verifyRole] Sangsakala API tidak dapat dijangkau:", apiError);
  }

  // 2. Fallback ke PIN ENV resmi jika dikonfigurasi
  let validPin: string | undefined;
  if (normalizedRole === "absen") validPin = process.env.PIN_ABSEN;
  else if (normalizedRole === "runner") validPin = process.env.PIN_RUNNER;
  else if (normalizedRole === "data-entry") validPin = process.env.PIN_DATA_ENTRY;
  else if (normalizedRole === "validasi") validPin = process.env.PIN_VALIDASI;

  if (validPin && pinStr === validPin) {
    roleCache.set(cacheKey, { result: true, expiresAt: Date.now() + 30000 });
    return true;
  }

  return false;
}
