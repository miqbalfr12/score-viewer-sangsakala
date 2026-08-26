import {NextResponse} from "next/server";

export async function POST(req: Request) {
 try {
  const {pin, role} = await req.json();
  const MASTER_PIN = process.env.MASTER_PIN || "082026";
  
  let validPin = "123456"; // Default fallback
  
  if (role === "absen") validPin = process.env.PIN_ABSEN || "123456";
  else if (role === "runner") validPin = process.env.PIN_RUNNER || "123456";
  else if (role === "data-entry") validPin = process.env.PIN_DATA_ENTRY || "123456";
  else if (role === "validasi") validPin = process.env.PIN_VALIDASI || "123456";

  if (pin === MASTER_PIN || pin === validPin) {
   return NextResponse.json({success: true});
  }
  return NextResponse.json(
   {success: false, message: "PIN salah"},
   {status: 401},
  );
 } catch (err) {
  return NextResponse.json({success: false}, {status: 500});
 }
}
