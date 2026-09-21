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
    // Only print this tab's content. We will use CSS classes to hide everything else.
    // The main ParticipantDashboard needs a global wrapper or we just rely on a special print stylesheet.
    // Usually, wrapping the whole app in a print:hidden except the certificate is best.
    window.print();
  };

  const rawUniqueId = card.uniqueId || "000000";
  const formattedUniqueId = rawUniqueId.startsWith("P-") ? rawUniqueId : `P-${rawUniqueId}`;
  
  // Format for Seq Number (dummy for preview, actual uses server index in admin, but here we can just use 001)
  const certNumber = card.certificateNumber || `000/IHC/${formattedUniqueId}/IX-2026`;

  const catName = card.kategoriNama || "Horsebow";
  const juaraLabel = card.juaraLabel || `PESERTA ${catName.toUpperCase()}`;

  return (
    <div className="w-full relative overflow-x-auto">
      {/* Print and Screen Styles */}
      <style dangerouslySetInnerHTML={{ __html: `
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
          /* Ensure backgrounds print correctly */
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}} />
      {/* Global Print Stylesheet for Certificate */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-certificate, #printable-certificate * {
            visibility: visible;
          }
          #printable-certificate {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          @page { size: A4 landscape; margin: 0; }
        }
        @import url('https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,300;0,400;0,600;0,700;1,300;1,400&display=swap');
        @font-face {
          font-family: 'Adobe Handwriting Ernie';
          src: url('/fonts/AdobeHandwriting-Ernie.woff2') format('woff2'),
               url('/fonts/AdobeHandwriting-Ernie.ttf') format('truetype');
          font-weight: normal;
          font-style: normal;
          font-display: swap;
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
        
        {/* PAGE 1: Certificate */}
        <div className="relative bg-white w-[297mm] h-[210mm] overflow-hidden print:break-after-page shadow-2xl print:shadow-none mx-auto mb-8 print:m-0" style={{ transformOrigin: 'top left', transform: 'scale(var(--cert-scale, 1))', width: '297mm', height: '210mm' }}>
          <img src="/bg-sertifikat-ihc-01.png" alt="Sertifikat Background" className="absolute inset-0 w-full h-full object-cover z-0" style={{ opacity: 0.95 }} />

          <div className="relative z-10 w-full h-full flex flex-col items-center justify-center pt-[100px] text-center" style={{ fontFamily: '"Poppins", sans-serif' }}>
            
            <p className="text-[#333333] tracking-[0.03em] font-light italic mt-[17px] -ml-[30px]" style={{ fontSize: '14.9pt' }}>
              No: {certNumber}
            </p>

            <div className="mt-[28px] w-full px-[50px]">
              <h2 className="text-[#333333] font-bold uppercase tracking-wide leading-tight truncate" style={{ fontSize: '46pt' }}>
                {participant.name || "-"}
              </h2>
            </div>

            <div className="mt-[7px]">
              <h3 className="text-[#333333] font-semibold uppercase tracking-wider text-[22pt]">
                {participant.kontingen || "-"}
              </h3>
            </div>

            <div className="mt-[18px]">
              <p className="text-[#333333] tracking-wide" style={{ fontSize: '17.3pt' }}>
                Sertifikat ini diberikan sebagai pengakuan atas keunggulan dalam
              </p>
            </div>

            <div className="mt-[19px] mb-[-4px]">
              <h4 className="text-[#333333] font-semibold italic tracking-wide text-[21pt]">
                Turnamen Panahan Tradisional Indonesia Horsebow Competition
              </h4>
            </div>

            <div className="mt-[12px]">
              <p className="text-[#333333] font-normal tracking-wide" style={{ fontSize: '17.3pt' }}>
                sebagai:
              </p>
            </div>

            <div className="mt-[-2px]">
              <h1 className="text-[#A71B1B] font-bold italic tracking-wide uppercase leading-tight text-[42pt] font-serif" style={{ fontFamily: '"Adobe Handwriting Ernie", cursive' }}>
                {juaraLabel}
              </h1>
            </div>

          </div>
        </div>

        {/* PAGE 2: Score Details */}
        <div className="relative bg-white w-[297mm] h-[210mm] overflow-hidden print:break-after-page shadow-2xl print:shadow-none mx-auto p-12 print:p-8" style={{ transformOrigin: 'top left', transform: 'scale(var(--cert-scale, 1))', width: '297mm', height: '210mm' }}>
          <div className="border-b-4 border-red-700 pb-4 mb-8">
            <h1 className="text-3xl font-black text-slate-800 uppercase">Riwayat Skor Peserta</h1>
            <h2 className="text-xl font-bold text-slate-600 uppercase mt-2">{participant.name} - {participant.kontingen}</h2>
            <h3 className="text-lg font-semibold text-slate-500 uppercase mt-1">Kategori: {catName}</h3>
          </div>

          <div className="grid grid-cols-2 gap-8 h-full">
            
            {/* Left Column: Kualifikasi & Eliminasi */}
            <div>
              {/* Kualifikasi */}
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

              {/* Eliminasi */}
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

                        {/* Aduan Rambahan Subtable */}
                        {(m.me?.rambahanData?.length > 0 || m.opponent?.rambahanData?.length > 0) && (
                          <div className="mt-3">
                            <table className="w-full text-[10px] text-center border-collapse">
                              <thead>
                                <tr>
                                  <th className="py-1 text-slate-500 border-b border-r">Rambahan</th>
                                  <th className="py-1 px-1 text-slate-500 border-b w-2/5">Skor Saya</th>
                                  <th className="py-1 px-1 text-slate-500 border-b border-l w-2/5">Skor Lawan</th>
                                </tr>
                              </thead>
                              <tbody>
                                {Array.from({ length: Math.max(m.me.rambahanData?.length || 0, m.opponent.rambahanData?.length || 0) }).map((_, rIdx) => {
                                  const meR = m.me.rambahanData?.[rIdx];
                                  const oppR = m.opponent.rambahanData?.[rIdx];
                                  if (!meR && !oppR) return null;
                                  return (
                                    <tr key={rIdx} className="border-b last:border-0 border-slate-200">
                                      <td className="py-1 font-bold text-slate-400 border-r">{rIdx + 1}</td>
                                      <td className="py-1 px-1">
                                        <div className="flex items-center justify-center gap-1">
                                          {meR?.arrows?.map((a: string, i: number) => (
                                            <span key={i} className="px-1 bg-slate-200 rounded">{a || '-'}</span>
                                          ))}
                                          <span className="ml-1 font-bold text-blue-600">{meR?.totalRambahan || 0}</span>
                                        </div>
                                      </td>
                                      <td className="py-1 px-1 border-l">
                                        <div className="flex items-center justify-center gap-1">
                                          <span className="mr-1 font-bold text-red-600">{oppR?.totalRambahan || 0}</span>
                                          {oppR?.arrows?.map((a: string, i: number) => (
                                            <span key={i} className="px-1 bg-slate-200 rounded">{a || '-'}</span>
                                          ))}
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
      {/* Script to scale iframe if needed, but for now we just show it fixed size and let CSS scale it visually for screen */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media screen {
          #printable-certificate > div {
            transform: scale(0.35);
            transform-origin: top center;
            margin-bottom: -130mm;
          }
          @media (min-width: 640px) {
            #printable-certificate > div {
              transform: scale(0.5);
              margin-bottom: -100mm;
            }
          }
          @media (min-width: 1024px) {
            #printable-certificate > div {
              transform: scale(0.8);
              margin-bottom: -40mm;
            }
          }
        }
      `}} />
    </div>
  );
}
