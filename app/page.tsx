import Link from "next/link";
import pkg from "../package.json";
import { headers } from "next/headers";
import FadeIn from "./components/FadeIn";
import LiveScoreSocket from "./components/LiveScoreSocket";
import TacticalViewerHeader, { ViewerHeaderConfig } from "./components/TacticalViewerHeader";
import { DEFAULT_CATEGORIES } from "@/lib/constants";
import { normalizeTargetFace } from "@/lib/targetFace";
import ScoreTable, { PesertaData, RambahanData } from "./components/ScoreTable";
import TabContainer from "./components/TabContainer";
import CategorySwitcher from "./components/CategorySwitcher";
import EventTimeline from "./components/EventTimeline";
import SponsorMarquee, { SponsorItem } from "./components/SponsorMarquee";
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
import { resolveEventSlug } from "@/lib/eventResolver";

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};
type TabKey = "daftarpeserta" | "kualifikasi" | "eliminasi" | "aduan";

export default async function Home({ searchParams }: Props) {
  const params = await searchParams;
  const reqHeaders = await headers();
  const host = reqHeaders.get("host") || "";
  const queryEvent = (params.event as string) || (params.eventSlug as string);
  const currentEventSlug = resolveEventSlug(host, queryEvent);

  let currentEventName = "";
  let currentEventDate = "";
  let currentEventLocation = "";
  let headerConfig: ViewerHeaderConfig | undefined = undefined;
  let eventSponsors: SponsorItem[] = [];

  const kategoriParam = params.kategori as string | undefined;
  let kategoriAktif = kategoriParam || "u9-putra";
  let showKualifikasi = true;
  let tabAktif = (params.tab as TabKey) || undefined;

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
    const eventQuery = currentEventSlug ? `?event=${encodeURIComponent(currentEventSlug)}` : "";
    const res = await fetch(`${API_URL}/scores/viewer/${kategoriAktif}${eventQuery}`, {
      next: { revalidate: 0 },
    });

    if (res.ok) {
      const data = await res.json();
      if (data.categories && data.categories.length > 0) {
        dynamicCategories = data.categories;
        // Jika parameter kategori tidak ditentukan dan ada defaultCategory dari event config
        if (!kategoriParam) {
          const cfgDefault = data.event?.config?.defaultCategory;
          if (cfgDefault && data.categories.some((c: any) => c.slug === cfgDefault)) {
            kategoriAktif = cfgDefault;
          } else {
            kategoriAktif = data.categories[0].slug;
          }
        }
      }

      if (data.event) {
        currentEventName = data.event.name || "";
        currentEventLocation = data.event.venue || "";
        if (data.event.dateStart) {
          currentEventDate = data.event.dateStart;
        }

        const evConfig = data.event.config || {};
        headerConfig = evConfig.viewerHeader;
        eventSponsors = evConfig.sponsors || [];
      }

      if (data.category) {
        showKualifikasi = Boolean(data.category.showKualifikasi);
        showEliminasi = Boolean(data.category.showEliminasi);
        showAduan = Boolean(data.category.showAduan);
      }

      if (data.parsedPesertaData) parsedPesertaData = data.parsedPesertaData;
      if (data.parsedPendaftarData) parsedPendaftarData = data.parsedPendaftarData;
      if (data.parsedEliminasiData) parsedEliminasiData = data.parsedEliminasiData;
      if (data.parsedAduanData) parsedAduanData = data.parsedAduanData;
    }
  } catch (err) {
    console.error("Gagal mengambil skor dari API Sangsakala:", err);
  }

  const activeCatObj = dynamicCategories.find((c) => c.slug === kategoriAktif);
  const currentCategoryName = activeCatObj ? activeCatObj.name : kategoriAktif.toUpperCase();

  return (
    <div className="min-h-screen pb-16 bg-slate-100 dark:bg-[#07090E] text-slate-900 dark:text-slate-100 font-sans relative overflow-hidden transition-colors duration-200">
      {/* ── TACTICAL AMBIENT GRID & WATERMARK ── */}
      <div className="fixed inset-0 pointer-events-none z-0">
        {/* Subtle dot matrix */}
        <div
          className="absolute inset-0 opacity-[0.03] dark:opacity-[0.06]"
          style={{
            backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        {/* Ambient Corner Accents */}
        <div className="absolute top-[-20%] left-[-10%] w-[40%] h-[40%] bg-[#FF4655] opacity-[0.04] blur-[120px] rounded-full" />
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

      {/* ── TACTICAL HUD HEADER (100% Dynamic) ── */}
      <TacticalViewerHeader
        currentCategoryName={currentCategoryName}
        currentEventName={currentEventName}
        currentEventDate={currentEventDate}
        currentEventLocation={currentEventLocation}
        headerConfig={headerConfig}
      />

      {/* ── MAIN CONTENT CONTAINER ── */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {/* SPONSOR (100% Dinamis dari event.config.sponsors) */}
        <SponsorMarquee sponsors={eventSponsors} />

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

      <LiveScoreSocket activeKategori={kategoriAktif} eventSlug={currentEventSlug} />
    </div>
  );
}
