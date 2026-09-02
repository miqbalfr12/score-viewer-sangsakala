import { NextResponse } from "next/server";
import CryptoJS from "crypto-js";
import { verifyRole } from "@/app/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { pin, ...payload } = body;

    // ── Auth: hanya master PIN yang boleh generate QR ──
    const authorized = await verifyRole(pin || "", "validasi");
    if (!authorized) {
      return NextResponse.json({ success: false, message: "Akses ditolak. PIN tidak valid." }, { status: 401 });
    }

    const QR_SECRET = process.env.QR_SECRET || "sangsakala-secure-qr-2026";
    const encryptedStr = CryptoJS.AES.encrypt(JSON.stringify(payload), QR_SECRET).toString();
    return NextResponse.json({ success: true, encryptedStr });
  } catch (error) {
    console.error("generate-qr-string error:", error);
    return NextResponse.json({ success: false, message: "Terjadi kesalahan internal." }, { status: 500 });
  }
}
