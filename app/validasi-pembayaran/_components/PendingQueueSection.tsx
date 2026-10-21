"use client";

import React from "react";
import { formatKategori } from "@/lib/format";

interface PendingQueueSectionProps {
  pendingList: any[];
  loadingPending: boolean;
  fetchData: () => void;
  processingOrders: Set<string>;
  renderCategoryPills: (p: any, item: any) => React.ReactNode;
  setBuktiModal: (modal: any) => void;
  handleValidate: (e: any, isResend?: boolean, directOrderId?: string) => void;
  handleFreeBypass: (item: any) => void;
  confirmReject: (e: any, orderId: string) => void;
  orderId: string;
  setOrderId: (val: string) => void;
  isLoading: boolean;
  isResending: boolean;
  status: { type: string; message: string };
}

export function PendingQueueSection({
  pendingList,
  loadingPending,
  fetchData,
  processingOrders,
  renderCategoryPills,
  setBuktiModal,
  handleValidate,
  handleFreeBypass,
  confirmReject,
  orderId,
  setOrderId,
  isLoading,
  isResending,
  status,
}: PendingQueueSectionProps) {
  return (
     <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      {/* BAGIAN KIRI: DAFTAR ANTREAN */}
      <div className="bg-gray-800 py-6 px-4 shadow rounded-lg border border-gray-700 flex flex-col">
       <h3 className="text-lg font-bold text-white mb-4 flex items-center justify-between">
        <span>
         Antrean Validasi{" "}
         <span className="text-sm font-normal text-gray-400 ml-1">
          ({pendingList.length} antrean)
         </span>
        </span>
        <button
         onClick={fetchData}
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
           <div
            key={idx}
            className={`border ${borderColor} ${bgColor} rounded-lg p-4 hover:shadow-md transition-shadow`}>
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
               {item.isFreeBypass ? (
                <span className="bg-purple-900/60 text-purple-300 text-[10px] font-bold px-2 py-0.5 rounded uppercase border border-purple-700 shadow-sm">
                 Free Bypass (Rp 0)
                </span>
               ) : item.hasPartialFreePass ? (
                <span className="bg-emerald-950/60 text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded uppercase border border-emerald-700 shadow-sm">
                 🎁 {item.freePassCount} Free Pass
                </span>
               ) : null}
              </div>
              <p className="text-xs text-gray-500 font-mono">{item.orderId}</p>
             </div>
             <span className="bg-blue-900/50 text-blue-400 text-xs font-bold px-2 py-1 rounded border border-blue-800">
              {item.jumlahPeserta} Peserta
             </span>
            </div>
            <p className="text-sm text-gray-400 mb-3">
             Total:{" "}
             <strong className="text-white">
              Rp {Number(item.total).toLocaleString("id-ID")}
             </strong>
            </p>

            {/* DAFTAR ATLET PENDING */}
            {item.pesertaList && item.pesertaList.length > 0 && (
             <div className="mb-4 bg-gray-900/50 p-2 rounded-md border border-gray-700/50">
              <ul className="grid grid-cols-1 gap-2">
               {item.pesertaList.map((p: any, i: number) => (
                <li
                 key={i}
                 className="text-[11px] flex flex-col gap-1 border-b border-gray-700/30 pb-2 last:border-0 last:pb-0">
                 <div className="flex justify-between items-start flex-wrap gap-1">
                  <span
                   className="text-white font-bold leading-tight mr-2"
                   title={p.nama}>
                   {p.nama}{" "}
                   <span className="text-gray-500 font-normal">({p.id})</span>
                  </span>
                  <div className="text-right flex-1 flex justify-end">
                   {renderCategoryPills(p, item)}
                  </div>
                 </div>
                 <div className="grid grid-cols-1 gap-0.5 text-gray-400 mt-1">
                  <span className="truncate flex items-center gap-1">
                   <span className="text-gray-500 w-16">No. WA:</span>{" "}
                   {p.noKontak}
                  </span>
                  <span className="truncate flex items-center gap-1">
                   <span className="text-gray-500 w-16">Kontingen:</span>{" "}
                   {p.kontingen}
                  </span>
                  <span className="truncate flex items-center gap-1">
                   <span className="text-gray-500 w-16">Sekolah:</span>{" "}
                   {p.sekolah}
                  </span>
                 </div>
                </li>
               ))}
              </ul>
             </div>
            )}

            <div className="flex flex-col gap-2">
             <button
              type="button"
              onClick={() => setBuktiModal({isOpen: true, orderId: item.orderId, koordinator: item.koordinator, urls: item.buktiUrl})}
              className="text-center w-full bg-gray-700 text-cyan-300 hover:bg-gray-600 py-2 rounded-md text-sm font-medium transition-colors flex items-center justify-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
              </svg>
              {item.buktiUrl.split(",").filter((u: string) => u.trim()).length > 1
               ? `Lihat ${item.buktiUrl.split(",").filter((u: string) => u.trim()).length} Bukti Transfer`
               : "Lihat Bukti Transfer"}
             </button>
              <div className="flex flex-wrap gap-2">
               <button
                onClick={(e) => handleValidate(e, false, item.orderId)}
                disabled={isLoading || processingOrders.has(item.orderId)}
                className="text-center flex-1 bg-blue-600 text-white hover:bg-blue-700 py-2 rounded-md text-sm font-medium transition-colors disabled:opacity-50">
                {processingOrders.has(item.orderId) ? "Memproses..." : "Validasi"}
               </button>
               <button
                type="button"
                onClick={() => handleFreeBypass(item)}
                disabled={isLoading}
                title="Bypass Tagihan menjadi Rp 0 (Free Pass)"
                className={`px-3 py-2 rounded-md text-xs font-bold transition-all border flex items-center justify-center gap-1 ${
                  item.isFreeBypass
                    ? "bg-amber-900/40 text-amber-300 border-amber-600 hover:bg-amber-900/60"
                    : "bg-purple-900/40 text-purple-300 border-purple-700 hover:bg-purple-900/70"
                }`}>
                <span>🎁</span>
                {item.isFreeBypass ? "Batal Free" : "Free Bypass (Rp 0)"}
               </button>
               <button
                onClick={(e) => confirmReject(e, item.orderId)}
                disabled={isLoading}
                className="text-center px-3 bg-red-900/50 text-red-400 hover:bg-red-900 py-2 rounded-md text-sm font-medium transition-colors disabled:opacity-50 border border-red-800">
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
        Gunakan form ini jika peserta tidak mengunggah bukti tapi sudah
        transfer, atau untuk mengirim ulang E-Ticket.
       </p>

       <form
        className="space-y-6"
        onSubmit={(e) => handleValidate(e, false)}>
        <div>
         <label
          htmlFor="orderId"
          className="block text-sm font-medium text-gray-300">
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
          disabled={isLoading || processingOrders.has(orderId) || !orderId}
          className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none disabled:bg-blue-900 disabled:text-blue-500 disabled:cursor-not-allowed transition-colors">
          {isLoading && !isResending
           ? "Memproses..."
           : "Setujui Pembayaran & Kirim Tiket"}
         </button>

         <button
          type="button"
          onClick={(e) => handleValidate(e, true)}
          disabled={isLoading || processingOrders.has(orderId) || !orderId}
          className="w-full flex justify-center py-2 px-4 border border-blue-700 rounded-md shadow-sm text-sm font-medium text-blue-400 bg-transparent hover:bg-blue-900/30 focus:outline-none disabled:border-gray-700 disabled:text-gray-600 disabled:cursor-not-allowed transition-colors">
          {isLoading && isResending
           ? "Meresend..."
           : "Kirim Ulang E-Ticket"}
         </button>
        </div>
       </form>

       {status.type !== "idle" && (
        <div
         className={`mt-6 p-4 rounded-md border ${status.type === "success" ? "bg-green-900/30 text-green-400 border-green-800" : "bg-red-900/30 text-red-400 border-red-800"}`}>
         <p className="text-sm font-medium">{status.message}</p>
        </div>
       )}
      </div>
     </div>
  );
}
