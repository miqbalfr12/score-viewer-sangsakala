import { NextResponse } from 'next/server';
import { verifyRole } from '@/app/lib/auth';


export async function POST(request: Request) {
  try {
    const { orderId, pin, alasan } = await request.json();

    // ── Auth: hanya role "validasi" atau master PIN ──
    const authorized = await verifyRole(pin || "", "validasi");
    if (!authorized) {
      return NextResponse.json({ success: false, message: 'Akses ditolak. PIN tidak valid.' }, { status: 401 });
    }
    
    if (!orderId) {
      return NextResponse.json({ success: false, message: 'Order ID tidak valid' }, { status: 400 });
    }

    // 🚀 sangsakala-api (PostgreSQL + WA Bot langsung)
    const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";

    const clientIp =
      request.headers.get("x-forwarded-for") ||
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-real-ip") ||
      "";

    const apiRes = await fetch(`${API_URL}/payments/reject`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(clientIp ? { "x-forwarded-for": clientIp } : {}),
      },
      body: JSON.stringify({ orderId, pin, alasan }),
    });
    const apiData = await apiRes.json().catch(() => null);
    return NextResponse.json(
      apiData || { success: false, message: `Gagal menolak pembayaran (${apiRes.status})` },
      { status: apiRes.status || 500 }
    );
  } catch (error: any) {
    console.error('Reject payment error:', error);
    return NextResponse.json({ success: false, message: error.message || 'Internal server error' }, { status: 500 });
  }
}
