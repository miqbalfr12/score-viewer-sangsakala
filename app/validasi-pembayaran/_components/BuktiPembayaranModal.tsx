"use client";

import React from "react";
import { BuktiModalState } from "./types";

interface BuktiPembayaranModalProps {
  buktiModal: BuktiModalState;
  onClose: () => void;
  getPhotoUrl: (url: string) => string;
}

export function BuktiPembayaranModal({
  buktiModal,
  onClose,
  getPhotoUrl,
}: BuktiPembayaranModalProps) {
  if (!buktiModal.isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4">
      <div className="bg-gray-800 w-full max-w-xl rounded-2xl border border-gray-700 flex flex-col max-h-[90vh] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-gray-700 bg-gray-900/50 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-white text-base">Bukti Pembayaran</h3>
            <p className="text-xs text-gray-400 font-mono mt-0.5">
              {buktiModal.orderId} • {buktiModal.koordinator}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-gray-700 transition-colors">
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto flex-1 bg-gray-900/30">
          {buktiModal.urls ? (
            <div className="space-y-4">
              {buktiModal.urls.split(",").map((urlItem: string, idx: number) => {
                const fullUrl = getPhotoUrl(urlItem);
                if (!fullUrl) return null;
                const count = buktiModal.urls.split(",").filter((u) => u.trim()).length;
                return (
                  <div key={idx} className="space-y-2">
                    {count > 1 && (
                      <p className="text-xs text-gray-400 font-medium">Bukti Transfer #{idx + 1}</p>
                    )}
                    <div className="rounded-xl overflow-hidden border border-gray-700 bg-gray-950 flex items-center justify-center max-h-[380px]">
                      <img
                        src={fullUrl}
                        alt={`Bukti #${idx + 1}`}
                        className="max-h-[380px] w-auto object-contain"
                        onError={(e: any) => {
                          e.target.parentElement.innerHTML =
                            '<div class="p-8 text-center text-gray-500 text-sm">Gagal memuat gambar</div>';
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-end">
                      <a
                        href={fullUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300 hover:underline">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path>
                        </svg>
                        Buka Ukuran Asli
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-12 text-center text-gray-500 space-y-3">
              <svg className="w-14 h-14 mx-auto text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
              </svg>
              <p className="text-sm">Belum ada bukti pembayaran yang diunggah.</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-gray-700 bg-gray-800/60 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold text-gray-400 hover:text-white bg-gray-700 hover:bg-gray-600 transition-colors">
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
