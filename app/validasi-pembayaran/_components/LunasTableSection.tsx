"use client";

import React from "react";
import { formatKategori } from "@/lib/format";

interface LunasTableSectionProps {
  lunasList: any[];
  sortedLunasList: any[];
  loadingLunas: boolean;
  fetchData: () => void;
  expandedRows: Set<string>;
  toggleRow: (id: string) => void;
  handleSendInvoice: (item: any) => void;
  isLoading: boolean;
  sendingInvoiceIds: Set<string>;
  setBuktiModal: (modal: any) => void;
  renderCategoryPills: (p: any, item: any) => React.ReactNode;
  handleFreeBypass: (item: any) => void;
  handleValidate: (e: any, isResend?: boolean, directOrderId?: string) => void;
  processingOrders: Set<string>;
  confirmReject: (e: any, orderId: string) => void;
}

export function LunasTableSection({
  lunasList,
  sortedLunasList,
  loadingLunas,
  fetchData,
  expandedRows,
  toggleRow,
  handleSendInvoice,
  isLoading,
  sendingInvoiceIds,
  setBuktiModal,
  renderCategoryPills,
  handleFreeBypass,
  handleValidate,
  processingOrders,
  confirmReject,
}: LunasTableSectionProps) {
  return (
     <div className="bg-gray-800 p-6 shadow rounded-lg border border-gray-700">
      <div className="flex justify-between items-center mb-4">
       <h3 className="text-lg font-bold text-white">
        Daftar Pembayaran Lunas{" "}
        <span className="text-sm font-normal text-gray-400 ml-1">
         ({lunasList.length} transaksi,{" "}
         {lunasList.reduce(
          (acc, curr) => acc + (curr.jumlahSlotsPeserta || 0),
          0,
         )}{" "}
         peserta,{" "}
         {lunasList.reduce(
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

              <div className="mb-6 bg-green-900/30 border border-green-800/50 p-4 rounded-lg flex items-center justify-between">
         <span className="text-gray-300 font-medium">Total Dana Diterima:</span>
         <div className="text-right">
           <span className="text-2xl font-bold text-green-400">
            Rp {lunasList.reduce((acc, curr) => acc + Number(curr.total || 0), 0).toLocaleString("id-ID")}
           </span>
           <div className="text-xs text-green-400/70 mt-1 flex gap-2 justify-end">
             <span>Event: Rp {lunasList.reduce((acc, curr) => acc + (Number(curr.total || 0) - Number(curr.ktaBundleInfo?.fee || 0)), 0).toLocaleString("id-ID")}</span>
             <span>&bull;</span>
             <span>KTA: Rp {lunasList.reduce((acc, curr) => acc + Number(curr.ktaBundleInfo?.fee || 0), 0).toLocaleString("id-ID")}</span>
           </div>
         </div>
        </div>

      {loadingLunas ? (
       <div className="text-center text-gray-500 py-8 animate-pulse">
        Memuat daftar lunas...
       </div>
      ) : lunasList.length === 0 ? (
       <div className="text-center text-gray-500 py-8 bg-gray-900/50 rounded-lg border border-dashed border-gray-700">
        Belum ada pembayaran lunas.
       </div>
      ) : (
       <div className="overflow-x-auto">
         <table className="w-full text-left border-collapse">
          <thead>
           <tr className="bg-gray-900 text-gray-400 text-sm border-b border-gray-700">
            <th className="p-3 font-medium text-center w-12">No.</th>
            <th className="p-3 font-medium">Order ID</th>
            <th className="p-3 font-medium">Koordinator</th>
            <th className="p-3 font-medium">Peserta</th>
            <th className="p-3 font-medium">Total Tagihan</th>
            <th className="p-3 font-medium text-center">Aksi</th>
           </tr>
          </thead>
          <tbody className="text-gray-300 text-sm">
           {sortedLunasList.map((item, idx) => {
            const isExpanded = expandedRows.has(item.orderId);
            return (
             <React.Fragment key={item.orderId}>
              <tr
               onClick={() => toggleRow(item.orderId)}
               className="border-b border-gray-700 hover:bg-gray-700/50 cursor-pointer transition-colors relative z-10">
               <td className="p-3 text-center font-bold text-gray-400">
                {item.noUrut ? `#${item.noUrut}` : idx + 1}
               </td>
               <td className="p-3 font-mono">{item.orderId}</td>
               <td className="p-3 font-bold text-white">
                {item.koordinator}
                {item.isFreeBypass ? (
                 <span className="ml-2 text-[10px] bg-purple-900/60 text-purple-300 font-bold px-1.5 py-0.5 rounded border border-purple-700">
                  FREE PASS
                 </span>
                ) : item.hasPartialFreePass ? (
                 <span className="ml-2 text-[10px] bg-emerald-950/60 text-emerald-300 font-bold px-1.5 py-0.5 rounded border border-emerald-700">
                  🎁 {item.freePassCount} FREE PASS
                 </span>
                ) : null}
               </td>
               <td className="p-3">{item.jumlahPeserta}</td>
               <td className="p-3">
                Rp {Number(item.total).toLocaleString("id-ID")}
               </td>
               <td className="p-3 text-center text-gray-500">
                <span
                 className={`inline-block transition-transform duration-300 ${isExpanded ? "rotate-180" : "rotate-0"}`}>
                 ▼
                </span>
               </td>
              </tr>
              <tr className="bg-gray-900/60 border-b border-gray-700">
               <td
                colSpan={6}
                className="p-0 border-0">
               <div
                className={`grid transition-all duration-300 ease-in-out ${
                 isExpanded
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0"
                }`}>
                <div className="overflow-hidden">
                 <div className="p-4 border-t border-gray-700">
                  {/* DAFTAR ATLET LUNAS */}
                  {item.pesertaList && item.pesertaList.length > 0 && (
                   <div className="mb-4 bg-gray-800 p-3 rounded-md border border-gray-700">
                    <h4 className="text-sm font-bold text-gray-300 mb-2 flex justify-between items-center">
                     <span>Daftar Atlet:</span>
                     {item.ktaBundleInfo && (
                       <span className="text-blue-400 bg-blue-500/20 px-2 py-0.5 rounded text-xs border border-blue-500/30">
                         {item.ktaBundleInfo.type} (+Rp {item.ktaBundleInfo.fee.toLocaleString("id-ID")})
                       </span>
                     )}
                    </h4>
                    <div className="overflow-x-auto">
                     <table className="w-full text-xs text-left">
                      <thead>
                       <tr className="text-gray-400 border-b border-gray-700">
                        <th className="pb-2">Nama & ID</th>
                        <th className="pb-2">Kategori</th>
                        <th className="pb-2">No. WA</th>
                        <th className="pb-2">Kontingen</th>
                        <th className="pb-2">Sekolah</th>
                       </tr>
                      </thead>
                      <tbody className="text-gray-300">
                       {item.pesertaList.map((p: any, i: number) => (
                        <tr
                         key={i}
                         className="border-b border-gray-700/50 last:border-0 hover:bg-gray-700/30 transition-colors">
                         <td className="py-2 pr-2">
                          <div className="font-bold text-white">{p.nama}</div>
                          <div className="text-gray-500">{p.id}</div>
                         </td>
                          <td className="py-2 pr-2">
                           {renderCategoryPills(p, item)}
                          </td>
                         <td className="py-2 pr-2">{p.noKontak}</td>
                         <td className="py-2 pr-2">{p.kontingen}</td>
                         <td className="py-2 pr-2">{p.sekolah}</td>
                        </tr>
                       ))}
                      </tbody>
                     </table>
                    </div>
                   </div>
                  )}

                  <div className="flex flex-col md:flex-row gap-4 justify-between items-center">
                   <div>
                    <div>
                     <span className="text-gray-400 text-xs block mb-1">
                      Bukti Transfer:
                     </span>
                     {item.buktiUrl ? (
                      <div className="flex flex-wrap gap-2">
                       {item.buktiUrl.split(",").map((urlItem: string, idx: number) => {
                        const cleanUrl = urlItem.trim();
                        if (!cleanUrl) return null;
                        const fullUrl = cleanUrl.startsWith("/") ? `https://api.sangsakala.com${cleanUrl}` : cleanUrl;
                        return (
                         <a
                          key={idx}
                          href={fullUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-400 hover:underline flex items-center gap-1 text-xs">
                          <svg
                           className="w-3.5 h-3.5"
                           fill="none"
                           stroke="currentColor"
                           viewBox="0 0 24 24">
                           <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path>
                          </svg>
                          {item.buktiUrl.split(",").length > 1 ? `Foto #${idx + 1}` : "Buka File Bukti"}
                         </a>
                        );
                       })}
                      </div>
                     ) : (
                      <span className="text-gray-500 italic">
                       Tidak ada bukti (Bypass)
                      </span>
                     )}
                    </div>
                   </div>
                    <div className="flex flex-wrap gap-2">
                     <button
                      type="button"
                      onClick={() => handleFreeBypass(item)}
                      disabled={isLoading}
                      title="Bypass Tagihan menjadi Rp 0 (Free Pass)"
                      className={`px-3 py-2 rounded-md text-xs font-bold transition-all border flex items-center justify-center gap-1 shadow-md ${
                        item.isFreeBypass
                          ? "bg-amber-900/40 text-amber-300 border-amber-600 hover:bg-amber-900/60"
                          : "bg-purple-900/40 text-purple-300 border-purple-700 hover:bg-purple-900/70"
                      }`}>
                      <span>🎁</span>
                      {item.isFreeBypass ? "Batal Free Bypass" : "Free Bypass (Rp 0)"}
                     </button>
                     <button
                      onClick={(e) => handleValidate(e, true, item.orderId)}
                      disabled={isLoading || processingOrders.has(item.orderId)}
                      className="bg-blue-600 text-white px-4 py-2 rounded-md font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 text-xs transform hover:scale-105 active:scale-95 shadow-md">
                      {processingOrders.has(item.orderId)
                       ? "Mengirim..."
                       : "Kirim Ulang E-Tiket"}
                     </button>
                     <button
                      onClick={(e) => confirmReject(e, item.orderId)}
                      disabled={isLoading}
                      className="bg-red-900/40 text-red-400 border border-red-800 px-4 py-2 rounded-md font-medium hover:bg-red-900 transition-colors disabled:opacity-50 text-xs transform hover:scale-105 active:scale-95 shadow-md">
                      Batalkan Validasi (Tolak)
                     </button>
                    </div>
                  </div>
                 </div>
                </div>
               </div>
              </td>
             </tr>
            </React.Fragment>
           );
          })}
         </tbody>
        </table>
       </div>
      )}
     </div>
  );
}