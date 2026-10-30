"use client";

import React from "react";

interface PaymentCardProps {
  isLunas: boolean;
  isDitolak: boolean;
  isMenungguValidasi: boolean;
  isPaymentGateway: boolean;
  data: any;
  p: any;
  id: string;
  isNested?: boolean;
  bankName: string;
  bankRekening: string;
  bankAtasNama: string;
  uploading: boolean;
  checkingDoku: boolean;
  openingCheckout: boolean;
  onOpenDokuPopup: () => void;
  onCheckDokuStatus: (silent?: boolean) => void;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  showModal: (msg: string) => void;
}

export function PaymentCard({
  isLunas,
  isDitolak,
  isMenungguValidasi,
  isPaymentGateway,
  data,
  p,
  id,
  isNested,
  bankName,
  bankRekening,
  bankAtasNama,
  uploading,
  checkingDoku,
  openingCheckout,
  onOpenDokuPopup,
  onCheckDokuStatus,
  onUpload,
  showModal,
}: PaymentCardProps) {
  if (isLunas) return null;

  return (
    <div
      className={`clip-chamfer p-6 sm:p-8 border relative overflow-hidden bg-white dark:bg-[#121820] shadow-xl dark:shadow-[0_0_20px_rgba(0,0,0,0.5)] mb-8 transition-colors ${
        isDitolak
          ? "border-[#FF4655]"
          : isMenungguValidasi
            ? "border-amber-500"
            : "border-slate-200 dark:border-white/10"
      }`}>
      <div className="relative z-10 space-y-6">
        {/* Header Card: Status & Total */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/10">
          <div>
            <h3
              className={`font-display text-lg sm:text-xl font-bold uppercase tracking-widest flex items-center gap-2 ${
                isDitolak
                  ? "text-[#FF4655]"
                  : isMenungguValidasi
                    ? "text-amber-500"
                    : "text-slate-900 dark:text-white"
              }`}>
              {isDitolak
                ? "❌ Bukti Pembayaran Ditolak"
                : isMenungguValidasi
                  ? "⟳ Sedang Diverifikasi Panitia..."
                  : "⏳ Menunggu Pembayaran"}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium mt-1">
              {isMenungguValidasi && !isDitolak
                ? "Panitia sedang mengecek mutasi transfer. Halaman akan update otomatis."
                : "Silakan selesaikan pembayaran untuk mendapatkan E-Ticket & QR Code Registrasi."}
            </p>
          </div>

          <div className="sm:text-right bg-slate-50 dark:bg-[#0f141f] p-4 clip-chamfer border border-slate-200 dark:border-white/5 shadow-inner">
            <span className="font-display text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest block mb-1">
              {Number(p["Total Belum Bayar"] ?? data?.totalBelumBayar ?? 0) > 0 &&
              Number(p["Total Lunas"] ?? data?.totalLunas ?? 0) > 0
                ? "Sisa Tagihan Belum Bayar:"
                : "Total Tagihan:"}
            </span>
            <span className="font-display text-2xl font-black text-[#FF4655] tracking-widest">
              Rp{" "}
              {(() => {
                const ktaFee = !isLunas && p.bundleKta ? Number(p.ktaFee || (p.bundleType === "RENEWAL" ? 80000 : 125000)) : 0;
                const rawDataUnpaid = data?.totalBelumBayar !== undefined && Number(data.totalBelumBayar) > 0 ? Number(data.totalBelumBayar) : null;
                const rawDataTotal = (data?.totalPrice !== undefined && Number(data.totalPrice) > 0 ? Number(data.totalPrice) : null) ?? (data?.total !== undefined && Number(data.total) > 0 ? Number(data.total) : null);
                const rawPartUnpaid = p["Total Belum Bayar"] !== undefined && Number(p["Total Belum Bayar"]) > 0 ? Number(p["Total Belum Bayar"]) : null;
                const rawPartTotal = p["Total Tagihan"] !== undefined && Number(p["Total Tagihan"]) > 0 ? Number(p["Total Tagihan"]) : null;

                if (!isNested) {
                  const val = rawDataUnpaid ?? rawDataTotal ?? (rawPartUnpaid ? rawPartUnpaid + ktaFee : rawPartTotal ? rawPartTotal + ktaFee : 0);
                  return (val || 0).toLocaleString("id-ID");
                }

                if (rawPartUnpaid !== null) {
                  return (rawPartUnpaid >= (rawPartTotal || 0) && rawPartUnpaid > 50000 ? rawPartUnpaid : rawPartUnpaid + ktaFee).toLocaleString("id-ID");
                }
                if (rawPartTotal !== null) {
                  return (rawPartTotal + ktaFee).toLocaleString("id-ID");
                }
                return (rawDataUnpaid ?? rawDataTotal ?? 0).toLocaleString("id-ID");
              })()}
            </span>
          </div>
        </div>

        {isPaymentGateway ? (
          <div className="p-5 sm:p-6 bg-blue-50/60 dark:bg-[#0f141f] border border-blue-200 dark:border-blue-500/30 clip-chamfer flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-md dark:shadow-[0_0_25px_rgba(59,130,246,0.1)] relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 via-transparent to-red-600/5 dark:from-blue-600/10 dark:to-red-600/10 pointer-events-none" />
            <div className="space-y-2 relative z-10">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-display font-bold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">
                <span>⚡</span> PEMBAYARAN ONLINE (DOKU)
              </span>
              <div className="text-lg font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                QRIS & VIRTUAL ACCOUNT OTOMATIS
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-lg">
                Pembayaran diverifikasi secara otomatis oleh sistem. Klik tombol di bawah untuk membuka popup pembayaran atau mengecek status terkini.
              </p>
              {(data?.dokuInvoiceNumber || p?.dokuInvoiceNumber) && (
                <div className="text-xs font-mono text-slate-700 dark:text-slate-300">
                  INVOICE: <span className="text-emerald-600 dark:text-emerald-400 font-bold">{data?.dokuInvoiceNumber || p?.dokuInvoiceNumber}</span>
                </div>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-3 relative z-10 shrink-0">
              {(data?.dokuPaymentUrl || p?.dokuPaymentUrl || data?.paymentMethod === "PAYMENT_GATEWAY") && (
                <button
                  type="button"
                  disabled={openingCheckout}
                  onClick={onOpenDokuPopup}
                  className="px-6 py-3.5 clip-chamfer-btn bg-[#FF4655] hover:bg-[#ff5866] text-white font-display text-xs font-bold uppercase tracking-widest shadow-[0_0_20px_rgba(255,70,85,0.4)] transition-all flex items-center justify-center gap-2 active:scale-95 cursor-pointer disabled:opacity-50">
                  <span>{openingCheckout ? "MEMUAT PEMBAYARAN..." : data?.isDokuExpired ? "PERBARUI & BAYAR DOKU" : "BUKA POPUP PEMBAYARAN DOKU"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onCheckDokuStatus(false)}
                disabled={checkingDoku}
                className="px-5 py-3.5 clip-chamfer-btn bg-slate-200 hover:bg-slate-300 dark:bg-[#1a2130] dark:hover:bg-white/10 border border-slate-300 dark:border-white/15 text-slate-800 dark:text-slate-200 font-display text-xs font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-2 active:scale-95 cursor-pointer disabled:opacity-50">
                <span>{checkingDoku ? "MENGECEK..." : "CEK STATUS PEMBAYARAN"}</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Nomor Rekening Panitia */}
            <div className="bg-slate-50 dark:bg-[#0f141f] p-5 clip-chamfer border border-slate-200 dark:border-white/5">
              <span className="font-display text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-[0.2em] block mb-3">
                // TRANSFER KE REKENING PANITIA
              </span>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="font-display font-bold text-slate-900 dark:text-white text-base tracking-wider">
                    {bankName} — {bankRekening}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 mt-1 font-mono">
                    a.n {bankAtasNama}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(bankRekening);
                    showModal(`Nomor rekening ${bankName} (${bankRekening}) berhasil disalin ke clipboard!`);
                  }}
                  className="relative z-10 self-start sm:self-center px-6 py-3 clip-chamfer-btn bg-blue-600 hover:bg-blue-500 text-white font-display text-xs font-bold uppercase tracking-widest transition-all flex items-center gap-2 active:scale-95 cursor-pointer">
                  <span>SALIN REKENING</span>
                </button>
              </div>
            </div>

            {/* Upload Bukti Dropzone */}
            <div>
              <span className="font-display text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-[0.2em] block mb-2">
                // UNGGAH BUKTI TRANSFER
              </span>
              <label className="relative flex flex-col items-center justify-center p-8 border-2 border-dashed border-slate-300 dark:border-white/10 hover:border-[#FF4655]/50 clip-chamfer bg-slate-50 dark:bg-[#0f141f] transition-all cursor-pointer group">
                <div className="text-3xl mb-2 text-slate-400 dark:text-slate-500 group-hover:text-[#FF4655] transition-colors">
                  📄
                </div>
                <span className="font-display text-xs font-bold text-slate-800 dark:text-white uppercase tracking-widest mb-1">
                  {uploading
                    ? "MENGOMPRES & MENGUNGGAH..."
                    : "KLIK UNTUK MEMILIH GAMBAR BUKTI"}
                </span>
                <span className="text-[10px] font-mono text-slate-500 uppercase">
                  JPG, PNG ATAU WEBP (MAKS. 5MB)
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={onUpload}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
