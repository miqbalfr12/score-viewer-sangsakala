import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const { kategori, pin } = body;

    const MASTER_PIN = process.env.MASTER_PIN || "082026";
    const socketSecret = process.env.SOCKET_SECRET || "SANGSAKALA_SECRET";
    const socketUrl =
      process.env.INTERNAL_SOCKET_URL ||
      process.env.NEXT_PUBLIC_SOCKET_URL ||
      "http://localhost:3002";

    // Forward perintah clear-cache ke socket server lokal menggunakan x-socket-secret
    const res = await fetch(`${socketUrl}/clear-cache`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-socket-secret": socketSecret,
        ...(pin ? { "x-pin": String(pin) } : {}),
      },
      body: JSON.stringify({ kategori: kategori || null }),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      return NextResponse.json(
        { success: false, message: errorData.error || "Gagal refresh cache socket" },
        { status: res.status }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Perintah refresh live score berhasil dibroadcast!",
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Internal server error" },
      { status: 500 }
    );
  }
}
