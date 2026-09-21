"use client";

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Printer } from "lucide-react";

export default function CertificateTab({
  card,
  participant,
}: {
  card: any;
  participant: any;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handlePrint = () => {
    window.print();
  };

  // 1. Resolve Participant Data with robust fallbacks
  const participantName =
    participant?.["Nama Atlet"] ||
    participant?.["Name"] ||
    participant?.["Nama Peserta"] ||
    participant?.name ||
    card?.name ||
    "-";

  const participantKontingen =
    participant?.["Klub"] ||
    participant?.["Kontingen"] ||
    participant?.kontingen ||
    card?.kontingen ||
    "-";

  const rawUniqueId =
    card?.uniqueId ||
    participant?.["ID Peserta"] ||
    participant?.uniqueId ||
    "000000";

  const formattedUniqueId = rawUniqueId.startsWith("P-")
    ? rawUniqueId
    : `P-${rawUniqueId}`;

  // Find matching categoryDetail from participant if available
  const catDetail = Array.isArray(participant?.categoriesDetail)
    ? participant.categoriesDetail.find(
        (cd: any) =>
          (cd.slug && card.kategoriKey && cd.slug === card.kategoriKey) ||
          (cd.name && card.kategoriNama && cd.name === card.kategoriNama)
      )
    : null;

  const catName =
    card?.kategoriNama || catDetail?.name || card?.kategoriKey || "Horsebow";

  // Use certificate number from DB (card or catDetail), fallback to structured ID
  const certNumber =
    card?.certificateNumber ||
    catDetail?.certificateNumber ||
    `000/IHC/${formattedUniqueId}/IX-2026`;

  // Use custom juara label if present, otherwise default to PESERTA
  const rawJuara = card?.juaraLabel || catDetail?.juaraLabel;
  const juaraLabel =
    rawJuara && rawJuara !== "-"
      ? rawJuara
      : `PESERTA ${catName.toUpperCase()}`;

  // RENDER PAGE 1: Sertifikat Turnamen
  const renderCertificatePage = (isPrint = false) => (
    <div
      className={`relative bg-white w-[297mm] h-[210mm] overflow-hidden ${
        isPrint ? "print-page" : "shadow-2xl mx-auto"
      }`}
      style={{
        width: "297mm",
        height: "210mm",
        boxSizing: "border-box",
      }}
    >
      {/* Background Sertifikat */}
      <img
        src="/bg-sertifikat-ihc-01.png"
        alt="Background"
        className="absolute inset-0 w-full h-full object-cover z-0"
      />

      {/* Dynamic Text Container */}
      <div className="absolute inset-0 z-10">
        {/* Heading SERTIFIKAT */}
        <div
          className="absolute text-black"
          style={{
            top: "4.4%",
            left: "7%",
            fontFamily: "'Poppins', sans-serif",
            fontWeight: 600,
            fontSize: "53.491pt",
            letterSpacing: "0.5px",
          }}
        >
          SERTIFIKAT
        </div>

        {/* Nomor Sertifikat */}
        <div
          className="absolute text-slate-800"
          style={{
            top: "15%",
            left: "7%",
            fontFamily: "'Poppins', sans-serif",
            fontWeight: 300,
            fontSize: "14.892pt",
            letterSpacing: "0.5px",
          }}
        >
          {certNumber}
        </div>

        {/* JUARA X KATEGORI */}
        <div
          className="absolute text-black"
          style={{
            top: "26%",
            left: "7%",
            fontFamily: "'Poppins', sans-serif",
            fontWeight: 400,
            fontStyle: "italic",
            fontSize: "43.715pt",
            letterSpacing: "2px",
            lineHeight: 1.1,
            maxWidth: "86%",
          }}
        >
          {juaraLabel}
        </div>

        {/* "Dengan bangga dianugerahkan kepada:" */}
        <div
          className="absolute text-slate-800"
          style={{
            top: "35%",
            left: "7%",
            fontFamily: "'Poppins', sans-serif",
            fontWeight: 300,
            fontStyle: "italic",
            fontSize: "11pt",
          }}
        >
          Dengan bangga dianugerahkan kepada:
        </div>

        {/* Nama Peserta — Ernie / Caveat */}
        <div
          className="absolute text-black"
          style={{
            top: "41%",
            left: "7%",
            fontFamily: "'Adobe Handwriting Ernie', 'Caveat', cursive",
            fontWeight: 400,
            fontSize: "34pt",
            borderBottom: "1.5px solid #555",
            paddingBottom: "4px",
            maxWidth: "86%",
          }}
        >
          {participantName}
        </div>

        {/* INDONESIA HORSEBOW COMPETITION 2026 */}
        <div
          className="absolute text-black"
          style={{
            top: "54%",
            left: "7%",
            fontFamily: "'Poppins', sans-serif",
            fontWeight: 700,
            fontSize: "11pt",
            letterSpacing: "0.5px",
          }}
        >
          INDONESIA HORSEBOW COMPETITION 2026
        </div>

        {/* Sub-text: tempat & tanggal */}
        <div
          className="absolute text-slate-800"
          style={{
            top: "59%",
            left: "7%",
            fontFamily: "'Poppins', sans-serif",
            fontWeight: 300,
            fontStyle: "italic",
            fontSize: "9.5pt",
            lineHeight: 1.6,
          }}
        >
          yang diselenggarakan pada tanggal 19 September 2026
          <br />
          di Stadion Sepakbola Jayaraga, Kabupaten Garut
        </div>

        {/* Tanggal */}
        <div
          className="absolute text-black"
          style={{
            top: "68%",
            left: "7%",
            fontFamily: "'Poppins', sans-serif",
            fontWeight: 600,
            fontSize: "10.5pt",
          }}
        >
          19 September 2026
        </div>

        {/* Tanda Tangan - Ketua Pelaksana */}
        <div
          className="absolute text-black"
          style={{
            top: "82%",
            left: "7%",
            fontFamily: "'Poppins', sans-serif",
            fontSize: "9pt",
            lineHeight: 1.4,
          }}
        >
          <div style={{ fontWeight: 700 }}>LIA NURLAELA</div>
          <div style={{ fontWeight: 400, fontSize: "8pt" }}>
            KETUA PELAKSANA
          </div>
        </div>

        {/* Tanda Tangan - Ketua Pengcab */}
        <div
          className="absolute text-black"
          style={{
            top: "82%",
            left: "27%",
            fontFamily: "'Poppins', sans-serif",
            fontSize: "9pt",
            lineHeight: 1.4,
          }}
        >
          <div style={{ fontWeight: 700 }}>ALIF FIRMANSYAH</div>
          <div style={{ fontWeight: 400, fontSize: "8pt" }}>
            KETUA PENGCAB FESPATI GARUT
          </div>
        </div>

        {/* Footer */}
        <div
          className="absolute text-slate-800"
          style={{
            top: "90%",
            left: "7%",
            fontFamily: "'Poppins', sans-serif",
            fontWeight: 300,
            fontStyle: "italic",
            fontSize: "8pt",
          }}
        >
          Sertifikat ini diberikan sebagai pengakuan atas keunggulan dalam
          prestasi.
        </div>
      </div>
    </div>
  );

  // RENDER PAGE 2: Riwayat Skor Peserta (Fit 1 Halaman A4 Landscape dengan Margin Resmi)
  const renderScoreHistoryPage = (isPrint = false) => (
    <div
      className={`relative bg-white w-[297mm] h-[210mm] max-h-[210mm] overflow-hidden ${
        isPrint ? "print-page" : "shadow-2xl mx-auto mt-8"
      } p-[14mm] flex flex-col justify-between`}
      style={{
        width: "297mm",
        height: "210mm",
        maxHeight: "210mm",
        boxSizing: "border-box",
        fontFamily: "'Poppins', sans-serif",
      }}
    >
      {/* Header Halaman 2 */}
      <div className="border-b-2 border-red-700 pb-2 mb-3 flex items-end justify-between">
        <div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight uppercase">
            RIWAYAT SKOR PESERTA
          </h1>
          <h2 className="text-sm font-bold text-slate-800 uppercase mt-0.5">
            {participantName}{" "}
            {participantKontingen !== "-" && (
              <span className="text-slate-500 font-semibold">
                • {participantKontingen}
              </span>
            )}
          </h2>
          <h3 className="text-xs font-bold text-red-700 uppercase">
            Kategori: {catName}
          </h3>
        </div>
        <div className="text-right text-[10px] text-slate-700 font-bold">
          <div className="text-slate-900 font-extrabold">
            INDONESIA HORSEBOW COMPETITION 2026
          </div>
          <div className="font-mono text-slate-500 text-[9px] mt-0.5">
            No: {certNumber}
          </div>
        </div>
      </div>

      {/* Konten 2 Kolom Skor */}
      <div className="grid grid-cols-2 gap-5 flex-1 overflow-hidden">
        {/* Kolom Kiri: Kualifikasi & Eliminasi */}
        <div className="flex flex-col gap-3 overflow-hidden">
          {/* Detail Kualifikasi */}
          {card.kualifikasi?.rambahanData &&
            card.kualifikasi.rambahanData.length > 0 && (
              <div className="border border-slate-300 rounded-lg overflow-hidden bg-white shadow-xs">
                <div className="bg-slate-900 text-white text-xs font-black px-3 py-1.5 flex justify-between items-center">
                  <span>DETAIL KUALIFIKASI</span>
                  <span className="text-amber-400 font-bold">
                    Total: {card.kualifikasi.totalSkor || "0"}
                  </span>
                </div>
                <table className="w-full text-[11px] border-collapse">
                  <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                    <tr>
                      <th className="p-1 border-r border-slate-300 w-12 text-center">
                        Ramb.
                      </th>
                      <th
                        className="p-1 border-r border-slate-300 text-center"
                        colSpan={
                          card.kualifikasi.rambahanData[0]?.arrows?.length || 6
                        }
                      >
                        Panah
                      </th>
                      <th className="p-1 w-14 text-center bg-slate-200 text-slate-900">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {card.kualifikasi.rambahanData.map(
                      (r: any, idx: number) => (
                        <tr
                          key={idx}
                          className="border-b border-slate-200 last:border-0"
                        >
                          <td className="p-1 text-center font-bold text-slate-700 border-r border-slate-200 bg-slate-50">
                            {r.nomor || idx + 1}
                          </td>
                          {r.arrows?.map((a: string, i: number) => (
                            <td
                              key={i}
                              className="p-1 text-center font-black text-slate-950 border-r border-slate-200 last:border-r-0"
                            >
                              {a || "-"}
                            </td>
                          ))}
                          <td className="p-1 text-center font-black text-slate-950 bg-slate-100">
                            {r.totalRambahan || "0"}
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            )}

          {/* Detail Eliminasi */}
          {card.eliminasi?.rambahanData &&
            card.eliminasi.rambahanData.length > 0 && (
              <div className="border border-slate-300 rounded-lg overflow-hidden bg-white shadow-xs">
                <div className="bg-slate-900 text-white text-xs font-black px-3 py-1.5 flex justify-between items-center">
                  <span>DETAIL ELIMINASI</span>
                  <span className="text-amber-400 font-bold">
                    Total: {card.eliminasi.totalSkor || "0"}
                  </span>
                </div>
                <table className="w-full text-[11px] border-collapse">
                  <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                    <tr>
                      <th className="p-1 border-r border-slate-300 w-12 text-center">
                        Ramb.
                      </th>
                      <th
                        className="p-1 border-r border-slate-300 text-center"
                        colSpan={
                          card.eliminasi.rambahanData[0]?.arrows?.length || 6
                        }
                      >
                        Panah
                      </th>
                      <th className="p-1 w-14 text-center bg-slate-200 text-slate-900">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {card.eliminasi.rambahanData.map((r: any, idx: number) => (
                      <tr
                        key={idx}
                        className="border-b border-slate-200 last:border-0"
                      >
                        <td className="p-1 text-center font-bold text-slate-700 border-r border-slate-200 bg-slate-50">
                          {r.nomor || idx + 1}
                        </td>
                        {r.arrows?.map((a: string, i: number) => (
                          <td
                            key={i}
                            className="p-1 text-center font-black text-slate-950 border-r border-slate-200 last:border-r-0"
                          >
                            {a || "-"}
                          </td>
                        ))}
                        <td className="p-1 text-center font-black text-slate-950 bg-slate-100">
                          {r.totalRambahan || "0"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </div>

        {/* Kolom Kanan: Aduan Tabel Kompak (Tanpa Scrollbar, Fokus Skor Atlet) */}
        <div className="flex flex-col gap-2 overflow-hidden">
          {card.aduanMatches && card.aduanMatches.length > 0 ? (
            <div className="border border-red-300 rounded-lg overflow-hidden bg-white shadow-xs">
              <div className="bg-red-800 text-white text-xs font-black px-3 py-1.5 flex justify-between items-center">
                <span>DETAIL PERJALANAN ADUAN (1v1)</span>
                <span className="text-[10px] text-red-200 font-bold">
                  {card.aduanMatches.length} Pertandingan
                </span>
              </div>
              <table className="w-full text-[10.5px] border-collapse">
                <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300 text-center">
                  <tr>
                    <th className="p-1 border-r border-slate-300 text-left pl-2 w-28">
                      Babak & Lawan
                    </th>
                    <th className="p-1 border-r border-slate-300 w-8">
                      Rmb.
                    </th>
                    <th className="p-1 border-r border-slate-300 text-center">
                      Panah Saya
                    </th>
                    <th className="p-1 border-r border-slate-300 w-10">
                      Skor
                    </th>
                    <th className="p-1 border-r border-slate-300 w-14 bg-slate-200 text-slate-900">
                      Total
                    </th>
                    <th className="p-1 w-14">
                      Hasil
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {card.aduanMatches.map((m: any, mIdx: number) => {
                    const rambahanList =
                      m.me?.rambahanData && m.me.rambahanData.length > 0
                        ? m.me.rambahanData
                        : [
                            {
                              nomor: 1,
                              arrows: [],
                              totalRambahan: m.me?.totalScore || "0",
                            },
                          ];
                    const rowCount = rambahanList.length;
                    const isWin = m.status === "WIN";
                    const isLose = m.status === "LOSE";

                    return rambahanList.map((r: any, rIdx: number) => {
                      const isFirst = rIdx === 0;
                      return (
                        <tr
                          key={`${mIdx}-${rIdx}`}
                          className={`border-b border-slate-200 ${
                            isFirst && mIdx > 0 ? "border-t-2 border-slate-300" : ""
                          }`}
                        >
                          {isFirst && (
                            <td
                              rowSpan={rowCount}
                              className="p-1 pl-2 text-left border-r border-slate-200 bg-slate-50/80 align-middle"
                            >
                              <div className="font-black text-[11px] text-slate-900 uppercase leading-tight">
                                {m.round}
                              </div>
                              <div className="text-[10px] font-bold text-slate-700 mt-0.5 truncate max-w-[110px]">
                                vs {m.opponent?.name || "Lawan"}
                              </div>
                              {m.opponent?.kontingen && (
                                <div className="text-[9px] text-slate-500 truncate max-w-[110px]">
                                  {m.opponent.kontingen}
                                </div>
                              )}
                            </td>
                          )}
                          <td className="p-1 text-center font-bold text-slate-700 border-r border-slate-200 bg-slate-50/40">
                            {r.nomor || rIdx + 1}
                          </td>
                          <td className="p-1 text-center border-r border-slate-200">
                            <div className="flex items-center justify-center gap-1">
                              {r.arrows && r.arrows.length > 0 ? (
                                r.arrows.map((a: string, i: number) => (
                                  <span
                                    key={i}
                                    className="px-1 py-0.5 bg-slate-100 rounded text-[9.5px] font-black text-slate-950"
                                  >
                                    {a || "-"}
                                  </span>
                                ))
                              ) : (
                                <span className="text-slate-400 text-[10px]">
                                  -
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-1 text-center font-black text-slate-950 border-r border-slate-200 bg-slate-50">
                            {r.totalRambahan || "0"}
                          </td>
                          {isFirst && (
                            <td
                              rowSpan={rowCount}
                              className="p-1 text-center font-black text-slate-950 border-r border-slate-200 bg-slate-100 align-middle"
                            >
                              <div className="text-xs font-black">
                                <span className="text-blue-700">
                                  {m.me?.totalScore || 0}
                                </span>
                                <span className="text-slate-400 mx-0.5">-</span>
                                <span className="text-rose-700">
                                  {m.opponent?.totalScore || 0}
                                </span>
                              </div>
                            </td>
                          )}
                          {isFirst && (
                            <td
                              rowSpan={rowCount}
                              className="p-1 text-center align-middle"
                            >
                              <span
                                className={`inline-block text-[8.5px] font-black px-1.5 py-0.5 rounded ${
                                  isWin
                                    ? "bg-emerald-700 text-white"
                                    : isLose
                                    ? "bg-rose-700 text-white"
                                    : "bg-slate-700 text-white"
                                }`}
                              >
                                {isWin
                                  ? "MENANG"
                                  : isLose
                                  ? "KALAH"
                                  : m.status}
                              </span>
                            </td>
                          )}
                        </tr>
                      );
                    });
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="border border-slate-200 rounded-lg p-6 text-center text-slate-500 font-medium text-xs bg-slate-50">
              Tidak ada riwayat aduan untuk kategori ini.
            </div>
          )}
        </div>
      </div>

      {/* Footer Halaman 2 */}
      <div className="border-t border-slate-300 pt-2 mt-2 flex justify-between items-center text-[9px] text-slate-600 font-semibold">
        <div>
          Dokumen ini dicetak otomatis dari Sistem Resmi Sangsakala Live Score.
        </div>
        <div>Dicetak pada: 19 September 2026</div>
      </div>
    </div>
  );

  return (
    <div className="w-full relative overflow-x-auto">
      {/* Global CSS untuk Screen Preview & Print Portal */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @import url('https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,300;0,400;0,600;0,700;1,300;1,400&display=swap');
            @font-face {
              font-family: 'Adobe Handwriting Ernie';
              src: url('/fonts/AdobeHandwriting-Ernie.woff2') format('woff2'),
                   url('/fonts/AdobeHandwriting-Ernie.ttf') format('truetype');
              font-weight: normal;
              font-style: normal;
              font-display: swap;
            }

            /* ATURAN CETAK UTAMA (PRINT PORTAL) */
            @media print {
              @page {
                size: A4 landscape;
                margin: 0;
              }
              html, body {
                margin: 0 !important;
                padding: 0 !important;
                width: 297mm !important;
                background: #ffffff !important;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              /* Sembunyikan SEMUA elemen di body KECUALI print portal */
              body > *:not(#print-portal-root) {
                display: none !important;
              }
              #print-portal-root {
                display: block !important;
                width: 297mm !important;
                margin: 0 !important;
                padding: 0 !important;
                background: #ffffff !important;
              }
              .print-page {
                width: 297mm !important;
                height: 210mm !important;
                max-height: 210mm !important;
                page-break-after: always !important;
                break-after: page !important;
                overflow: hidden !important;
                position: relative !important;
                box-sizing: border-box !important;
                background: #ffffff !important;
                margin: 0 !important;
                padding: 0 !important;
              }
            }

            /* ATURAN TAMPILAN SCREEN (PREVIEW) */
            @media screen {
              #print-portal-root {
                display: none !important;
              }
              .cert-screen-scale {
                transform: scale(0.35);
                transform-origin: top center;
                margin-bottom: -130mm;
              }
              @media (min-width: 640px) {
                .cert-screen-scale {
                  transform: scale(0.52);
                  margin-bottom: -95mm;
                }
              }
              @media (min-width: 1024px) {
                .cert-screen-scale {
                  transform: scale(0.78);
                  margin-bottom: -45mm;
                }
              }
            }
          `,
        }}
      />

      {/* Tombol Cetak / PDF */}
      <div className="flex justify-end mb-4 print:hidden">
        <button
          onClick={handlePrint}
          className="flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-lg shadow-red-600/30 transition-all active:scale-95 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Cetak / Simpan PDF (Ctrl + P)</span>
        </button>
      </div>

      {/* SCREEN PREVIEW CONTAINER */}
      <div className="w-full flex flex-col items-center">
        <div className="cert-screen-scale">
          {renderCertificatePage(false)}
        </div>
        <div className="cert-screen-scale">
          {renderScoreHistoryPage(false)}
        </div>
      </div>

      {/* PORTAL KE ROOT BODY UNTUK PRINTING BEBAS KOSONG / PUTIH */}
      {mounted &&
        createPortal(
          <div id="print-portal-root">
            {renderCertificatePage(true)}
            {renderScoreHistoryPage(true)}
          </div>,
          document.body
        )}
    </div>
  );
}
