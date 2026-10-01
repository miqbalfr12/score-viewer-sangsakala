import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { idPeserta } = body;
    
    if (!idPeserta) {
      return NextResponse.json({ success: false, message: 'ID Peserta tidak valid' }, { status: 400 });
    }

    // sangsakala-api (PostgreSQL + Penyimpanan Foto Lokal Kilat)
    const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";

    const clientIp =
      request.headers.get("x-forwarded-for") ||
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-real-ip") ||
      "";

    const apiRes = await fetch(`${API_URL}/absen`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(clientIp ? { "x-forwarded-for": clientIp } : {}),
      },
      body: JSON.stringify(body),
    });

    const apiData = await apiRes.json();
    return NextResponse.json(apiData, { status: apiRes.status });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
