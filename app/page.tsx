import Link from "next/link";
import pkg from "../package.json";
import { headers } from "next/headers";
import FadeIn from "./components/FadeIn";
import LiveScoreSocket from "./components/LiveScoreSocket";
import TacticalViewerHeader from "./components/TacticalViewerHeader";
import { DEFAULT_CATEGORIES } from "@/lib/constants";
import { normalizeTargetFace } from "@/lib/targetFace";
import ScoreTable, { PesertaData, RambahanData } from "./components/ScoreTable";
import TabContainer from "./components/TabContainer";
import CategorySwitcher from "./components/CategorySwitcher";
import EventTimeline from "./components/EventTimeline";
import SponsorMarquee from "./components/SponsorMarquee";
import DaftarPesertaTable, {
  PendaftarData,
} from "./components/DaftarPesertaTable";
import TournamentBracket, {
  BracketData,
  BracketRound,
  BracketMatch,
  BracketParticipant,
  ArrowDetail,
} from "./components/TournamentBracket";

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};
type TabKey = "daftarpeserta" | "kualifikasi" | "eliminasi" | "aduan";

export default async function Home({ searchParams }: Props) {
  const params = await searchParams;
  const reqHeaders = await headers();
  const host = reqHeaders.get("host") || "";
  const envSub = (process.env.NEXT_PUBLIC_EVENT_SUBDOMAIN || "").toLowerCase();
  const isGhs = host.toLowerCase().includes("garut-horsebow-scoring") || envSub.includes("garut-horsebow-scoring");
  const isSelekcab = !isGhs && (host.toLowerCase().includes("selekcab") || host.toLowerCase().includes("scoring-day") || envSub.includes("selekcab") || envSub.includes("scoring-day"));
  const isIhc = !isGhs && !isSelekcab && (host.toLowerCase().includes("indonesia-horsebow-competition") || host.toLowerCase().includes("ihc") || envSub.includes("indonesia-horsebow-competition"));

  const queryEvent = (params.event as string) || (params.eventSlug as string);
  const currentEventSlug = queryEvent || (isGhs ? "garut-horsebow-scoring" : (isSelekcab ? "scoring-day-selekcab-garut-2026" : (isIhc ? "indonesia-horsebow-competition-2026" : "")));

  let currentEventName = isGhs
    ? "Garut Horsebow Scoring 2026"
    : isSelekcab
    ? "Scoring Day & SELEKCAB FESPATI Garut 2026"
    : (isIhc ? "Indonesia Horsebow Competition 2026" : "");
  let currentEventDate = isGhs
    ? "15 Agustus 2026"
    : isSelekcab
    ? "17 Oktober 2026"
    : (isIhc ? "19 September 2026" : "");
  let currentEventLocation = isGhs
    ? "Lapangan Panahan Fespati Garut - SOR RAA Adiwijaya"
    : isSelekcab
    ? "SOR Raa Adiwidjaya, Kabupaten Garut"
    : (isIhc ? "Stadion Sepakbola Jayaraga, Kabupaten Garut" : "");

  const defaultCatSlug = isGhs ? "u9-putra" : "u9-pa";
  const kategoriAktif = (params.kategori as string) || defaultCatSlug;
  let showKualifikasi = true;
  let tabAktif = (params.tab as TabKey) || undefined;

  const defaultCat = DEFAULT_CATEGORIES.find((c) => c.slug === kategoriAktif);
  let currentCategoryName = defaultCat ? defaultCat.name : kategoriAktif.toUpperCase();

  let targetFaceType = normalizeTargetFace(kategoriAktif);
  let parsedPesertaData: PesertaData[] = [];
  let parsedPendaftarData: PendaftarData[] = [];
  let parsedEliminasiData: PesertaData[] = [];
  let parsedAduanData: BracketData | null = null;
  let showEliminasi = false;
  let showAduan = false;

  const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";
  let dynamicCategories: Array<{ slug: string; name: string; participantCount?: number }> = DEFAULT_CATEGORIES;

  // 🚀 Single Source of Truth: Ambil data langsung dari sangsakala-api (PostgreSQL VPS)
  try {
    const eventParam = currentEventSlug ? `?event=${encodeURIComponent(currentEventSlug)}` : "";
    const res = await fetch(`${API_URL}/scores/viewer/${kategoriAktif}${eventParam}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success) {
        parsedPendaftarData = json.parsedPendaftarData || [];
        parsedPesertaData = (json.parsedPesertaData || []).map((p: any) => ({
          ...p,
          fotoCutoutUrl: p.fotoCutoutUrl ?? null,
          fotoUrl: p.fotoUrl ?? null,
          juaraLabel: p.juaraLabel ?? null,
        }));
        parsedEliminasiData = (json.parsedEliminasiData || []).map((p: any) => ({
          ...p,
          fotoCutoutUrl: p.fotoCutoutUrl ?? null,
          fotoUrl: p.fotoUrl ?? null,
          juaraLabel: p.juaraLabel ?? null,
        }));
        parsedAduanData = json.parsedAduanData || null;
        showKualifikasi = Boolean(json.category.showKualifikasi);
        showEliminasi = Boolean(json.category.showEliminasi);
        showAduan = Boolean(json.category.showAduan);
        targetFaceType = normalizeTargetFace(json.category?.targetFaceType || json.category?.target_face_type || kategoriAktif);

        if (Array.isArray(json.categories) && json.categories.length > 0) {
          dynamicCategories = json.categories.map((c: any) => ({
            slug: c.slug,
            name: c.name,
            participantCount: typeof c.participantCount === "number" ? c.participantCount : 0,
          }));
        }
        if (json.category?.name) {
          currentCategoryName = json.category.name;
        } else {
          const foundInDyn = dynamicCategories.find((c: any) => c.slug === kategoriAktif);
          if (foundInDyn) currentCategoryName = foundInDyn.name;
        }
        if (json.event) {
          if (json.event.name) currentEventName = json.event.name;
          if (json.event.venue) currentEventLocation = json.event.venue;
          if (json.event.dateStart) currentEventDate = json.event.dateStart;
        }
      }
    }
  } catch (err: any) {
    console.error(`[score-viewer] ❌ Error fetching from sangsakala-api:`, err.message);
  }

  if (!tabAktif) {
    if (showAduan) {
      tabAktif = "aduan";
    } else if (showEliminasi) {
      tabAktif = "eliminasi";
    } else if (showKualifikasi) {
      tabAktif = "kualifikasi";
    } else {
      tabAktif = "daftarpeserta";
    }
  }

  return (
    <div className="font-sans min-h-screen bg-[#F8FAFC] dark:bg-[#080B10] text-[#0F172A] dark:text-[#ECE8E1] pb-16 relative overflow-x-hidden selection:bg-[#FF4655] selection:text-white transition-colors duration-200">
      {/* ── FIXED BACKGROUND LAYER (MATCHING DASHBOARD TACTICAL HUD) ── */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {/* Tactical Grid */}
        <div className="absolute inset-0 tactical-grid opacity-100" />

        {/* Ambient Glares */}
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-[#FF4655] opacity-[0.04] blur-[120px] rounded-full" />
        <div className="absolute bottom-[-30%] right-[-15%] w-[50%] h-[50%] bg-[#FF4655] opacity-[0.03] blur-[100px] rounded-full" />

        {/* Corner Crosshairs */}
        <div className="absolute top-6 left-6 text-slate-300 dark:text-white/15 font-mono text-lg select-none">+</div>
        <div className="absolute top-6 right-6 text-slate-300 dark:text-white/15 font-mono text-lg select-none">+</div>
        <div className="absolute bottom-6 left-6 text-slate-300 dark:text-white/15 font-mono text-lg select-none">+</div>
        <div className="absolute bottom-6 right-6 text-slate-300 dark:text-white/15 font-mono text-lg select-none">+</div>

        {/* Vertical Edge Text */}
        <div className="hidden lg:block absolute top-1/2 left-4 -translate-y-1/2 [writing-mode:vertical-rl] rotate-180 text-[9px] font-mono tracking-[0.3em] text-slate-300 dark:text-white/10 uppercase select-none">
          SYS.SANGSAKALA // LIVE_LEADERBOARD_v2.0
        </div>
        <div className="hidden lg:block absolute top-1/2 right-4 -translate-y-1/2 [writing-mode:vertical-rl] text-[9px] font-mono tracking-[0.3em] text-slate-300 dark:text-white/10 uppercase select-none">
          SEC.CLEARED // OFFICIAL_SCORING_STREAM
        </div>

        {/* Giant Watermark */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 font-display text-[18vw] font-extrabold text-slate-900/[0.03] dark:text-white/[0.015] uppercase tracking-widest select-none whitespace-nowrap">
          SANGSAKALA
        </div>
      </div>

      {/* ── TACTICAL HUD HEADER ── */}
      <TacticalViewerHeader
        currentCategoryName={currentCategoryName}
        currentEventName={currentEventName}
        currentEventDate={currentEventDate}
        currentEventLocation={currentEventLocation}
        isSelekcab={isSelekcab}
        isGhs={isGhs}
      />

      {/* ── MAIN CONTENT CONTAINER ── */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {/* SPONSOR */}
        {!isSelekcab && !isGhs && <SponsorMarquee />}

        {/* TOMBOL KATEGORI & TABEL SCORE */}
        {(() => {
          const rightMostUnlockedTab = showAduan ? "aduan" : (showEliminasi ? "eliminasi" : (showKualifikasi ? "kualifikasi" : "daftarpeserta"));
          return (
            <div className="flex flex-col gap-6">
              <CategorySwitcher
                activeKategori={kategoriAktif}
                activeTab={tabAktif || rightMostUnlockedTab}
                categories={dynamicCategories}
              />
              <TabContainer
                kategoriAktif={kategoriAktif}
                initialTab={tabAktif || rightMostUnlockedTab}
                showKualifikasi={showKualifikasi}
                showEliminasi={showEliminasi}
                showAduan={showAduan}
                parsedPendaftarData={parsedPendaftarData}
                parsedPesertaData={parsedPesertaData}
                parsedEliminasiData={parsedEliminasiData}
                parsedAduanData={parsedAduanData}
                targetFaceType={targetFaceType}
              />
            </div>
          );
        })()}

        {/* FOOTER WATERMARK HUD */}
        <div className="mt-16 pt-8 border-t border-slate-200 dark:border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-slate-500 dark:text-white/30">
          <div className="flex items-center gap-2">
            <span className="text-[#FF4655]">SYS.SECURE //</span>
            <span>SANGSAKALA ARTERY PROTOCOL v{pkg.version}</span>
          </div>
          <div>
            <span>&copy; {new Date().getFullYear()} SANGSAKALA. LIVE SCORING ENGINE. ALL RIGHTS RESERVED.</span>
          </div>
        </div>
      </main>

      <LiveScoreSocket activeKategori={kategoriAktif} />
    </div>
  );
}
