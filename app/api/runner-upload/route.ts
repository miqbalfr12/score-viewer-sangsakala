import { NextResponse } from 'next/server';
import { verifyRole } from '@/app/lib/auth';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { pin, idPeserta, fileBase64, kategori } = body;
    
    // VERIFY PIN
    const isAuthorized = await verifyRole(pin, "runner");
    if (!isAuthorized) {
      return NextResponse.json({ success: false, message: "Unauthorized: Invalid PIN" }, { status: 401 });
    }

    if (!idPeserta || !fileBase64) {
      return NextResponse.json({ success: false, message: 'Data tidak lengkap (ID Peserta dan Foto wajib diisi)' }, { status: 400 });
    }

    // 🚀 Kirim langsung ke sangsakala-api (PostgreSQL 16 SSOT)
    const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";

    const clientIp =
      request.headers.get("x-forwarded-for") ||
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-real-ip") ||
      "";

    const apiRes = await fetch(`${API_URL}/queue/upload`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(clientIp ? { "x-forwarded-for": clientIp } : {}),
      },
      body: JSON.stringify(body),
    });

    const apiData = await apiRes.json().catch(() => ({}));

    if (apiRes.ok && apiData.success) {
      const socketUrl = process.env.INTERNAL_SOCKET_URL || process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3002';
      const socketPayload = {
        isQueueUpdate: true,
        kategori,
        queueId: apiData.id,
        idPeserta,
        namaPeserta: body.namaPeserta,
        tahapan: body.tahapan,
        superseded: apiData.superseded || false,
        timestamp: new Date().toISOString(),
      };

      fetch(`${socketUrl}/notify-queue`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-socket-secret': process.env.SOCKET_SECRET || 'SANGSAKALA_SECRET',
        },
        body: JSON.stringify(socketPayload),
      }).catch(() => {});

      fetch(`${socketUrl}/clear-cache`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-socket-secret': process.env.SOCKET_SECRET || 'SANGSAKALA_SECRET',
        },
        body: JSON.stringify(socketPayload),
      }).catch(() => {});

      return NextResponse.json({
        success: true,
        message: apiData.message || "Scorecard tersimpan di antrean!",
        id: apiData.id,
        superseded: apiData.superseded || false,
      });
    }

    return NextResponse.json(
      { success: false, message: apiData.message || "Gagal menyimpan scorecard ke API" },
      { status: apiRes.status || 500 }
    );
  } catch (error: any) {
    console.error(`[runner-upload] ❌ Error internal:`, error.message);
    return NextResponse.json({ success: false, message: error.message || "Internal Server Error" }, { status: 500 });
  }
}
