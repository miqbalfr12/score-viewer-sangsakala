"use client";

import React, { useRef } from "react";
import { Printer } from "lucide-react";

export default function CertificateTab({
  card,
  participant
}: {
  card: any;
  participant: any;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    window.print();
  };

  const rawUniqueId = card.uniqueId || "000000";
  const formattedUniqueId = rawUniqueId.startsWith("P-") ? rawUniqueId : `P-${rawUniqueId}`;

  // Use actual certificate number from DB, or fallback
  const certNumber = card.certificateNumber || `000/IHC/${formattedUniqueId}/IX-2026`;

  const catName = card.kategoriNama || "Horsebow";
  const juaraLabel = card.juaraLabel || `PESERTA ${catName.toUpperCase()}`;

  return (
    <div className="w-full relative overflow-x-auto">
      {/* Global Print Stylesheet */}
      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,300;0,400;0,600;0,700;1,300;1,400&display=swap');
        @font-face {
          font-family: 'Adobe Handwriting Ernie';
          src: url('/fonts/AdobeHandwriting-Ernie.woff2') format('woff2'),
               url('/fonts/AdobeHandwriting-Ernie.ttf') format('truetype');
          font-weight: normal;
          font-style: normal;
          font-display: swap;
        }
        @media print {
          @page { size: A4 landscape; margin: 0; }
          body * { visibility: hidden; }
          #printable-certificate, #printable-certificate * { visibility: visible; }
          #printable-certificate {
            position: absolute;
            left: 0;
            top: 0;
            width: 297mm !important;
            height: 210mm !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
        @media screen {
          .cert-scale-wrapper {
            transform: scale(0.35);
            transform-origin: top center;
            margin-bottom: -130mm;
          }
          @media (min-width: 640px) {
            .cert-scale-wrapper {
              transform: scale(0.5);
              margin-bottom: -100mm;
            }
          }
          @media (min-width: 1024px) {
            .cert-scale-wrapper {
              transform: scale(0.8);
              margin-bottom: -40mm;
            }
          }
        }
      `}} />

      <div className="flex justify-end mb-4 print:hidden">
        <button
          onClick={handlePrint}
          className="flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-lg shadow-red-600/30 transition-all active:scale-95"
        >
          <Printer className="w-4 h-4" />
          <span>Cetak / Simpan PDF (Ctrl + P)</span>
        </button>
      </div>

      {/* The Printable Area */}
      <div id="printable-certificate" ref={containerRef}>

        {/* PAGE 1: Certificate — same layout as Admin print page */}
        <div className="cert-scale-wrapper relative bg-white w-[297mm] h-[210mm] overflow-hidden print:break-after-page shadow-2xl print:shadow-none mx-auto mb-8 print:m-0">

          {/* Background */}
          <img
            src="/bg-sertifikat-ihc-01.png"
            alt="Background"
            className="absolute inset-0 w-full h-full object-cover z-0"
          />

          {/* Dynamic Text Container */}
          <div className="absolute inset-0 z-10">

            {/* SERTIFIKAT heading */}
            <div
              className="absolute text-black"
              style={{
                top: "4.4%",
                left: "7%",
                fontFamily: "'Poppins', sans-serif",
                fontWeight: 600,
                fontSize: "53.491pt",
                letterSpacing: "0.5px",
              }}>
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
              }}>
              {certNumber}
            </div>

            {/* JUARA X KATEGORI — Italic */}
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
                maxWidth: "100%",
              }}>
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
              }}>
              Dengan bangga dianugerahkan kepada:
            </div>

            {/* Nama Peserta — Adobe Handwriting Ernie */}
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
              }}>
              {participant.name || card.name || "-"}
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
              }}>
              INDONESIA HORSEBOW COMPETITION 2026
            </div>

            {/* Sub-text tempat & tanggal */}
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
              }}>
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
              }}>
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
              }}>
              <div style={{ fontWeight: 700 }}>LIA NURLAELA</div>
              <div style={{ fontWeight: 400, fontSize: "8pt" }}>KETUA PELAKSANA</div>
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
              }}>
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
              }}>
              Sertifikat ini diberikan sebagai pengakuan atas keunggulan dalam prestasi.
            </div>

          </div>
        </div>

        {/* PAGE 2: Score Details */}
        <div className="cert-scale-wrapper relative bg-white w-[297mm] h-[210mm] overflow-hidden print:break-after-page shadow-2xl print:shadow-none mx-auto p-12 print:p-8">
          <div className="border-b-4 border-red-700 pb-4 mb-8">
            <h1 className="text-3xl font-black text-slate-800 uppercase">Riwayat Skor Peserta</h1>
            <h2 className="text-xl font-bold text-slate-600 uppercase mt-2">{participant.name} - {participant.kontingen}</h2>
            <h3 className="text-lg font-semibold text-slate-500 uppercase mt-1">Kategori: {catName}</h3>
          </div>

          <div className="grid grid-cols-2 gap-8 h-full">

            {/* Left Column: Kualifikasi & Eliminasi */}
            <div>
              {card.kualifikasi?.rambahanData && card.kualifikasi.rambahanData.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-lg font-bold bg-slate-800 text-white px-4 py-2 rounded-t-lg">Detail Kualifikasi</h3>
                  <table className="w-full text-sm border-collapse border border-slate-300">
                    <thead className="bg-slate-100">
                      <tr>
                        <th className="border p-2">Rambahan</th>
                        <th className="border p-2" colSpan={card.kualifikasi.rambahanData[0]?.arrows?.length || 6}>Panah</th>
                        <th className="border p-2 bg-slate-200">Total</th>
                      </tr>
                    </thead>
                    <tbody className="text-center font-semibold">
                      {card.kualifikasi.rambahanData.map((r: any, idx: number) => (
                        <tr key={idx} className="border">
                          <td className="border p-2 text-slate-500">{idx + 1}</td>
                          {r.arrows?.map((a: string, i: number) => (
                            <td key={i} className="border p-2">{a || '-'}</td>
                          ))}
                          <td className="border p-2 font-bold bg-slate-50 text-slate-800">{r.totalRambahan}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {card.eliminasi?.rambahanData && card.eliminasi.rambahanData.length > 0 && (
                <div>
                  <h3 className="text-lg font-bold bg-slate-800 text-white px-4 py-2 rounded-t-lg">Detail Eliminasi</h3>
                  <table className="w-full text-sm border-collapse border border-slate-300">
                    <thead className="bg-slate-100">
                      <tr>
                        <th className="border p-2">Rambahan</th>
                        <th className="border p-2" colSpan={card.eliminasi.rambahanData[0]?.arrows?.length || 6}>Panah</th>
                        <th className="border p-2 bg-slate-200">Total</th>
                      </tr>
                    </thead>
                    <tbody className="text-center font-semibold">
                      {card.eliminasi.rambahanData.map((r: any, idx: number) => (
                        <tr key={idx} className="border">
                          <td className="border p-2 text-slate-500">{idx + 1}</td>
                          {r.arrows?.map((a: string, i: number) => (
                            <td key={i} className="border p-2">{a || '-'}</td>
                          ))}
                          <td className="border p-2 font-bold bg-slate-50 text-slate-800">{r.totalRambahan}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Right Column: Aduan */}
            <div>
              {card.aduanMatches && card.aduanMatches.length > 0 && (
                <div>
                  <h3 className="text-lg font-bold bg-red-700 text-white px-4 py-2 rounded-t-lg">Perjalanan Aduan</h3>
                  <div className="border border-slate-300 rounded-b-lg p-4 bg-white flex flex-col gap-4">
                    {card.aduanMatches.map((m: any, idx: number) => (
                      <div key={idx} className="border border-slate-200 rounded-lg p-3 bg-slate-50">
                        <div className="flex justify-between items-center mb-2 border-b pb-2">
                          <span className="font-bold text-slate-700 uppercase">{m.round}</span>
                          <span className={`text-xs font-black px-2 py-1 rounded ${m.status === 'WIN' ? 'bg-green-600 text-white' : m.status === 'LOSE' ? 'bg-red-600 text-white' : 'bg-slate-600 text-white'}`}>
                            {m.status === 'WIN' ? 'MENANG' : m.status === 'LOSE' ? 'KALAH' : m.status}
                          </span>
                        </div>
                        <div className="flex justify-between items-center px-2">
                          <div className="flex-1 text-right pr-4 border-r">
                            <p className="font-bold text-sm truncate">{m.me?.name || 'Saya'}</p>
                            <p className="text-3xl font-black text-blue-600">{m.me?.totalScore || 0}</p>
                          </div>
                          <div className="px-3 font-bold text-slate-400">VS</div>
                          <div className="flex-1 text-left pl-4 border-l">
                            <p className="font-bold text-sm truncate">{m.opponent?.name || 'Lawan'}</p>
                            <p className="text-3xl font-black text-red-600">{m.opponent?.totalScore || 0}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
