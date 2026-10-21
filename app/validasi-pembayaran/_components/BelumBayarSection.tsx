"use client";

import React from "react";
import { formatKategori } from "@/lib/format";
import { motion, AnimatePresence } from "framer-motion";

interface BelumBayarSectionProps {
  belumBayarList: any[];
  loadingBelumBayar: boolean;
  fetchData: () => void;
  expandedRows: Set<string>;
  toggleRow: (id: string) => void;
  handleFreeBypass: (item: any) => void;
  handleValidate: (e: any, isResend?: boolean, directOrderId?: string) => void;
  handleSendInvoice: (item: any) => void;
  isLoading: boolean;
  processingOrders: Set<string>;
  sendingInvoiceIds: Set<string>;
  renderCategoryPills: (p: any, item: any) => React.ReactNode;
}

export function BelumBayarSection({
  belumBayarList,
  loadingBelumBayar,
  fetchData,
  expandedRows,
  toggleRow,
  handleFreeBypass,
  handleValidate,
  handleSendInvoice,
  isLoading,
  processingOrders,
  sendingInvoiceIds,
  renderCategoryPills,
}: BelumBayarSectionProps) {
  return (
     <div className="bg-gray-800 p-6 shadow rounded-lg border border-gray-700">
      <div className="flex justify-between items-center mb-4">
       <h3 className="text-lg font-bold text-white flex flex-wrap items-center gap-2">
        Daftar Belum Bayar{" "}
        <span className="text-sm font-normal text-gray-400">
         ({belumBayarList.length} transaksi,{" "}
         {belumBayarList.reduce(
          (acc, curr) => acc + (curr.jumlahSlotsPeserta || 0),
          0,
         )}{" "}
         peserta,{" "}
         {belumBayarList.reduce(
          (acc, curr) => acc + (curr.jumlahSlotsOfficial || 0),
          0,
         )}{" "}
         official)
        </span>
       </h3>
       <button
        onClick={fetchData}
        className="text-sm text-blue-400 hover:underline">
        Refresh
       </button>
      </div>

      {loadingBelumBayar ? (
       <div className="text-center text-gray-500 py-12 animate-pulse">
        Memuat daftar belum bayar...
       </div>
      ) : belumBayarList.length === 0 ? (
       <div className="text-center text-gray-500 py-12 bg-gray-900/50 rounded-lg border border-dashed border-gray-700">
        Semua peserta yang terdaftar sudah mengunggah bukti atau lunas.
       </div>
      ) : (
       <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
        {belumBayarList.map((item, idx) => (
         <div
          key={idx}
          className="bg-gray-900/50 border border-gray-700 rounded-lg p-4 hover:border-gray-600 transition-colors">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-3">
           <div>
            <div className="flex items-center gap-2">
             <h4 className="font-bold text-white text-lg">
              {item.koordinator}
             </h4>
             <span className="bg-red-900/50 text-red-400 text-xs font-bold px-2 py-1 rounded border border-red-800">
              Belum Bayar
             </span>
              {item.isFreeBypass ? (
               <span className="bg-purple-900/60 text-purple-300 text-xs font-black px-2 py-1 rounded border border-purple-700 shadow-sm animate-pulse">
                Free Bypass (Rp 0)
               </span>
              ) : item.hasPartialFreePass ? (
               <span className="bg-emerald-950/60 text-emerald-300 text-xs font-bold px-2 py-1 rounded border border-emerald-700 shadow-sm">
                🎁 {item.freePassCount} Free Pass
               </span>
              ) : null}
            </div>
            <p className="text-sm text-gray-400 font-mono mt-1">
             {item.orderId}
            </p>
            <p className="text-sm text-gray-400 font-mono mt-1">{item.tipe}</p>

            <div className="flex flex-wrap items-center gap-4 mt-2">
             {item.totalLunas > 0 ? (
              <>
               <div>
                <p className="text-xs text-gray-400">Sudah Lunas</p>
                <p className="font-semibold text-sm text-emerald-400">
                 Rp {Number(item.totalLunas).toLocaleString("id-ID")}
                </p>
               </div>
               <div>
                <p className="text-xs text-amber-400 font-semibold">Sisa Tagihan</p>
                <p className="font-bold text-lg text-amber-400">
                 Rp {Number(item.total).toLocaleString("id-ID")}
                </p>
               </div>
              </>
             ) : (
              <div>
               <p className="text-sm text-gray-400">Total Tagihan</p>
               <p className="font-bold text-lg text-white">
                Rp {Number(item.total).toLocaleString("id-ID")}
               </p>
              </div>
             )}
            </div>
           </div>
          </div>

          <div className="flex flex-col md:flex-row gap-3 mt-4 pt-4 border-t border-gray-700/50">
           <button
            onClick={() => toggleRow(item.orderId)}
            className="text-sm text-blue-400 hover:text-blue-300 font-medium flex-1 text-left flex items-center gap-1">
            {expandedRows.has(item.orderId)
             ? "Sembunyikan Peserta ▲"
             : `Lihat ${item.jumlahPeserta} Peserta ▼`}
           </button>
           <div className="flex flex-wrap gap-2 flex-1 justify-end">
            <button
             type="button"
             onClick={() => handleFreeBypass(item)}
             disabled={isLoading}
             title="Bypass Tagihan menjadi Rp 0 (Free Pass)"
             className={`px-3 py-2 rounded-md text-xs font-bold transition-all border flex items-center justify-center gap-1.5 ${
               item.isFreeBypass
                 ? "bg-amber-900/40 text-amber-300 border-amber-600 hover:bg-amber-900/60"
                 : "bg-purple-900/40 text-purple-300 border-purple-700 hover:bg-purple-900/70"
             }`}>
             <span>🎁</span>
             {item.isFreeBypass ? "Batal Free" : "Free Bypass (Rp 0)"}
            </button>
            <button
             onClick={(e) => handleValidate(e, false, item.orderId)}
             disabled={isLoading || processingOrders.has(item.orderId)}
             className="text-center bg-blue-600 text-white hover:bg-blue-700 px-4 py-2 rounded-md text-sm font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
             <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24">
              <path
               strokeLinecap="round"
               strokeLinejoin="round"
               strokeWidth="2"
               d="M5 13l4 4L19 7"></path>
             </svg>
             {processingOrders.has(item.orderId) ? "Memproses..." : "Validasi Manual"}
            </button>
            <button
             onClick={() => handleSendInvoice(item)}
             disabled={isLoading || sendingInvoiceIds.has(item.orderId)}
             className="text-center bg-green-600 text-white hover:bg-green-700 px-4 py-2 rounded-md text-sm font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
             <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24">
              <path
               strokeLinecap="round"
               strokeLinejoin="round"
               strokeWidth="2"
               d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path>
             </svg>
             {sendingInvoiceIds.has(item.orderId) ? "Mengirim..." : "Kirim Notif WA"}
            </button>
           </div>
          </div>

          <AnimatePresence>
           {expandedRows.has(item.orderId) && (
            <motion.div
             initial={{height: 0, opacity: 0}}
             animate={{height: "auto", opacity: 1}}
             exit={{height: 0, opacity: 0}}
             className="overflow-hidden mt-4">
             <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
              <h5 className="text-sm font-bold text-gray-300 mb-3 border-b border-gray-700 pb-2 flex justify-between items-center">
               <span>Daftar Peserta</span>
               {item.ktaBundleInfo && (
                 <span className="text-blue-400 bg-blue-500/20 px-2 py-0.5 rounded text-xs border border-blue-500/30">
                   {item.ktaBundleInfo.type} (+Rp {item.ktaBundleInfo.fee.toLocaleString("id-ID")})
                 </span>
               )}
              </h5>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
               {item.pesertaList.map((p: any, i: number) => (
                <div
                 key={i}
                 className="bg-gray-900/50 p-3 rounded-md border border-gray-700/50">
                 <p className="font-bold text-white text-sm">
                  {p.nama}{" "}
                  <span className="text-gray-500 font-normal">({p.id})</span>
                 </p>
                  <div className="mt-1">
                   {renderCategoryPills(p, item)}
                  </div>
                 <p className="text-xs text-gray-400 mt-2 flex flex-col gap-0.5">
                  <span>Kontingen: {p.kontingen}</span>
                  <span>Sekolah: {p.sekolah}</span>
                  <span>WA: {p.noKontak}</span>
                 </p>
                </div>
               ))}
              </div>
             </div>
            </motion.div>
           )}
          </AnimatePresence>
         </div>
        ))}
       </div>
      )}
     </div>
  );
}
