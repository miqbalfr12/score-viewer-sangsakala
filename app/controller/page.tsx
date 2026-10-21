"use client";

import {useState, useEffect} from "react";
import {useRouter} from "next/navigation";
import {io, Socket} from "socket.io-client";
import FailedQueueMonitor from "../components/FailedQueueMonitor";

export default function ControllerPage() {
 const [pin, setPin] = useState("");
 const [pinError, setPinError] = useState(false);
 const [isAuthChecking, setIsAuthChecking] = useState(true);
 const [isAuthenticated, setIsAuthenticated] = useState(false);
 const [socket, setSocket] = useState<Socket | null>(null);
 const [currentRambahan, setCurrentRambahan] = useState("Memuat...");
 const [isConnected, setIsConnected] = useState(false);
 const [panitiaNama, setPanitiaNama] = useState("Komandan");
 const [tanding, setTanding] = useState<"pending" | "loading" | "done">("pending");
 const [aduan, setAduan] = useState<"pending" | "loading" | "done">("pending");
 const [upp, setUpp] = useState<"pending" | "loading" | "done">("pending");
 const [sertifikat, setSertifikat] = useState<"pending" | "loading" | "done">("pending");
 const [allowRunnerManualRambahan, setAllowRunnerManualRambahan] = useState(false);
 const [notifTitle, setNotifTitle] = useState("");
 const [notifBody, setNotifBody] = useState("");
 const [eventSlug, setEventSlug] = useState("indonesia-horsebow-competition-2026");
 const [eventName, setEventName] = useState("Indonesia Horsebow Competition 2026");

 const router = useRouter();

 // Detect Event from Subdomain
 useEffect(() => {
  if (typeof window !== "undefined") {
   const host = window.location.hostname.toLowerCase();
   const envSub = (process.env.NEXT_PUBLIC_EVENT_SUBDOMAIN || "").toLowerCase();
   if (host.includes("selekcab") || host.includes("scoring-day") || envSub.includes("selekcab") || envSub.includes("scoring-day")) {
    setEventSlug("scoring-day-selekcab-garut-2026");
    setEventName("Scoring Day & SELEKCAB FESPATI Garut 2026");
   } else {
    setEventSlug("indonesia-horsebow-competition-2026");
    setEventName("Indonesia Horsebow Competition 2026");
   }
  }
 }, []);

 // Check Auth on Load
 useEffect(() => {
  const storedPin = sessionStorage.getItem("panitia_pin");
  if (storedPin) {
   fetch("/api/verify-pin", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({pin: storedPin, role: "admin"}),
   })
    .then((res) => {
     if (res.ok) {
      res.json().then((data) => {
       if (data.token) {
        sessionStorage.setItem("panitia_token", data.token);
       }
       setPanitiaNama(data.nama || "Komandan");
       setIsAuthenticated(true);
      });
     } else {
      sessionStorage.removeItem("panitia_pin");
      sessionStorage.removeItem("panitia_token");
      sessionStorage.removeItem("panitia_nama");
     }
    })
    .finally(() => setIsAuthChecking(false));
  } else {
   setIsAuthChecking(false);
  }
 }, []);

 // Handle Login via API
 const handleLogin = async (e: React.FormEvent) => {
  e.preventDefault();
  setIsAuthChecking(true);
  try {
   const res = await fetch("/api/verify-pin", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({pin, role: "admin"}),
   });

   if (res.ok) {
    const data = await res.json();
    sessionStorage.setItem("panitia_pin", pin);
    if (data.token) {
     sessionStorage.setItem("panitia_token", data.token);
    }
    sessionStorage.setItem("panitia_nama", data.nama || "Komandan");
    setPanitiaNama(data.nama || "Komandan");
    setIsAuthenticated(true);
    setPinError(false);
   } else {
    setPinError(true);
    setPin("");
   }
  } catch (err) {
   setPinError(true);
  } finally {
   setIsAuthChecking(false);
  }
 };

 useEffect(() => {
  if (!isAuthenticated) return;

  const SOCKET_URL =
   process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com";
  const currentPin = sessionStorage.getItem("panitia_pin") || "";
  const currentToken = sessionStorage.getItem("panitia_token") || "";
  const newSocket = io(SOCKET_URL, { 
    query: { event: eventSlug },
    auth: { pin: currentPin, token: currentToken }
  });

  newSocket.on("connect", () => {
   setIsConnected(true);
  });

  newSocket.on("disconnect", () => {
   setIsConnected(false);
  });

  newSocket.on("auth_error", (err: any) => {
   console.error("[Controller Socket Auth Error]:", err);
   alert(err?.message || "Akses kontrol ditolak oleh server socket!");
  });

  const parseStageState = (val: any): "pending" | "loading" | "done" => {
   if (val === "done" || val === true) return "done";
   if (val === "loading") return "loading";
   return "pending";
  };

  newSocket.on("sync_global_state", (state) => {
   if (state && state.rambahan) setCurrentRambahan(state.rambahan);
   if (state) {
    if (typeof state.tanding !== "undefined") setTanding(parseStageState(state.tanding));
    if (typeof state.aduan !== "undefined") setAduan(parseStageState(state.aduan));
    if (typeof state.upp !== "undefined") setUpp(parseStageState(state.upp));
    if (typeof state.sertifikat !== "undefined") setSertifikat(parseStageState(state.sertifikat));
    if (typeof state.allowRunnerManualRambahan !== "undefined") setAllowRunnerManualRambahan(state.allowRunnerManualRambahan);
   }
  });

  newSocket.on("global_state_changed", (state) => {
   if (state && state.rambahan) setCurrentRambahan(state.rambahan);
   if (state) {
    if (typeof state.tanding !== "undefined") setTanding(parseStageState(state.tanding));
    if (typeof state.aduan !== "undefined") setAduan(parseStageState(state.aduan));
    if (typeof state.upp !== "undefined") setUpp(parseStageState(state.upp));
    if (typeof state.sertifikat !== "undefined") setSertifikat(parseStageState(state.sertifikat));
    if (typeof state.allowRunnerManualRambahan !== "undefined") setAllowRunnerManualRambahan(state.allowRunnerManualRambahan);
   }
  });

  setSocket(newSocket);

  return () => {
   newSocket.disconnect();
  };
 }, [isAuthenticated]);

  const getPin = () => (typeof window !== "undefined" ? sessionStorage.getItem("panitia_pin") || "" : "");
  const getToken = () => (typeof window !== "undefined" ? sessionStorage.getItem("panitia_token") || localStorage.getItem("token") || "" : "");

 const handleSetRambahan = (rambahanName: string) => {
  if (!socket) return;
  socket.emit("set_global_state", { eventSlug, rambahan: rambahanName, pin: getPin(), token: getToken() });
 };

 const handleSetStageStatus = (field: "tanding" | "aduan" | "upp" | "sertifikat", value: "pending" | "loading" | "done") => {
  if (!socket) return;
  socket.emit("set_global_state", { eventSlug, [field]: value, pin: getPin(), token: getToken() });
 };

 const handleToggle = (field: "allowRunnerManualRambahan", value: boolean) => {
  if (!socket) return;
  socket.emit("set_global_state", { eventSlug, [field]: value, pin: getPin(), token: getToken() });
 };

 const handleSendNotif = () => {
  if (!socket || !notifTitle.trim()) return;
  socket.emit("send_push_notification", { title: notifTitle.trim(), body: notifBody.trim(), pin: getPin(), token: getToken() });
  setNotifTitle("");
  setNotifBody("");
  alert(`Notifikasi "${notifTitle.trim()}" berhasil dikirim ke semua peserta!`);
 };

 const handleForceLogoutAll = () => {
    if (confirm("AWAS! Anda akan me-logout SEMUA panitia (Data Entry, Absen, Runner, dll) dari perangkat mereka. Lanjutkan?")) {
      if (socket) socket.emit("force_logout_all", { pin: getPin(), token: getToken() });
      alert("Sinyal Force Logout berhasil dikirim!");
    }
  };

  const handleForceRefresh = async () => {
  try {
   const res = await fetch("/api/clear-cache", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin: sessionStorage.getItem("panitia_pin") || "" }),
   });
   if(res.ok) {
    alert("Perintah Refresh Live Score berhasil dikirim!\n\nSeluruh perangkat penonton akan otomatis me-refresh data dalam 3 detik.");
   } else {
    alert("Gagal mengirim perintah refresh ke server.");
   }
  } catch(err) {
   alert("Error: " + err);
  }
 };

 const rambahanOptions = [
  "Rambahan 1",
  "Rambahan 2",
  "Rambahan 3",
  "Rambahan 4",
  "Rambahan 5",
  "Rambahan 6",
  "Rambahan 7",
 ];

 if (isAuthChecking) {
  return (
   <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4 text-white">
    Memeriksa akses...
   </div>
  );
 }

 if (!isAuthenticated) {
  return (
   <div className="fixed inset-0 bg-gray-900 flex items-center justify-center px-4">
    <div className="max-w-md w-full bg-gray-800 p-8 rounded-xl shadow-lg text-center border border-gray-700">
     <div className="mb-6 flex justify-center">
      <div className="w-20 h-20 bg-blue-900/50 rounded-full flex items-center justify-center border-4 border-blue-600">
       <svg
        className="w-10 h-10 text-blue-400"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24">
        <path
         strokeLinecap="round"
         strokeLinejoin="round"
         strokeWidth="2"
         d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8V7a4 4 0 00-8 0v4h8z"></path>
       </svg>
      </div>
     </div>
     <h2 className="text-3xl font-bold text-white mb-2">Control Center</h2>
     <p className="text-gray-400 mb-8">
      Masukkan PIN untuk mengakses Control Center.
     </p>
     <form
      onSubmit={handleLogin}
      className="space-y-4">
      <input
       type="password"
       inputMode="numeric"
       pattern="[0-9]*"
       maxLength={6}
       value={pin}
       onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, ""))}
       className={`w-full text-center text-3xl tracking-widest px-4 py-3 border ${pinError ? "border-red-500" : "border-gray-600"} rounded-lg bg-gray-700 text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none`}
       autoFocus
      />
      {pinError && (
       <p className="text-red-400 text-sm font-medium">
        PIN salah atau akses ditolak.
       </p>
      )}
      <button
       type="submit"
       disabled={isAuthChecking || pin.length < 4}
       className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50">
       {isAuthChecking ? "Memeriksa..." : "Buka Akses"}
      </button>
     </form>
    </div>
   </div>
  );
 }

 return (
  <div className="min-h-screen bg-gray-950 text-white p-4 pb-20">
   <div className="max-w-2xl mx-auto space-y-8">
     <div className="text-center mt-8">
      <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500 mb-2">
       CONTROL CENTER
      </h1>
      <p className="text-gray-400">Atur status lapangan secara real-time</p>
      <div className="inline-block mt-3 px-3 py-1 rounded-full bg-blue-950/80 border border-blue-500/40 text-blue-300 text-xs font-semibold">
       🏆 {eventName}
      </div>
     </div>

    <div className="bg-gray-900 border border-gray-800 rounded-xl shadow-2xl relative overflow-hidden">
     <div className="absolute top-0 w-full h-1 bg-gradient-to-r from-blue-500 to-purple-500" />
     <div className="p-8 text-center space-y-4">
      <div className="flex justify-center items-center gap-2 mb-2">
       <div
        className={`w-3 h-3 rounded-full ${
         isConnected ? "bg-green-500 animate-pulse" : "bg-red-500"
        }`}
       />
       <span className="text-sm text-gray-400">
        {isConnected ? "Sistem Online & Tersinkronisasi" : "Menghubungkan..."}
       </span>
      </div>

      <h2 className="text-gray-400 text-sm font-bold tracking-widest uppercase">
       STATUS LAPANGAN SAAT INI
      </h2>
      <div className="text-5xl md:text-6xl font-black text-white py-6 bg-gray-950 rounded-xl border border-gray-800">
       {currentRambahan}
      </div>
     </div>
    </div>

     <div className="space-y-4">
      <h3 className="text-xl font-bold border-b border-gray-800 pb-2">
       Ganti Status / Rambahan
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
       {rambahanOptions.map((opt) => (
        <button
         key={opt}
         type="button"
         onClick={() => handleSetRambahan(opt)}
         className={`h-16 rounded-md text-lg font-bold transition-all border ${
          currentRambahan === opt
           ? "bg-blue-600 hover:bg-blue-700 text-white border-blue-500 shadow-[0_0_15px_rgba(37,99,235,0.5)]"
           : "bg-gray-900 border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white"
         }`}>
         {opt}
        </button>
       ))}
      </div>

      {/* Toggle Izinkan Runner Ubah Manual Rambahan */}
      <div className={`flex items-center justify-between p-4 rounded-lg border transition-all mt-4 ${allowRunnerManualRambahan ? "border-purple-500 bg-purple-950/40" : "border-gray-700 bg-gray-900"}`}>
       <div>
        <div className="font-bold text-white text-sm flex items-center gap-2">
         🏃 Izinkan Runner Ubah Rambahan Manual
         {allowRunnerManualRambahan ? (
          <span className="text-[10px] bg-purple-600 text-white px-2 py-0.5 rounded font-bold uppercase">Aktif</span>
         ) : (
          <span className="text-[10px] bg-gray-700 text-gray-400 px-2 py-0.5 rounded font-bold uppercase">Terkunci</span>
         )}
        </div>
        <div className="text-xs text-gray-400 mt-1">
         Jika aktif, tombol &quot;✏️ Ubah Manual&quot; akan muncul di HP runner lapangan. Jika dimatikan, runner hanya mengikuti rambahan dari Controller ini.
        </div>
       </div>
       <button
        onClick={() => handleToggle("allowRunnerManualRambahan", !allowRunnerManualRambahan)}
        className={`w-14 h-7 rounded-full transition-all relative shrink-0 ml-4 ${allowRunnerManualRambahan ? "bg-purple-600" : "bg-gray-700"}`}
       >
        <span className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-all ${allowRunnerManualRambahan ? "right-0.5" : "left-0.5"}`} />
       </button>
      </div>
     </div>

    {/* ── STATUS ACARA ── */}
    <div className="space-y-4 pt-8">
     <div className="border-b border-gray-800 pb-2 flex items-center justify-between">
      <h3 className="text-xl font-bold text-yellow-400">
       🏁 Status Acara (Live ke Dashboard Peserta)
      </h3>
      <span className="text-xs text-gray-400 bg-gray-900 border border-gray-700 px-2.5 py-1 rounded-full">
       4 Tahap Timeline
      </span>
     </div>
     <p className="text-xs text-gray-400">
      Pilih status untuk tahapan acara ini. Perubahan akan langsung tercermin di icon & badge timeline seluruh peserta dan website publik secara real-time.
     </p>
     {([ 
      { field: "tanding" as const, label: "🏹 Pelaksanaan / Pertandingan", desc: "Status berlangsungnya kompetisi memanah di lapangan" },
      { field: "aduan" as const, label: "⚔️ Babak Aduan Selesai", desc: "Tandai seluruh partai aduan (final/perebutan medali) telah tuntas" },
      { field: "upp" as const, label: "🏆 Pengumuman / UPP", desc: "Upacara Penerimaan Piagam & pembacaan juara" },
      { field: "sertifikat" as const, label: "📜 Sertifikat Elektronik", desc: "Ketersediaan E-Sertifikat untuk diunduh peserta" },
     ] as const).map(({ field, label, desc }) => {
      const currentVal = field === "tanding" ? tanding : field === "aduan" ? aduan : field === "upp" ? upp : sertifikat;
      return (
       <div key={field} className="p-4 rounded-xl border border-gray-800 bg-gray-900/90 space-y-3">
        <div className="flex items-center justify-between">
         <div>
          <div className="font-bold text-white text-sm flex items-center gap-2">
           {label}
           {currentVal === "done" && (
            <span className="text-[10px] bg-green-500/20 text-green-400 border border-green-500/30 px-2 py-0.5 rounded font-bold uppercase">
             ✅ Selesai
            </span>
           )}
           {currentVal === "loading" && (
            <span className="text-[10px] bg-red-500/20 text-red-400 border border-red-500/30 px-2 py-0.5 rounded font-bold uppercase animate-pulse">
             ⚡ Sedang Berlangsung
            </span>
           )}
           {currentVal === "pending" && (
            <span className="text-[10px] bg-gray-800 text-gray-400 border border-gray-700 px-2 py-0.5 rounded font-bold uppercase">
             ⏳ Menunggu
            </span>
           )}
          </div>
          <div className="text-xs text-gray-400 mt-0.5">{desc}</div>
         </div>
        </div>

        {/* 3-State Segmented Control */}
        <div className="grid grid-cols-3 gap-2 bg-gray-950 p-1.5 rounded-lg border border-gray-800">
         <button
          type="button"
          onClick={() => handleSetStageStatus(field, "pending")}
          className={`py-2 px-2 rounded text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
           currentVal === "pending"
            ? "bg-gray-800 text-white shadow border border-gray-600"
            : "text-gray-400 hover:text-gray-200 hover:bg-gray-900/60"
          }`}
         >
          <span>⏳</span>
          <span>Menunggu</span>
         </button>

         <button
          type="button"
          onClick={() => handleSetStageStatus(field, "loading")}
          className={`py-2 px-2 rounded text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
           currentVal === "loading"
            ? "bg-red-600 text-white shadow-lg shadow-red-900/50 border border-red-400 animate-pulse"
            : "text-red-400/80 hover:text-red-300 hover:bg-red-950/30"
          }`}
         >
          <span>⚡</span>
          <span>Sedang Jalan</span>
         </button>

         <button
          type="button"
          onClick={() => handleSetStageStatus(field, "done")}
          className={`py-2 px-2 rounded text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
           currentVal === "done"
            ? "bg-green-600 text-white shadow-lg shadow-green-900/50 border border-green-400"
            : "text-green-400/80 hover:text-green-300 hover:bg-green-950/30"
          }`}
         >
          <span>✅</span>
          <span>Selesai</span>
         </button>
        </div>
       </div>
      );
     })}
    </div>

    {/* ── ANTREAN DATA NYANGKUT ── */}
    <FailedQueueMonitor />

    {/* ── KIRIM NOTIFIKASI ── */}
    <div className="space-y-4 pt-8">
     <h3 className="text-xl font-bold border-b border-gray-800 pb-2 text-blue-400">
      📣 Kirim Notifikasi ke Peserta
     </h3>
     <p className="text-xs text-gray-500">Notifikasi akan muncul di browser peserta yang membuka halaman dashboard dan sudah mengizinkan notifikasi.</p>
     <div className="flex flex-wrap gap-2 mb-2">
      {["Persiapan segera dimulai!", "Upacara Penerimaan Piagam segera dimulai!", "Sertifikat sudah bisa diambil!", "Pengumuman penting dari panitia"].map((tmpl) => (
       <button key={tmpl} onClick={() => setNotifTitle(tmpl)}
        className="text-xs px-2 py-1 rounded border border-blue-700 text-blue-300 hover:bg-blue-900 transition-colors">
        {tmpl}
       </button>
      ))}
     </div>
     <input
      type="text"
      placeholder="Judul notifikasi (wajib)"
      value={notifTitle}
      onChange={(e) => setNotifTitle(e.target.value)}
      className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white text-sm placeholder-gray-500"
     />
     <input
      type="text"
      placeholder="Pesan tambahan (opsional)"
      value={notifBody}
      onChange={(e) => setNotifBody(e.target.value)}
      className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white text-sm placeholder-gray-500"
     />
     <button
      onClick={handleSendNotif}
      disabled={!notifTitle.trim() || !isConnected}
      className="w-full h-12 rounded-lg font-bold text-white bg-blue-700 hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
     >
      📣 Kirim ke Semua Dashboard Peserta
     </button>
    </div>

    <div className="space-y-4 pt-8">
     <h3 className="text-xl font-bold border-b border-gray-800 pb-2 text-red-400">
      Live Score Tools
     </h3>
     <button
      type="button"
      onClick={handleForceRefresh}
      className="w-full h-16 rounded-md text-lg font-bold transition-all border bg-red-900/50 border-red-700 text-red-200 hover:bg-red-700 hover:text-white shadow-[0_0_15px_rgba(220,38,38,0.3)] flex items-center justify-center gap-3"
     >
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
      </svg>
      Paksa Penonton Refresh Live Score
     </button>
     <p className="text-sm text-gray-500 text-center px-4">
      Gunakan tombol ini jika data skor sudah di-input tapi penonton belum melihat perubahannya. Ini akan memaksa HP/Laptop penonton untuk mengambil data terbaru.
     </p>
     <button
        type="button"
        onClick={handleForceLogoutAll}
        className="w-full h-16 mt-6 rounded-md text-lg font-bold transition-all border bg-orange-900/50 border-orange-700 text-orange-200 hover:bg-orange-700 hover:text-white shadow-[0_0_15px_rgba(234,88,12,0.3)] flex items-center justify-center gap-3"
       >
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
        </svg>
        Force Logout SEMUA Panitia (KICK)
       </button>
       <p className="text-sm text-gray-500 text-center px-4 mt-2">
        Mengeluarkan seluruh panitia dari aplikasi secara paksa. Berguna untuk menerapkan pemblokiran PIN.
       </p>
    </div>
   </div>
  </div>
 );
}
