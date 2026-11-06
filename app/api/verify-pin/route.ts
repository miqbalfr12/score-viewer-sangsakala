import { NextResponse } from "next/server";
import crypto from "crypto";

function generateHmacJwt(payload: object) {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const secret = process.env.JWT_SECRET || "sangsakala-super-secret-jwt-key-2026-fespati";
  const signature = crypto.createHmac("sha256", secret).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${signature}`;
}

export async function POST(req: Request) {
  try {
    const { pin, role } = await req.json();
    const isProd = process.env.NODE_ENV === "production";
    const MASTER_PIN = process.env.MASTER_PIN || (isProd ? null : "082026");

    // 1. Cek Master PIN (Bypass darurat)
    if (MASTER_PIN && pin === MASTER_PIN) {
      const now = Math.floor(Date.now() / 1000);
      const masterToken = generateHmacJwt({
        userId: "master-admin-bypass",
        name: "Admin Master",
        role: "master",
        iat: now,
        exp: now + 7 * 24 * 3600,
      });
      return NextResponse.json({
        success: true,
        nama: "Admin Master",
        role: "master",
        token: masterToken,
      });
    }

    const API_URL =
      process.env.SANGSAKALA_API_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "http://localhost:4000";

    // 2. Cek via Sangsakala API (PostgreSQL 16 VPS SSOT - Utama)
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin: pin?.toString().trim(),
          role: role ? role.toString().toLowerCase().trim() : undefined,
        }),
        cache: "no-store",
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.success) {
        return NextResponse.json({
          success: true,
          nama: data.nama || data.user?.name || "Panitia",
          role: data.role || data.user?.role || role,
          token: data.accessToken || data.token,
        });
      }

      // Jika API explicitly merespons 401 (PIN salah / inactive) atau 403 (role tidak cocok)
      if (res.status === 401 || res.status === 403) {
        return NextResponse.json(
          {
            success: false,
            message: data.message || "PIN salah atau akun dinonaktifkan",
          },
          { status: res.status }
        );
      }
    } catch (apiError) {
      console.warn(
        "⚠️ [verify-pin] Sangsakala API tidak dapat dijangkau, fallback ke konfigurasi darurat ENV:",
        apiError
      );
    }

    // 3. Fallback ke PIN environment variables (hanya jika server API tidak dapat dihubungi)
    let validPin: string | undefined;
    const requestedRole = (role || "").toLowerCase().trim();
    if (requestedRole === "absen") validPin = process.env.PIN_ABSEN;
    else if (requestedRole === "runner") validPin = process.env.PIN_RUNNER;
    else if (requestedRole === "data-entry") validPin = process.env.PIN_DATA_ENTRY;
    else if (requestedRole === "validasi") validPin = process.env.PIN_VALIDASI;

    if (validPin && pin?.toString().trim() === validPin) {
      const now = Math.floor(Date.now() / 1000);
      const fallbackToken = generateHmacJwt({
        userId: `fallback-${requestedRole}`,
        name: `Petugas ${role}`,
        role: requestedRole,
        iat: now,
        exp: now + 24 * 3600,
      });
      return NextResponse.json({
        success: true,
        nama: `Petugas ${role}`,
        role: role,
        token: fallbackToken,
      });
    }

    return NextResponse.json(
      { success: false, message: "PIN salah atau akun tidak ditemukan" },
      { status: 401 }
    );
  } catch (err) {
    return NextResponse.json(
      { success: false, message: "Terjadi kesalahan server" },
      { status: 500 }
    );
  }
}
