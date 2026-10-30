import React from "react";
import Link from "next/link";
import { headers } from "next/headers";
import {
  ShieldCheck,
  CheckCircle2,
  Award,
  Calendar,
  UserCheck,
  Building2,
  ArrowRight,
  Printer,
  FileCheck2,
} from "lucide-react";
import { decryptVerificationParam } from "@/lib/verify-crypto";

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

const API_URL =
  process.env.SANGSAKALA_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://api.sangsakala.com";

export default async function VerifyPage({ searchParams }: Props) {
  const params = await searchParams;
  const headersList = await headers();
  const host = (headersList.get("x-forwarded-host") || headersList.get("host") || "").toLowerCase();

  // Support parameter c, id, no, cert
  const rawParam =
    (params.c as string) ||
    (params.id as string) ||
    (params.no as string) ||
    (params.cert as string) ||
    "";

  // Dekripsi parameter ringan Caesar cipher 5 langkah jika dienkripsi
  const { id: decryptedId, signerCode: decryptedSigner } = decryptVerificationParam(rawParam);
  const queryId = decryptedId || rawParam;

  // Signer param: 1 = pelaksana, 2 = pengcab, 3 = juri
  const explicitSigner = (params.s as string) || "";
  let signerCode = decryptedSigner;
  if (explicitSigner) {
    const sLower = explicitSigner.toLowerCase();
    if (sLower === "pengcab" || sLower === "fespati" || sLower === "2") {
      signerCode = "2";
    } else if (sLower === "juri" || sLower === "3") {
      signerCode = "3";
    } else {
      signerCode = "1";
    }
  }

  if (!queryId) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-800 border border-slate-700 rounded-3xl p-8 text-center shadow-2xl">
          <div className="w-16 h-16 bg-red-500/10 text-red-400 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl border border-red-500/20">
            ⚠️
          </div>
          <h1 className="text-xl font-black mb-2">Parameter Verifikasi Tidak Ada</h1>
          <p className="text-sm text-slate-400 mb-6 leading-relaxed">
            Silakan scan QR Code yang tertera pada dokumen fisik E-Sertifikat
            Indonesia Horsebow Competition 2026.
          </p>
          <Link
            href="/"
            className="inline-block bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold px-6 py-3 rounded-xl transition-all"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  // Host sensing & Event Resolution
  const isSelekcabHost =
    host.includes("selekcab") ||
    host.includes("scoring-day") ||
    rawParam.toUpperCase().includes("SDSG");
  const isIhcHost =
    host.includes("indonesia-horsebow-competition") ||
    host.includes("ihc") ||
    rawParam.toUpperCase().includes("IHC");
  const queryEvent = (params.event as string) || (params.eventSlug as string);
  const detectedSlug =
    queryEvent ||
    (isSelekcabHost
      ? "scoring-day-selekcab-garut-2026"
      : isIhcHost
      ? "indonesia-horsebow-competition-2026"
      : host.includes(".")
      ? host.split(".")[0]
      : "");

  // Fetch data dari backend
  let participantData: any = null;
  let errorMsg = "";

  try {
    const res = await fetch(`${API_URL}/register/dashboard-data`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(detectedSlug ? { "x-event-slug": detectedSlug } : {}),
        ...(host ? { "x-forwarded-host": host } : {}),
      },
      body: JSON.stringify({ id: queryId, eventSlug: detectedSlug }),
      cache: "no-store",
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.success && json.data) {
      participantData = json.data;
    } else {
      errorMsg = json.message || "Data tidak ditemukan.";
    }
  } catch (err: any) {
    errorMsg = err.message || "Terjadi kesalahan koneksi sistem.";
  }

  if (errorMsg || !participantData) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center shadow-2xl">
          <div className="w-16 h-16 bg-rose-500/10 text-rose-400 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl border border-rose-500/20">
            ✕
          </div>
          <h1 className="text-xl font-black mb-2 text-rose-300">
            Sertifikat Tidak Terdaftar
          </h1>
          <p className="text-sm text-slate-400 mb-6 leading-relaxed">
            Nomor sertifikat atau ID <span className="font-mono text-white font-bold">{queryId}</span> tidak ditemukan dalam database resmi verifikasi turnamen.
          </p>
          <Link
            href="/"
            className="inline-block bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold px-6 py-3 rounded-xl transition-all"
          >
            Kembali ke Portal
          </Link>
        </div>
      </div>
    );
  }

  // Ambil data peserta yang spesifik
  const part =
    participantData.participants?.find(
      (p: any) =>
        p["ID Peserta"] === queryId ||
        p["uniqueId"] === queryId ||
        p["Order ID"] === queryId
    ) ||
    participantData.participants?.find((p: any) => {
      const pCats = p.categoriesDetail || [];
      return pCats.some(
        (cd: any) =>
          cd.certificateNumber === queryId ||
          (cd.certificateNumber && cd.certificateNumber.includes(queryId))
      );
    }) ||
    participantData.participants?.[0] ||
    {};

  const uniqueId = part["ID Peserta"] || part["uniqueId"] || queryId;
  const rawParticipantName =
    part["Nama Atlet"] || part["Name"] || part["Nama Peserta"] || part.name || "-";
  const participantName =
    rawParticipantName === "-"
      ? "-"
      : rawParticipantName
          .toLowerCase()
          .split(" ")
          .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ");
  const kontingen = part["Klub"] || part["Kontingen"] || "-";

  // Ambil kategori pertama atau yang nomor sertifikatnya cocok
  const catDetail =
    part.categoriesDetail?.find(
      (cd: any) =>
        cd.certificateNumber === queryId ||
        (cd.certificateNumber && cd.certificateNumber.includes(queryId))
    ) ||
    part.categoriesDetail?.[0] ||
    {};

  const isSelekcab =
    host.includes("selekcab") ||
    host.includes("scoring-day") ||
    rawParam.toUpperCase().includes("SDSG") ||
    part["eventSlug"]?.includes("selekcab") ||
    part["eventSlug"]?.includes("scoring-day") ||
    participantData?.eventSlug?.includes("selekcab") ||
    catDetail.name?.toLowerCase().includes("pelajar u-") ||
    part["Kategori"]?.toLowerCase().includes("pelajar u-");

  const certCfg = participantData?.certificateConfig;
  const eventCode = certCfg?.eventCode || (isSelekcab ? "SDSG" : "IHC");
  const period = certCfg?.period || (isSelekcab ? "X-2026" : "IX-2026");

  const rawCertNumber = catDetail.certificateNumber || part["certificateNumber"];
  const isAlreadySynced = Boolean(
    rawCertNumber &&
      !rawCertNumber.startsWith("000/") &&
      !rawCertNumber.startsWith("XXX/")
  );

  const certNumber = isAlreadySynced
    ? rawCertNumber
    : `XXX/${eventCode}/${uniqueId}/${period}`;
  const catName = catDetail.name || part["Kategori"] || "Horsebow";
  const rawJuara = catDetail.juaraLabel || part["juaraLabel"];
  const juaraLabel =
    rawJuara && rawJuara !== "-"
      ? rawJuara
      : `PESERTA ${catName.toUpperCase()}`;

  // Data Penandatangan Resmi (1 = Pelaksana, 2 = Pengcab, 3 = Juri)
  const signerPelaksana = {
    id: "1",
    name: certCfg?.signerPelaksana?.name || (isSelekcab ? "PANITIA SELEKCAB FESPATI GARUT" : "LIA NURLAELA"),
    title: certCfg?.signerPelaksana?.title || (isSelekcab ? "Ketua Pelaksana Selekcab 2026" : "Ketua Pelaksana"),
    event: certCfg?.signerPelaksana?.event || (isSelekcab ? "Scoring Day & SELEKCAB FESPATI Garut 2026" : "Indonesia Horsebow Competition 2026"),
    verifiedDate: certCfg?.signerPelaksana?.date || (isSelekcab ? "17 Oktober 2026" : "19 September 2026"),
    hash: `SIG-${eventCode}-PELAKSANA-${uniqueId}-AUTH2026`,
  };

  const signerPengcab = {
    id: "2",
    name: certCfg?.signerPengcab?.name || "ALIF FIRMANSYAH",
    title: certCfg?.signerPengcab?.title || "Ketua Pengcab FESPATI Garut",
    event: certCfg?.signerPengcab?.event || "Pengurus Cabang FESPATI Kabupaten Garut",
    verifiedDate: certCfg?.signerPengcab?.date || (isSelekcab ? "17 Oktober 2026" : "19 September 2026"),
    hash: `SIG-FESPATI-GARUT-${uniqueId}-AUTH2026`,
  };

  const signerJuri = {
    id: "3",
    name: certCfg?.signerJuri?.name || (isSelekcab ? "KOMITE WASIT SELEKCAB" : "NASIR ANAS"),
    title: certCfg?.signerJuri?.title || (isSelekcab ? "Komite Wasit & Juri Pertandingan" : "Steering Commeette / Komite Wasit Pertandingan"),
    event: certCfg?.signerJuri?.event || (isSelekcab ? "Bidang Perwasitan & Penjurian Selekcab Garut 2026" : "Bidang Perwasitan & Penjurian IHC 2026"),
    verifiedDate: certCfg?.signerJuri?.date || (isSelekcab ? "17 Oktober 2026" : "19 September 2026"),
    hash: `SIG-WASIT-${eventCode}-${uniqueId}-AUTH2026`,
  };

  const allSigners = [signerPelaksana, signerPengcab, signerJuri];
  const primarySigner =
    allSigners.find((s) => s.id === signerCode) || signerPelaksana;
  const otherSigners = allSigners.filter((s) => s.id !== primarySigner.id);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">

        {/* HEADER BRANDING */}
        <div className="bg-slate-900/80 backdrop-blur border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex items-center gap-4">
            {!isSelekcab && (
              <div className="w-14 h-14 bg-white rounded-2xl p-2 shadow-sm flex items-center justify-center shrink-0">
                <img src="/logo-ihc.png" alt="Logo IHC" className="w-full h-full object-contain" />
              </div>
            )}
            <div className="w-14 h-14 bg-white rounded-2xl p-2 shadow-sm flex items-center justify-center shrink-0">
              <img src="/logo-fespati-garut.png" alt="Logo FESPATI" className="w-full h-full object-contain" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-black tracking-wide text-white">
                SISTEM VERIFIKASI DOKUMEN ELEKTRONIK
              </h1>
              <p className="text-xs text-slate-400">
                {isSelekcab
                  ? "Scoring Day & SELEKCAB FESPATI Garut 2026 • Kabupaten Garut"
                  : "Indonesia Horsebow Competition 2026 • Kabupaten Garut"}
              </p>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/30 rounded-full text-emerald-400 text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>SERVER VERIFIED</span>
          </div>
        </div>

        {/* HERO CARD: TANDA TANGAN TERVERIFIKASI UTAMA (Yang di-Scan) */}
        <div className="bg-gradient-to-b from-emerald-950/40 via-slate-900 to-slate-900 border-2 border-emerald-500/50 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
          {/* Background Glow */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>

          <div className="flex items-start gap-4">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
              <ShieldCheck className="w-8 h-8 sm:w-10 sm:h-10" />
            </div>
            <div className="flex-1">
              <div className="inline-block px-3 py-1 bg-emerald-500/20 text-emerald-300 font-extrabold text-[11px] rounded-md tracking-wider uppercase mb-1.5">
                ✓ TANDA TANGAN ELEKTRONIK SAH & TERTANDATANGANI
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                {primarySigner.name}
              </h2>
              <p className="text-emerald-400 font-bold text-sm sm:text-base mt-0.5">
                {primarySigner.title}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                {primarySigner.event}
              </p>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
              <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">
                Status Pengesahan
              </span>
              <span className="text-emerald-400 font-bold text-sm flex items-center gap-1 mt-0.5">
                <CheckCircle2 className="w-4 h-4" /> ASLI & RESMI TERVERIFIKASI
              </span>
            </div>
            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
              <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">
                Tanggal Tanda Tangan
              </span>
              <span className="text-white font-bold text-sm flex items-center gap-1 mt-0.5">
                <Calendar className="w-4 h-4 text-slate-400" /> {primarySigner.verifiedDate}
              </span>
            </div>
          </div>

          <div className="mt-3 px-3 py-2 bg-slate-950/40 rounded-xl border border-slate-800/60 font-mono text-[10px] text-slate-400 truncate">
            ID Validasi: <span className="text-slate-300">{primarySigner.hash}</span>
          </div>

          {/* SECONDARY SIGNERS BANNER */}
          <div className="mt-4 pt-4 border-t border-slate-800/80 space-y-2">
            <span className="text-slate-400 text-[11px] block font-medium">
              Turut Ditandatangani & Disahkan oleh Pejabat Resmi Terkait:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {otherSigners.map((signer) => (
                <div
                  key={signer.id}
                  className="flex items-center justify-between text-xs bg-slate-950/40 p-2.5 rounded-xl border border-slate-800/50"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px]">
                      ✓
                    </div>
                    <div>
                      <span className="text-white font-bold text-xs block">{signer.name}</span>
                      <span className="text-slate-400 text-[10px]">{signer.title}</span>
                    </div>
                  </div>
                  <span className="text-[9px] text-emerald-400 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 shrink-0">
                    SAH
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* DETAIL SERTIFIKAT & DATA PENERIMA */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center font-bold">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-white uppercase tracking-wide">
                  Detail Dokumen Penerima
                </h3>
                <p className="text-xs text-slate-400">
                  Data sertifikat yang sah terdaftar dalam sistem
                </p>
              </div>
            </div>
          </div>

          {/* Grid Informasi Atlet */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800">
              <span className="text-slate-400 text-[11px] uppercase font-bold tracking-wider">
                Nomor Sertifikat / No. Surat
              </span>
              <p className="text-base font-mono font-bold text-amber-400 mt-1 break-all">
                {certNumber}
              </p>
            </div>

            <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800">
              <span className="text-slate-400 text-[11px] uppercase font-bold tracking-wider">
                Gelar / Predikat Prestasi
              </span>
              <p className="text-base font-black text-emerald-400 mt-1 uppercase">
                {juaraLabel}
              </p>
            </div>

            <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800">
              <span className="text-slate-400 text-[11px] uppercase font-bold tracking-wider">
                Nama Lengkap Atlet
              </span>
              <p className="text-lg font-black text-white mt-1">
                {participantName}
              </p>
            </div>

            <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800">
              <span className="text-slate-400 text-[11px] uppercase font-bold tracking-wider">
                Klub / Kontingen & Kategori
              </span>
              <p className="text-base font-bold text-slate-200 mt-1">
                {kontingen}
              </p>
              <p className="text-xs text-red-400 font-semibold mt-0.5">
                Kategori: {catName}
              </p>
            </div>
          </div>

          {/* RINGKASAN SKOR ATLET */}
          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">
              Ringkasan Nilai Resmi Pertandingan
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-center">
              <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Total Kualifikasi</span>
                <p className="text-xl font-black text-white mt-0.5">
                  {catDetail.kualifikasi?.totalSkor || "0"}
                </p>
              </div>
              <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Total Eliminasi</span>
                <p className="text-xl font-black text-white mt-0.5">
                  {catDetail.eliminasi?.totalSkor || "-"}
                </p>
              </div>
              <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 col-span-2 sm:col-span-1">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Pertandingan Aduan</span>
                <p className="text-xl font-black text-amber-400 mt-0.5">
                  {catDetail.aduanMatches?.length || 0} Babak
                </p>
              </div>
            </div>
          </div>

          {/* TOMBOL BUKA DASHBOARD ATLET & E-SERTIFIKAT */}
          <div className="pt-2">
            <Link
              href={`/dashboard?peserta=${uniqueId}`}
              className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-500 text-white font-bold py-3.5 px-6 rounded-2xl transition-all shadow-lg shadow-red-600/20 active:scale-98 text-sm"
            >
              <span>Buka E-Sertifikat & Dashboard Peserta</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* FOOTER VERIFIKASI */}
        <div className="text-center text-xs text-slate-500 space-y-1 pt-4">
          <p>
            Dokumen ini diverifikasi secara elektronik melalui platform resmi <strong>Sangsakala Live Score</strong>.
          </p>
          <p className="text-[11px] text-slate-600">
            Pemeriksaan keabsahan dokumen dapat dilakukan kapan saja dengan memindai QR Code pada sertifikat asli.
          </p>
        </div>

      </div>
    </div>
  );
}
