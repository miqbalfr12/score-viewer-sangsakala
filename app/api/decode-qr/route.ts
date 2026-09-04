import {NextResponse} from "next/server";
import CryptoJS from "crypto-js";
import { verifyRole } from "@/app/lib/auth";

export async function POST(req: Request) {
 try {
  const {encryptedData, pin} = await req.json();

  // 1. Verify PIN
  const isAuthorized = await verifyRole(pin, "absen");
  if (!isAuthorized) {
   return NextResponse.json(
    {success: false, message: "PIN Panitia tidak valid"},
    {status: 401},
   );
  }

  if (!encryptedData) {
   return NextResponse.json(
    {success: false, message: "Data QR tidak valid"},
    {status: 400},
   );
  }

  // 2. Decode QR Securely
  const QR_SECRET = process.env.QR_SECRET || "sangsakala-secure-qr-2026";
  const bytes = CryptoJS.AES.decrypt(encryptedData, QR_SECRET);
  const decryptedString = bytes.toString(CryptoJS.enc.Utf8);

  if (!decryptedString) {
   return NextResponse.json(
    {success: false, message: "QR Code tidak valid atau dari event lain."},
    {status: 400},
   );
  }

  const payload = JSON.parse(decryptedString);

  return NextResponse.json({success: true, payload});
 } catch (error) {
  console.error("Failed to decode QR:", error);
  return NextResponse.json(
   {success: false, message: "Gagal memproses QR Code"},
   {status: 500},
  );
 }
}
