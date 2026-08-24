import { NextResponse } from "next/server";
import CryptoJS from "crypto-js";

export async function POST(req: Request) {
  try {
    const payload = await req.json();
    const QR_SECRET = process.env.QR_SECRET|| "sangsakala-secure-qr-2026";
    const encryptedStr = CryptoJS.AES.encrypt(JSON.stringify(payload), QR_SECRET).toString();
    return NextResponse.json({ success: true, encryptedStr });
  } catch (error) {
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
