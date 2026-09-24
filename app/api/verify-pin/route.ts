import { NextResponse } from "next/server";
import Papa from "papaparse";

const MASTER_SPREADSHEET_ID = "1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8";
const CSV_URL = `https://docs.google.com/spreadsheets/d/${MASTER_SPREADSHEET_ID}/gviz/tq?tqx=out:csv&sheet=Data%20Panitia`;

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

    // 2. Cek via Sangsakala API (PostgreSQL VPS - Utama)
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
        "⚠️ [verify-pin] Sangsakala API tidak dapat dijangkau, fallback ke Spreadsheet/ENV:",
        apiError
      );
    }

    // 3. Fallback ke Spreadsheet Master -> Tab "Data Panitia" (Hanya jika API offline)
    try {
      const response = await fetch(CSV_URL + "&cb=" + Date.now(), {
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error("Gagal mengakses Spreadsheet Data Panitia");
      }

      const csvText = await response.text();
      const parsed = Papa.parse(csvText, { header: true, skipEmptyLines: true });
      const panitiaList = parsed.data as any[];

      // 4. Cari panitia berdasarkan PIN
      const matchedPanitia = panitiaList.find(
        (p) => p["PIN"]?.toString().trim() === pin?.toString().trim()
      );

      if (!matchedPanitia) {
        return NextResponse.json(
          { success: false, message: "PIN tidak terdaftar di Data Panitia" },
          { status: 401 }
        );
      }

      // 5. Cek Status Aktif
      const status = (matchedPanitia["Status"] || "").toString().toLowerCase().trim();
      if (status && status !== "aktif" && status !== "active") {
        return NextResponse.json(
          { success: false, message: "PIN Anda sedang dinonaktifkan oleh Admin" },
          { status: 401 }
        );
      }

      // 6. Cek kecocokan Role
      const dbRole = (matchedPanitia["Role"] || matchedPanitia["Peran"] || "")
        .toString()
        .toLowerCase()
        .trim();

      const requestedRole = (role || "").toLowerCase().trim();
      if (
        dbRole === requestedRole ||
        dbRole === "admin" ||
        dbRole === "master"
      ) {
        return NextResponse.json({
          success: true,
          nama:
            matchedPanitia["Nama"] ||
            matchedPanitia["Nama Panitia"] ||
            "Panitia",
          role: dbRole,
        });
      } else {
        return NextResponse.json(
          {
            success: false,
            message: `Akses ditolak. Anda terdaftar sebagai ${dbRole.toUpperCase()}, bukan ${requestedRole.toUpperCase()}`,
          },
          { status: 403 }
        );
      }
    } catch (sheetError) {
      // 7. Fallback ke PIN environment variables JIKA gagal fetch spreadsheet
      console.error(
        "Gagal verifikasi dari sheet, menggunakan fallback ENV",
        sheetError
      );

      let validPin = "123456";
      const requestedRole = (role || "").toLowerCase().trim();
      if (requestedRole === "absen") validPin = process.env.PIN_ABSEN || "123456";
      else if (requestedRole === "runner") validPin = process.env.PIN_RUNNER || "123456";
      else if (requestedRole === "data-entry")
        validPin = process.env.PIN_DATA_ENTRY || "123456";
      else if (requestedRole === "validasi")
        validPin = process.env.PIN_VALIDASI || "123456";

      if (pin?.toString().trim() === validPin) {
        return NextResponse.json({
          success: true,
          nama: `Petugas ${role}`,
          role: role,
        });
      }

      return NextResponse.json(
        { success: false, message: "PIN salah" },
        { status: 401 }
      );
    }
  } catch (err) {
    return NextResponse.json(
      { success: false, message: "Terjadi kesalahan server" },
      { status: 500 }
    );
  }
}
