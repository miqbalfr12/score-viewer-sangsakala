import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { pin, role } = await req.json();
    const MASTER_PIN = process.env.MASTER_PIN || "082026";

    // 1. Cek Master PIN (Bypass darurat)
    if (pin === MASTER_PIN) {
      return NextResponse.json({
        success: true,
        nama: "Admin Master",
        role: "master",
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
      return NextResponse.json({
        success: true,
        nama: `Petugas ${role}`,
        role: role,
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
