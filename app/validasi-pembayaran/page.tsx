"use client";

import React, {useState, useEffect} from "react";



export default function ValidasiPembayaranPage() {
 // === Auth State ===
 const [isAuthenticated, setIsAuthenticated] = useState(false);
 const [inputPin, setInputPin] = useState("");
 const [pinError, setPinError] = useState(false);
 const [isAuthChecking, setIsAuthChecking] = useState(true);

 // === App State ===
 const [orderId, setOrderId] = useState("");
 const [isLoading, setIsLoading] = useState(false);
 const [isResending, setIsResending] = useState(false);
 const [status, setStatus] = useState<{
  type: "idle" | "success" | "error";
  message: string;
 }>({type: "idle", message: ""});
 const [pendingList, setPendingList] = useState<any[]>([]);
 const [loadingPending, setLoadingPending] = useState(true);

 // === Check Auth on Load ===
 useEffect(() => {
  const storedPin = sessionStorage.getItem("panitia_pin");
  if (storedPin) {
   fetch("/api/verify-pin", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({pin: storedPin, role: "validasi"}),
   }).then((res) => {
    if (res.ok) {
     setIsAuthenticated(true);
     fetchPending();
    } else {
     sessionStorage.removeItem("panitia_pin");
    }
   }).finally(() => setIsAuthChecking(false));
  } else {
   setIsAuthChecking(false);
  }
 }, []);

 const handleLogin = async (e: React.FormEvent) => {
  e.preventDefault();
  setIsAuthChecking(true);
  try {
   const res = await fetch("/api/verify-pin", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({pin: inputPin, role: "validasi"}),
   });
   if (res.ok) {
    sessionStorage.setItem("panitia_pin", inputPin);
    setIsAuthenticated(true);
    setPinError(false);
    fetchPending();
   } else {
    setPinError(true);
    setInputPin("");
   }
  } catch (err) {
   setPinError(true);
  } finally {
   setIsAuthChecking(false);
  }
 };

 const handleLogout = () => {
  sessionStorage.removeItem("panitia_pin");
  setIsAuthenticated(false);
  setInputPin("");
 };

 const fetchPending = async () => {
  setLoadingPending(true);
  try {
   const res = await fetch("/api/pending-validations");
   const result = await res.json();
   if (result.success) setPendingList(result.data);
  } catch (e) {
   console.error(e);
  } finally {
   setLoadingPending(false);
  }
 };

 const handleReject = async (e: React.FormEvent, targetOrderId: string) => {
  if (e) e.preventDefault();
  if (!targetOrderId) return;

  if (!confirm("Tolak bukti pembayaran ini dan minta unggah ulang?")) return;

  setIsLoading(true);
  setStatus({type: "idle", message: ""});

  try {
   const response = await fetch("/api/reject-payment", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({orderId: targetOrderId}),
   });

   const data = await response.json();

   if (!response.ok || !data.success) {
    throw new Error(data.message || "Gagal menolak pembayaran");
   }

   setStatus({
    type: "success",
    message: "Pembayaran ditolak. Peserta telah dinotifikasi.",
   });
   fetchPending();
  } catch (error: any) {
   setStatus({
    type: "error",
    message: error.message || "Terjadi kesalahan saat menolak pembayaran.",
   });
  } finally {
   setIsLoading(false);
  }
 };

 const handleValidate = async (
  e: React.FormEvent,
  isResend = false,
  targetOrderId?: string,
 ) => {
  if (e) e.preventDefault();
  const idToValidate = targetOrderId || orderId;
  if (!idToValidate) return;

  setIsLoading(true);
  setIsResending(isResend);
  setStatus({type: "idle", message: ""});

  try {
   const response = await fetch("/api/validate-payment", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({orderId: idToValidate, isResend}),
   });

   const data = await response.json();

   if (!response.ok || !data.success) {
    throw new Error(data.message || "Gagal memvalidasi pembayaran");
   }

   setStatus({
    type: "success",
    message:
     data.message ||
     "Pembayaran berhasil divalidasi! E-Ticket sedang dikirim via WhatsApp.",
   });
   if (!targetOrderId) setOrderId("");

   // Refresh pending list if a payment was validated
   if (!isResend) fetchPending();
  } catch (error: any) {
   setStatus({
    type: "error",
    message: error.message || "Terjadi kesalahan saat memvalidasi pembayaran.",
   });
  } finally {
   setIsLoading(false);
  }
 };

 if (isAuthChecking) {
  return (
   <div className="fixed inset-0 bg-gray-900 flex items-center justify-center text-white">
    Memuat sistem keamanan...
   </div>
  );
 }

 if (!isAuthenticated) {
  return (
   <div className="fixed inset-0 bg-gray-900 flex items-center justify-center px-4">
    <div className="max-w-md w-full bg-gray-800 p-8 rounded-xl shadow-lg border border-gray-700">
     <div className="text-center mb-8">
      <h2 className="text-2xl font-bold text-white">Akses Terkunci 🔒</h2>
      <p className="text-gray-400 text-sm mt-2">
       Masukkan PIN Panitia untuk mengakses Dashboard Validasi.
      </p>
     </div>
     <form onSubmit={handleLogin} className="space-y-6">
      <div>
       <input
        type="password"
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={6}
        value={inputPin}
        onChange={(e) => setInputPin(e.target.value.replace(/[^0-9]/g, ""))}
        placeholder="• • • • • •"
        className="block w-full text-center text-3xl tracking-widest px-4 py-3 border border-gray-600 rounded-lg bg-gray-700 text-white placeholder-gray-500 focus:ring-blue-500 focus:border-blue-500 focus:outline-none"
        autoFocus
       />
       {pinError && (
        <p className="text-red-400 text-sm text-center mt-2">
         PIN salah. Silakan coba lagi.
        </p>
       )}
      </div>
      <button
       type="submit"
       disabled={inputPin.length < 4}
       className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed">
       Buka Akses
      </button>
     </form>
    </div>
   </div>
  );
 }

 return (
  <div className="min-h-screen bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
   <div className="max-w-4xl mx-auto">
    <div className="flex justify-between items-center mb-8">
     <h2 className="text-3xl font-extrabold text-white">
      Dashboard Validasi Pembayaran
     </h2>
     <button
      onClick={handleLogout}
      className="px-4 py-2 bg-red-900/50 text-red-400 font-medium rounded-lg hover:bg-red-900 text-sm border border-red-800">
      Tutup Akses (Logout)
     </button>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
     {/* BAGIAN KIRI: DAFTAR ANTREAN */}
     <div className="bg-gray-800 py-6 px-4 shadow rounded-lg border border-gray-700 flex flex-col">
      <h3 className="text-lg font-bold text-white mb-4 flex items-center justify-between">
       Antrean Validasi
       <button
        onClick={fetchPending}
        className="text-sm font-normal text-blue-400 hover:underline">
        Refresh
       </button>
      </h3>

      {loadingPending ? (
       <div className="text-center text-gray-500 py-8 animate-pulse">
        Memuat antrean...
       </div>
      ) : pendingList.length === 0 ? (
       <div className="text-center text-gray-500 py-8 bg-gray-900/50 rounded-lg border border-dashed border-gray-700">
        Tidak ada pembayaran yang menunggu validasi.
       </div>
      ) : (
       <div className="flex-1 overflow-y-auto pr-2 space-y-4 max-h-[500px]">
        {pendingList.map((item, idx) => {
         const isDitolak = item.statusTagihan?.toLowerCase() === "ditolak";
         const isRevisi = item.statusTagihan?.toLowerCase() === "revisi bukti";

         let borderColor = "border-gray-700";
         let bgColor = "bg-gray-900/50";
         if (isDitolak) {
          borderColor = "border-red-800";
          bgColor = "bg-red-900/20";
         } else if (isRevisi) {
          borderColor = "border-orange-800";
          bgColor = "bg-orange-900/20";
         }

         return (
          <div key={idx} className={`border ${borderColor} ${bgColor} rounded-lg p-4 hover:shadow-md transition-shadow`}>
           <div className="flex justify-between items-start mb-2">
            <div>
             <div className="flex items-center gap-2">
              <h4 className="font-bold text-white">{item.koordinator}</h4>
              {isDitolak && (
               <span className="bg-red-900/50 text-red-400 text-[10px] font-bold px-2 py-0.5 rounded uppercase border border-red-800">
                Ditolak
               </span>
              )}
              {isRevisi && (
               <span className="bg-orange-900/50 text-orange-400 text-[10px] font-bold px-2 py-0.5 rounded uppercase border border-orange-800">
                Pengajuan Ulang
               </span>
              )}
             </div>
             <p className="text-xs text-gray-500 font-mono">{item.orderId}</p>
            </div>
            <span className="bg-blue-900/50 text-blue-400 text-xs font-bold px-2 py-1 rounded border border-blue-800">
             {item.jumlahPeserta} Peserta
            </span>
           </div>
           <p className="text-sm text-gray-400 mb-3">
            Total:{" "}
            <strong className="text-white">Rp {Number(item.total).toLocaleString("id-ID")}</strong>
           </p>

           <div className="flex flex-col gap-2">
            <a
             href={item.buktiUrl}
             target="_blank"
             rel="noreferrer"
             className="text-center w-full bg-gray-700 text-gray-300 hover:bg-gray-600 py-2 rounded-md text-sm font-medium transition-colors">
             Lihat Bukti Transfer
            </a>
            <div className="flex gap-2">
             <button
              onClick={(e) => handleValidate(e, false, item.orderId)}
              disabled={isLoading}
              className="text-center flex-1 bg-blue-600 text-white hover:bg-blue-700 py-2 rounded-md text-sm font-medium transition-colors disabled:opacity-50">
              Validasi
             </button>
             <button
              onClick={(e) => handleReject(e, item.orderId)}
              disabled={isLoading}
              className="text-center flex-1 bg-red-900/50 text-red-400 hover:bg-red-900 py-2 rounded-md text-sm font-medium transition-colors disabled:opacity-50 border border-red-800">
              Tolak Bukti
             </button>
            </div>
           </div>
          </div>
         );
        })}
       </div>
      )}
     </div>

     {/* BAGIAN KANAN: MANUAL INPUT */}
     <div className="bg-gray-800 py-6 px-4 shadow rounded-lg border border-gray-700 h-fit">
      <h3 className="text-lg font-bold text-white mb-4">
       Validasi Manual (Bypass)
      </h3>
      <p className="text-sm text-gray-400 mb-6">
       Gunakan form ini jika peserta tidak mengunggah bukti tapi sudah transfer,
       atau untuk mengirim ulang E-Ticket.
      </p>

      <form className="space-y-6" onSubmit={(e) => handleValidate(e, false)}>
       <div>
        <label htmlFor="orderId" className="block text-sm font-medium text-gray-300">
         Order ID / ID Peserta
        </label>
        <div className="mt-1">
         <input
          id="orderId"
          type="text"
          required
          value={orderId}
          onChange={(e) => setOrderId(e.target.value)}
          placeholder="Contoh: ORD-12345"
          className="appearance-none block w-full px-3 py-2 border border-gray-600 rounded-md shadow-sm bg-gray-700 text-white placeholder-gray-500 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
         />
        </div>
       </div>

       <div className="flex flex-col gap-3">
        <button
         type="submit"
         disabled={isLoading || !orderId}
         className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none disabled:bg-blue-900 disabled:text-blue-500 disabled:cursor-not-allowed transition-colors">
         {isLoading && !isResending && orderId ? "Memproses..." : "Setujui Pembayaran & Kirim Tiket"}
        </button>

        <button
         type="button"
         onClick={(e) => handleValidate(e, true)}
         disabled={isLoading || !orderId}
         className="w-full flex justify-center py-2 px-4 border border-blue-700 rounded-md shadow-sm text-sm font-medium text-blue-400 bg-transparent hover:bg-blue-900/30 focus:outline-none disabled:border-gray-700 disabled:text-gray-600 disabled:cursor-not-allowed transition-colors">
         {isLoading && isResending && orderId ? "Meresend..." : "Kirim Ulang E-Ticket"}
        </button>
       </div>
      </form>

      {status.type !== "idle" && (
       <div className={`mt-6 p-4 rounded-md border ${status.type === "success" ? "bg-green-900/30 text-green-400 border-green-800" : "bg-red-900/30 text-red-400 border-red-800"}`}>
        <p className="text-sm font-medium">{status.message}</p>
       </div>
      )}
     </div>
    </div>
   </div>
  </div>
 );
}
