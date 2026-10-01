import { NextResponse } from 'next/server';

const API_URL = process.env.SANGSAKALA_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export async function POST(request: Request) {
  try {
    const { id, provinsi, kabupatenKota } = await request.json();
    
    if (!id || !provinsi || !kabupatenKota) {
      return NextResponse.json({ success: false, message: "Data tidak lengkap" }, { status: 400 });
    }

    // 1. Simpan ke database PostgreSQL lokal VPS via Sangsakala API
    const apiRes = await fetch(`${API_URL}/register/update-wilayah`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, provinsi, kabupatenKota }),
    });

    if (apiRes.ok) {
      const apiJson = await apiRes.json();
      
      // Beritahu server socket untuk invalidasi cache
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
        message: apiJson.message || "Data wilayah berhasil diperbarui!"
      });
    }

    const errJson = await apiRes.json().catch(() => ({}));
    return NextResponse.json(
      { success: false, message: errJson.message || "Gagal memperbarui data wilayah." },
      { status: apiRes.status || 500 }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
