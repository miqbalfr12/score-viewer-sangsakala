import { NextResponse } from 'next/server';

const API_URL = process.env.SANGSAKALA_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export async function POST(request: Request) {
  try {
    const { id, nisn } = await request.json();
    
    if (!id || nisn === undefined || nisn === null) {
      return NextResponse.json({ success: false, message: "Data tidak lengkap. ID dan NISN wajib diisi." }, { status: 400 });
    }

    const nisnClean = nisn.toString().trim();

    // 1. Simpan ke database PostgreSQL VPS via Sangsakala API
    let pgSuccess = false;
    try {
      const apiRes = await fetch(`${API_URL}/register/update-nisn`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, nisn: nisnClean }),
      });
      if (apiRes.ok) {
        const apiJson = await apiRes.json();
        if (apiJson.success) pgSuccess = true;
      }
    } catch (err: any) {
      console.warn("[update-nisn] Sangsakala API call warning:", err.message);
    }

    if (pgSuccess) {
      // Clear socket cache agar score-viewer & dashboard terupdate cepat
      const socketUrl = process.env.INTERNAL_SOCKET_URL || process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:3002";
      fetch(`${socketUrl}/clear-cache`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-socket-secret": process.env.SOCKET_SECRET || "SANGSAKALA_SECRET",
        },
      }).catch(() => {});

      return NextResponse.json({
        success: true,
        message: "Data NISN berhasil diperbarui!",
        nisn: nisnClean,
      });
    }

    return NextResponse.json({ success: false, message: "Gagal memperbarui data NISN ke database." }, { status: 500 });

  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message || "Internal Server Error" }, { status: 500 });
  }
}
