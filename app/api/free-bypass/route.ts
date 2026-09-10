import { NextResponse } from "next/server";
import { verifyRole } from "@/app/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId, isFree = true, pin } = body;

    // Auth check
    const authorized = await verifyRole(pin || "", "validasi");
    if (!authorized) {
      return NextResponse.json(
        { success: false, message: "Akses ditolak. PIN tidak valid." },
        { status: 401 }
      );
    }

    if (!orderId) {
      return NextResponse.json(
        { success: false, message: "Order ID harus diisi." },
        { status: 400 }
      );
    }

    const USE_NEW_BACKEND = process.env.NEXT_PUBLIC_USE_NEW_BACKEND === "true";
    const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";

    if (USE_NEW_BACKEND) {
      const apiRes = await fetch(`${API_URL}/payments/free-bypass`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-pin": pin || "",
        },
        body: JSON.stringify({ orderId, isFree, pin }),
      });

      const apiData = await apiRes.json();
      return NextResponse.json(apiData, { status: apiRes.status });
    }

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
