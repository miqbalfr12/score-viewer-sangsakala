import { NextResponse } from "next/server";
import { verifyRole } from "@/app/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId, pCatId, isFree = true, pin } = body;

    // Auth check
    const authorized = await verifyRole(pin || "", "validasi");
    if (!authorized) {
      return NextResponse.json(
        { success: false, message: "Akses ditolak. PIN tidak valid." },
        { status: 401 }
      );
    }

    if (!orderId && !pCatId) {
      return NextResponse.json(
        { success: false, message: "Order ID atau ID Kategori Peserta (pCatId) harus diisi." },
        { status: 400 }
      );
    }

    const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";

    const clientIp =
      request.headers.get("x-forwarded-for") ||
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-real-ip") ||
      "";

    const apiRes = await fetch(`${API_URL}/payments/free-bypass`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-pin": pin || "",
        ...(clientIp ? { "x-forwarded-for": clientIp } : {}),
      },
      body: JSON.stringify({ orderId, pCatId, isFree, pin }),
    });

    const apiData = await apiRes.json();
    return NextResponse.json(apiData, { status: apiRes.status });

    return NextResponse.json({
      success: true,
      message: "Free bypass berhasil diproses.",
      isFreeBypass: isFree,
    });
  } catch (error: any) {
    console.error("❌ [Free Bypass API Error]:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
