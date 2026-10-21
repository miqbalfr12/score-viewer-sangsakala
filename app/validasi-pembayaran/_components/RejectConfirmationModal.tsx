"use client";

import React from "react";

interface RejectConfirmationModalProps {
  rejectTarget: string | null;
  rejectReason: string;
  setRejectReason: (val: string) => void;
  onCancel: () => void;
  onExecuteReject: () => void;
}

export function RejectConfirmationModal({
  rejectTarget,
  rejectReason,
  setRejectReason,
  onCancel,
  onExecuteReject,
}: RejectConfirmationModalProps) {
  if (!rejectTarget) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 max-w-md w-full shadow-2xl">
        <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
          <span>❌</span> Tolak Bukti Pembayaran?
        </h3>
        <p className="text-gray-400 text-sm mb-4">
          Transaksi Order ID <span className="font-mono text-white font-bold">{rejectTarget}</span> akan ditolak. Sistem akan otomatis mengirim pesan pemberitahuan ke WhatsApp peserta/koordinator agar mengunggah ulang bukti transfer yang valid.
        </p>

        <div className="mb-5">
          <label className="block text-xs font-medium text-gray-300 mb-1.5">
            Alasan Penolakan (akan dikirim via WhatsApp):
          </label>
          <textarea
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            className="w-full bg-gray-900 border border-gray-600 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-red-500 transition-colors resize-none"
            placeholder="Contoh: Bukti transfer tidak jelas / nominal transfer kurang"
          />
        </div>

        <div className="flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm font-medium transition-colors">
            Batal
          </button>
          <button
            onClick={onExecuteReject}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 shadow-lg shadow-red-900/30">
            <span>Kirim Penolakan & WA</span>
          </button>
        </div>
      </div>
    </div>
  );
}
