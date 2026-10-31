"use client";

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Printer } from "lucide-react";
import { encryptVerificationParam } from "@/lib/verify-crypto";

export default function CertificateTab({
  card,
  participant,
  certificateConfig,
  portalOnly = false,
}: {
  card: any;
  participant: any;
  certificateConfig?: any;
  portalOnly?: boolean;
}) {
  const [mounted, setMounted] = useState(false);
  const [qrPelaksana, setQrPelaksana] = useState<string>("");
  const [qrPengcab, setQrPengcab] = useState<string>("");
  const [qrJuri, setQrJuri] = useState<string>("");

  const previewRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number>(0.75);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const updateScale = () => {
      if (previewRef.current) {
        const availableW = previewRef.current.clientWidth;
        const targetW = 1122.52; // 297mm at standard 96dpi
        const newScale = Math.min(1, Math.max(0.2, (availableW - 8) / targetW));
        setScale(newScale);
      }
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    if (previewRef.current) observer.observe(previewRef.current);
    window.addEventListener("resize", updateScale);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateScale);
    };
  }, []);

  const handlePrint = () => {
    window.print();
  };

  // Helper format Nama ke Title Case (bukan uppercase semua)
  const toTitleCase = (str: string) => {
    if (!str || str === "-") return str;
    return str
      .toLowerCase()
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  // 1. Resolve Participant Data with robust fallbacks
  const rawParticipantName =
    participant?.["Nama Atlet"] ||
    participant?.["Name"] ||
    participant?.["Nama Peserta"] ||
    participant?.name ||
    card?.name ||
    "-";

  const participantName = toTitleCase(rawParticipantName);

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

  const isSelekcab =
    (typeof window !== "undefined" &&
      (window.location.hostname.toLowerCase().includes("selekcab") ||
        window.location.hostname.toLowerCase().includes("scoring-day"))) ||
    participant?.eventSlug?.includes("selekcab") ||
    participant?.eventSlug?.includes("scoring-day") ||
    card?.eventSlug?.includes("selekcab") ||
    card?.eventSlug?.includes("scoring-day") ||
    (catName && catName.toLowerCase().includes("pelajar u-"));

  const certCfg = certificateConfig || participant?.certificateConfig;
  const eventCode = certCfg?.eventCode || (isSelekcab ? "SDSG" : "IHC");
  const period = certCfg?.period || (isSelekcab ? "X-2026" : "IX-2026");
  const bgCert = certCfg?.bgCert || (!isSelekcab ? "/bg-sertifikat-ihc-01.png" : "");
  const hasBgCert = Boolean(bgCert && bgCert.trim().length > 0);

  const signer1 = {
    name: certCfg?.signerPelaksana?.name || (isSelekcab ? "PANITIA SELEKCAB FESPATI GARUT" : "LIA NURLAELA"),
    title: certCfg?.signerPelaksana?.title || (isSelekcab ? "KETUA PELAKSANA SELEKCAB 2026" : "KETUA PELAKSANA"),
    date: certCfg?.signerPelaksana?.date || (isSelekcab ? "17 Oktober 2026" : "19 September 2026"),
    logoUrl: certCfg?.signerPelaksana?.logoUrl || (isSelekcab ? "/logo-fespati-garut.png" : "/logo-ihc.png"),
  };

  const signer2 = {
    name: certCfg?.signerPengcab?.name || "ALIF FIRMANSYAH",
    title: certCfg?.signerPengcab?.title || "KETUA PENGCAB FESPATI GARUT",
    date: certCfg?.signerPengcab?.date || (isSelekcab ? "17 Oktober 2026" : "19 September 2026"),
    logoUrl: certCfg?.signerPengcab?.logoUrl || "/logo-fespati-garut.png",
  };

  const signer3 = {
    name: certCfg?.signerJuri?.name || (isSelekcab ? "KOMITE WASIT SELEKCAB" : "NASIR ANAS"),
    title: certCfg?.signerJuri?.title || (isSelekcab ? "KOMITE WASIT & JURI PERTANDINGAN" : "Steering Commeette / Komite Wasit Pertandingan"),
    date: certCfg?.signerJuri?.date || (isSelekcab ? "17 Oktober 2026" : "19 September 2026"),
    logoUrl: certCfg?.signerJuri?.logoUrl || (isSelekcab ? "/logo-fespati-garut.png" : "/logo-ihc.png"),
  };

  // Check if certificate has already been synced from admin
  const rawCertNumber = card?.certificateNumber || catDetail?.certificateNumber;
  const isAlreadySynced = Boolean(
    rawCertNumber &&
      !rawCertNumber.startsWith("000/") &&
      !rawCertNumber.startsWith("XXX/")
  );

  // Use certificate number from DB, fallback to structured ID per event
  const certNumber = isAlreadySynced
    ? rawCertNumber
    : `XXX/${eventCode}/${formattedUniqueId}/${period}`;

  // Use custom juara label if present, otherwise default to PESERTA
  const rawJuara = card?.juaraLabel || catDetail?.juaraLabel;
  const juaraLabel =
    rawJuara && rawJuara !== "-"
      ? rawJuara
      : `PESERTA ${catName.toUpperCase()}`;

  // Helper untuk membersihkan nama babak (hapus kata 'Emas' dan '(Juara 1 & 2)')
  const cleanRound = (r: string) => {
    if (!r) return "-";
    let text = r.replace(/Final Emas/gi, "Final").replace(/Emas/gi, "");
    text = text.replace(/\s*\(Juara\s*1\s*&\s*2\)/gi, "");
    text = text.replace(/\s*\(Juara\s*3\s*&\s*4\)/gi, "");
    return text.trim();
  };

  // URLs untuk Validasi TTD Digital Resmi (URL Ringkas & Terenkripsi Caesar Shift 5)
  const baseVerifyUrl =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://indonesia-horsebow-competition-2026.sangsakala.com";
  const encPelaksana = encryptVerificationParam(rawUniqueId, 1);
  const encPengcab = encryptVerificationParam(rawUniqueId, 2);
  const encJuri = encryptVerificationParam(rawUniqueId, 3);
  const urlPelaksana = `${baseVerifyUrl}/v?c=${encodeURIComponent(encPelaksana)}`;
  const urlPengcab = `${baseVerifyUrl}/v?c=${encodeURIComponent(encPengcab)}`;
  const urlJuri = `${baseVerifyUrl}/v?c=${encodeURIComponent(encJuri)}`;

  // Generate QR Codes dengan error correction level H (agar logo di tengah terbaca 100%)
  useEffect(() => {
    let isCancelled = false;
    async function generateQRCodes() {
      try {
        const QRCode = (await import("qrcode")).default;
        const [pUrl, gUrl, jUrl] = await Promise.all([
          QRCode.toDataURL(urlPelaksana, {
            errorCorrectionLevel: "H",
            margin: 1,
            width: 260,
            color: { dark: "#0f172a", light: "#ffffff" },
          }),
          QRCode.toDataURL(urlPengcab, {
            errorCorrectionLevel: "H",
            margin: 1,
            width: 260,
            color: { dark: "#0f172a", light: "#ffffff" },
          }),
          QRCode.toDataURL(urlJuri, {
            errorCorrectionLevel: "H",
            margin: 1,
            width: 260,
            color: { dark: "#0f172a", light: "#ffffff" },
          }),
        ]);

        if (!isCancelled) {
          setQrPelaksana(pUrl);
          setQrPengcab(gUrl);
          setQrJuri(jUrl);
        }
      } catch (e) {
        console.error("Gagal generate QR TTD:", e);
      }
    }
    generateQRCodes();
    return () => {
      isCancelled = true;
    };
  }, [urlPelaksana, urlPengcab, urlJuri]);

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
        src={bgCert.startsWith("http") || bgCert.startsWith("/") ? bgCert : `https://api.sangsakala.com${bgCert}`}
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

        {/* Judul Event */}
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
          {certCfg?.eventTitle || (isSelekcab ? "SCORING DAY & SELEKCAB FESPATI GARUT 2026" : "INDONESIA HORSEBOW COMPETITION 2026")}
        </div>

        {/* Sub-text: tempat & tanggal */}
        <div
          className="absolute text-slate-800 whitespace-pre-line"
          style={{
            top: "59%",
            left: "7%",
            maxWidth: "42%",
            fontFamily: "'Poppins', sans-serif",
            fontWeight: 300,
            fontStyle: "italic",
            fontSize: "9.5pt",
            lineHeight: 1.6,
          }}
        >
          {certCfg?.eventDate && certCfg?.eventLocation ? (
            <>
              yang diselenggarakan pada tanggal {certCfg.eventDate}
              <br />
              di {certCfg.eventLocation}
            </>
          ) : certCfg?.eventDateLocation || (
            isSelekcab ? (
              <>
                yang diselenggarakan pada tanggal 17 Oktober 2026
                <br />
                di Lapangan Panahan Fespati Garut SOR Raa Adiwijaya, Kabupaten Garut
              </>
            ) : (
              <>
                yang diselenggarakan pada tanggal 19 September 2026
                <br />
                di Stadion Sepakbola Jayaraga, Kabupaten Garut
              </>
            )
          )}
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
          {signer1.date || signer2.date || "19 September 2026"}
        </div>

        {/* QR Tanda Tangan - Ketua Pelaksana (dengan Logo IHC) */}
        <div
          className="absolute"
          style={{
            top: "71.5%",
            left: "7%",
          }}
        >
          <div className="relative w-[21mm] h-[21mm] bg-white p-0.5 rounded shadow-xs border border-slate-200">
            {qrPelaksana ? (
              <img
                src={qrPelaksana}
                alt="QR TTD Ketua Pelaksana"
                className="w-full h-full object-contain"
              />
            ) : (
              <img
                src={`https://quickchart.io/qr?text=${encodeURIComponent(
                  urlPelaksana
                )}&ecLevel=H&margin=1&size=200`}
                alt="QR TTD"
                className="w-full h-full object-contain"
              />
            )}
            {/* Logo IHC di tengah QR */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-[5.8mm] h-[5.8mm] bg-white rounded-full p-0.5 shadow-xs border border-slate-200 flex items-center justify-center">
                <img
                  src={signer1.logoUrl}
                  alt="Logo TTD"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          </div>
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
          <div style={{ fontWeight: 700 }}>{signer1.name}</div>
          <div style={{ fontWeight: 400, fontSize: "8pt" }}>
            {signer1.title}
          </div>
        </div>

        {/* QR Tanda Tangan - Ketua Pengcab FESPATI Garut (dengan Logo FESPATI Garut) */}
        <div
          className="absolute"
          style={{
            top: "71.5%",
            left: "27%",
          }}
        >
          <div className="relative w-[21mm] h-[21mm] bg-white p-0.5 rounded shadow-xs border border-slate-200">
            {qrPengcab ? (
              <img
                src={qrPengcab}
                alt="QR TTD Ketua Pengcab"
                className="w-full h-full object-contain"
              />
            ) : (
              <img
                src={`https://quickchart.io/qr?text=${encodeURIComponent(
                  urlPengcab
                )}&ecLevel=H&margin=1&size=200`}
                alt="QR TTD"
                className="w-full h-full object-contain"
              />
            )}
            {/* Logo FESPATI Garut di tengah QR */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-[5.8mm] h-[5.8mm] bg-white rounded-full p-0.5 shadow-xs border border-slate-200 flex items-center justify-center">
                <img
                  src={signer2.logoUrl || "/logo-fespati-garut.png"}
                  alt="Logo FESPATI Garut"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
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
          <div style={{ fontWeight: 700 }}>{signer2.name}</div>
          <div style={{ fontWeight: 400, fontSize: "8pt" }}>
            {signer2.title}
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

  // RENDER PAGE 2: Riwayat Skor Peserta (Fit 1 Halaman A4 Landscape dengan Margin Resmi 14mm)
  const renderScoreHistoryPage = (isPrint = false) => (
    <div
      className={`relative bg-white w-[297mm] h-[210mm] max-h-[210mm] overflow-hidden ${
        isPrint ? "print-page score-history-page" : "score-history-page shadow-2xl mx-auto mt-8"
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

        {/* Kolom Kanan: Aduan Tabel Kompak (Fokus Babak, Panah, dan Skor Atlet) */}
        <div className="flex flex-col gap-2 overflow-hidden">
          {card.aduanMatches && card.aduanMatches.length > 0 ? (
            <div className="border border-red-300 rounded-lg overflow-hidden bg-white shadow-xs">
              <div className="bg-red-800 text-white text-xs font-black px-3 py-1.5 flex justify-between items-center">
                <span>DETAIL PERJALANAN ADUAN (1v1)</span>
                <span className="text-[10px] text-red-200 font-bold">
                  {card.aduanMatches.length} Babak
                </span>
              </div>
              <table className="w-full text-[10.5px] border-collapse">
                <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300 text-center">
                  <tr>
                    <th className="p-1 border-r border-slate-300 text-left pl-2.5 w-28">
                      Babak
                    </th>
                    <th className="p-1 border-r border-slate-300 w-8">
                      Rmb.
                    </th>
                    <th className="p-1 border-r border-slate-300 text-center">
                      Panah
                    </th>
                    <th className="p-1 border-r border-slate-300 w-10">
                      Skor
                    </th>
                    <th className="p-1 border-r border-slate-300 w-12 bg-slate-200 text-slate-900">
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
                              className="p-1 pl-2.5 text-left border-r border-slate-200 bg-slate-50/80 align-middle"
                            >
                              <div className="font-black text-[11px] text-slate-900 uppercase leading-tight">
                                {cleanRound(m.round)}
                              </div>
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
                              <span className="text-xs font-black text-slate-950">
                                {m.me?.totalScore || 0}
                              </span>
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
              Tidak ada riwayat aduan untuk peserta ini.
            </div>
          )}
        </div>
      </div>

      {/* Tanda Tangan Resmi Dewan Juri Pertandingan */}
      <div className="flex justify-end items-end mt-2 mb-1">
        <div className="flex flex-col items-center text-center">
          <div className="text-[10px] text-slate-700 font-bold mb-1">
            Garut, {signer3.date}
          </div>

          {/* QR Tanda Tangan Dewan Juri */}
          <div className="relative w-[19mm] h-[19mm] bg-white p-0.5 rounded shadow-xs border border-slate-200 my-0.5">
            {qrJuri ? (
              <img
                src={qrJuri}
                alt="QR TTD Dewan Juri"
                className="w-full h-full object-contain"
              />
            ) : (
              <img
                src={`https://quickchart.io/qr?text=${encodeURIComponent(
                  urlJuri
                )}&ecLevel=H&margin=1&size=200`}
                alt="QR TTD"
                className="w-full h-full object-contain"
              />
            )}
            {/* Logo IHC di tengah QR */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-[5.2mm] h-[5.2mm] bg-white rounded-full p-0.5 shadow-xs border border-slate-200 flex items-center justify-center">
                <img
                  src={signer3.logoUrl}
                  alt="Logo TTD"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          </div>

          <div className="text-slate-950 font-bold text-[10px] mt-1 tracking-tight">
            {signer3.name}
          </div>
          <div className="text-slate-500 font-medium text-[8.5px]">
            {signer3.title}
          </div>
        </div>
      </div>

      {/* Footer Halaman 2 */}
      <div className="border-t border-slate-300 pt-2 flex justify-between items-center text-[9px] text-slate-600 font-semibold">
        <div>
          Dokumen ini dicetak otomatis dari Sistem Resmi Sangsakala Live Score.
        </div>
        <div>Dicetak pada: 19 September 2026</div>
      </div>
    </div>
  );

  if (!hasBgCert) {
    return (
      <div className="w-full max-w-2xl mx-auto py-8 px-4 text-center">
        <div className="bg-white rounded-3xl border border-amber-200 shadow-xl p-6 sm:p-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xs border border-amber-200">
            <img
              src="/logo-fespati-garut.png"
              alt="Logo FESPATI Garut"
              className="w-10 h-10 object-contain"
            />
          </div>

          <div className="inline-block px-3 py-1 bg-amber-100 text-amber-800 text-xs font-bold rounded-full mb-3">
            ⏳ E-Sertifikat Sedang Dipersiapkan
          </div>

          <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mb-2">
            Scoring Day & SELEKCAB FESPATI Garut 2026
          </h3>

          <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto mb-6 leading-relaxed">
            Desain template resmi, pejabat penandatangan, dan penomoran surat resmi sedang dipersiapkan oleh Panitia Pelaksana & Pengcab FESPATI Garut.
          </p>

          <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 text-left space-y-3 mb-6">
            <div className="flex justify-between items-center text-xs border-b border-slate-200 pb-2">
              <span className="text-slate-500 font-medium">Format Nomor Surat:</span>
              <span className="font-mono font-bold text-slate-800">{certNumber}</span>
            </div>
            <div className="flex justify-between items-center text-xs border-b border-slate-200 pb-2">
              <span className="text-slate-500 font-medium">Status Penomoran:</span>
              <span
                className={`font-semibold ${
                  isAlreadySynced ? "text-emerald-600" : "text-amber-600"
                }`}
              >
                {isAlreadySynced
                  ? "✅ Telah Disinkronisasi"
                  : "⏳ Menunggu Sinkronisasi Panitia (BELUM DISINKRON)"}
              </span>
            </div>
            <div className="flex justify-between items-center text-xs border-b border-slate-200 pb-2">
              <span className="text-slate-500 font-medium">Nama Atlet:</span>
              <span className="font-bold text-slate-900">{participantName}</span>
            </div>
            {participant?.noKta && participant.noKta !== "-" && (
              <div className="flex justify-between items-center text-xs border-b border-slate-200 pb-2">
                <span className="text-slate-500 font-medium">No. KTA FESPATI:</span>
                <span className="font-mono font-bold text-emerald-600">
                  {participant.noKta}
                </span>
              </div>
            )}
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-medium">Kategori:</span>
              <span className="font-bold text-slate-800">{catName}</span>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 bg-amber-50 border border-amber-200 rounded-xl p-3">
            💡 <strong>Catatan:</strong> Setelah desain latar belakang dan SK kepanitiaan resmi disahkan, sertifikat digital beserta riwayat skor lengkap dapat dicetak / disimpan PDF di halaman ini.
          </div>
        </div>
      </div>
    );
  }

  const printStylesHtml = `
    @import url('https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,300;0,400;0,600;0,700;1,300;1,400&display=swap');
    @font-face {
      font-family: 'Adobe Handwriting Ernie';
      src: url('/fonts/AdobeHandwriting-Ernie.woff2') format('woff2'),
           url('/fonts/AdobeHandwriting-Ernie.ttf') format('truetype');
      font-weight: normal;
      font-style: normal;
      font-display: swap;
    }

    @page {
      size: 297mm 210mm;
      size: A4 landscape;
      margin: 0;
    }

    @media print {
      @page {
        size: 297mm 210mm;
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
      }
      .score-history-page {
        padding: 14mm !important;
        box-sizing: border-box !important;
      }
    }

    @media screen {
      #print-portal-root {
        display: none !important;
      }
    }
  `;

  if (portalOnly) {
    return mounted
      ? createPortal(
          <div id="print-portal-root">
            <style dangerouslySetInnerHTML={{ __html: printStylesHtml }} />
            {renderCertificatePage(true)}
            {renderScoreHistoryPage(true)}
          </div>,
          document.body
        )
      : null;
  }

  return (
    <div className="w-full relative overflow-hidden">
      {/* Global CSS untuk Screen Preview & Print Portal */}
      <style dangerouslySetInnerHTML={{ __html: printStylesHtml }} />

      {/* Tombol Cetak / PDF Bar (Tactical Chamfer) */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-6 p-4 bg-white dark:bg-[#121820] clip-chamfer border border-slate-200 dark:border-white/10 shadow-sm print:hidden w-full transition-colors">
        <div className="text-xs text-slate-600 dark:text-slate-400">
          <span className="text-slate-900 dark:text-white font-bold block mb-0.5">Siap Dicetak / Disimpan</span>
          Dokumen resmi berformat 2 lembar A4 Landscape (Sertifikat & Riwayat Skor).
        </div>
        <button
          onClick={handlePrint}
          className="w-full sm:w-auto flex items-center justify-center gap-2.5 bg-red-600 hover:bg-red-500 text-white px-6 py-3 clip-chamfer-btn font-display text-xs font-bold uppercase tracking-widest shadow-[0_0_20px_rgba(239,68,68,0.3)] transition-all active:scale-95 cursor-pointer shrink-0"
        >
          <Printer className="w-4 h-4" />
          <span>Cetak / Simpan PDF (Ctrl + P)</span>
        </button>
      </div>

      {/* SCREEN PREVIEW CONTAINER (RESPONSIVE AUTO-FIT CARD WIDTH) */}
      <div ref={previewRef} className="w-full flex flex-col items-center gap-6 py-2 overflow-hidden print:hidden">
        {/* Page 1 (Sertifikat) */}
        <div className="w-full flex flex-col items-center">
          <div className="flex items-center justify-between w-full max-w-[1123px] px-2 text-slate-400 font-mono text-[10px] uppercase tracking-widest border-b border-slate-200 dark:border-white/5 pb-2 mb-3">
            <span>// PREVIEW LEMBAR 01 // SERTIFIKAT KEJUARAAN</span>
            <span className="text-emerald-400 font-bold">A4 LANDSCAPE</span>
          </div>
          <div
            className="relative shadow-2xl clip-chamfer overflow-hidden border border-white/10 bg-white"
            style={{
              width: `${1122.52 * scale}px`,
              height: `${793.7 * scale}px`,
              maxWidth: "100%",
            }}
          >
            <div
              style={{
                width: "1122.52px",
                height: "793.7px",
                transform: `scale(${scale})`,
                transformOrigin: "top left",
              }}
            >
              {renderCertificatePage(false)}
            </div>
          </div>
        </div>

        {/* Page 2 (Score History) */}
        <div className="w-full flex flex-col items-center">
          <div className="flex items-center justify-between w-full max-w-[1123px] px-2 text-slate-400 font-mono text-[10px] uppercase tracking-widest border-b border-slate-200 dark:border-white/5 pb-2 mb-3 mt-4">
            <span>// PREVIEW LEMBAR 02 // RIWAYAT SKOR PESERTA</span>
            <span className="text-emerald-400 font-bold">A4 LANDSCAPE</span>
          </div>
          <div
            className="relative shadow-2xl clip-chamfer overflow-hidden border border-white/10 bg-white"
            style={{
              width: `${1122.52 * scale}px`,
              height: `${793.7 * scale}px`,
              maxWidth: "100%",
            }}
          >
            <div
              style={{
                width: "1122.52px",
                height: "793.7px",
                transform: `scale(${scale})`,
                transformOrigin: "top left",
              }}
            >
              {renderScoreHistoryPage(false)}
            </div>
          </div>
        </div>
      </div>

      {/* PORTAL KE ROOT BODY UNTUK PRINTING BEBAS KOSONG / PUTIH */}
      {mounted &&
        createPortal(
          <div id="print-portal-root">
            <style
              dangerouslySetInnerHTML={{
                __html: `
                  @page {
                    size: 297mm 210mm;
                    size: A4 landscape;
                    margin: 0;
                  }
                  @media print {
                    @page {
                      size: 297mm 210mm;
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
                    }
                    .score-history-page {
                      padding: 14mm !important;
                      box-sizing: border-box !important;
                    }
                  }
                `,
              }}
            />
            {renderCertificatePage(true)}
            {renderScoreHistoryPage(true)}
          </div>,
          document.body
        )}
    </div>
  );
}
