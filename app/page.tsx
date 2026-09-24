import Link from "next/link";
import { headers } from "next/headers";
import FadeIn from "./components/FadeIn";
import LiveScoreSocket from "./components/LiveScoreSocket";
import { DEFAULT_CATEGORIES } from "@/lib/constants";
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
  const isSelekcab = host.toLowerCase().includes("selekcab") || host.toLowerCase().includes("scoring-day");
  const isIhc = host.toLowerCase().includes("indonesia-horsebow-competition") || host.toLowerCase().includes("ihc");

  const queryEvent = (params.event as string) || (params.eventSlug as string);
  const currentEventSlug = queryEvent || (isSelekcab ? "scoring-day-selekcab-garut-2026" : (isIhc ? "indonesia-horsebow-competition-2026" : ""));

  let currentEventName = isSelekcab ? "Scoring Day & SELEKCAB FESPATI Garut 2026" : (isIhc ? "Indonesia Horsebow Competition 2026" : "");
  let currentEventDate = isSelekcab ? "17 Oktober 2026" : (isIhc ? "19 September 2026" : "");
  let currentEventLocation = isSelekcab ? "SOR Raa Adiwidjaya, Kabupaten Garut" : (isIhc ? "Stadion Sepakbola Jayaraga, Kabupaten Garut" : "");

  const kategoriAktif = (params.kategori as string) || "u9-pa";
  let showKualifikasi = true;
  let tabAktif = (params.tab as TabKey) || undefined;

  const defaultCat = DEFAULT_CATEGORIES.find((c) => c.slug === kategoriAktif);
  let currentCategoryName = defaultCat ? defaultCat.name : kategoriAktif.toUpperCase();

  let parsedPesertaData: PesertaData[] = [];
  let parsedPendaftarData: PendaftarData[] = [];
  let parsedEliminasiData: PesertaData[] = [];
  let parsedAduanData: BracketData | null = null;
  let showEliminasi = false;
  let showAduan = false;

  const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";
  let dynamicCategories: Array<{ slug: string; name: string }> = DEFAULT_CATEGORIES;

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
        parsedPesertaData = json.parsedPesertaData || [];
        parsedEliminasiData = json.parsedEliminasiData || [];
        parsedAduanData = json.parsedAduanData || null;
        showKualifikasi = Boolean(json.category.showKualifikasi);
        showEliminasi = Boolean(json.category.showEliminasi);
        showAduan = Boolean(json.category.showAduan);

        if (Array.isArray(json.categories) && json.categories.length > 0) {
          dynamicCategories = json.categories.map((c: any) => ({ slug: c.slug, name: c.name }));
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
    tabAktif = showKualifikasi ? "kualifikasi" : "daftarpeserta";
  }

  return (
    <main className="font-sans min-h-screen bg-gray-100 pb-12">
      {/* HEADER */}
      <header className="bg-black text-white px-8 py-6 flex flex-col md:flex-row justify-between items-center gap-6 border-b-4 border-red-600">
        <div className="flex-1 text-center md:text-left">
          <h1 className="text-2xl md:text-3xl font-bold mb-2">
            {currentCategoryName} {currentEventName ? `- ${currentEventName}` : ""}
          </h1>
          {currentEventDate && <p className="text-sm md:text-base font-semibold">{currentEventDate}</p>}
          {currentEventLocation && (
            <p className="text-sm md:text-base">
              {currentEventLocation}
            </p>
          )}
        </div>

        {/* LOGO */}
        <div className="flex items-center gap-4">
          <img
            src="/kormi.png"
            alt="Logo KORMI"
            className="h-16 md:h-20 object-contain"
          />
          <img
            src="/fespatigarut.png"
            alt="Logo Fespati"
            className="h-16 md:h-20 object-contain"
          />
          {currentEventName && !currentEventName.toLowerCase().includes("selekcab") && !currentEventName.toLowerCase().includes("scoring day") && (
            <img
              src="/indonesia-horsebow-competition-2026.png"
              alt="Logo Indonesia Horsebow Competition 2026"
              className="h-20 md:h-24 object-contain"
            />
          )}
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 mt-6">
        {/* SPONSOR */}
        {!isSelekcab && <SponsorMarquee />}

        {/* TOMBOL KATEGORI & TABEL SCORE */}
        {(() => {
          const rightMostUnlockedTab = showAduan ? "aduan" : (showEliminasi ? "eliminasi" : (showKualifikasi ? "kualifikasi" : "daftarpeserta"));
          return (
            <>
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
              />
            </>
          );
        })()}
      </div>
      <LiveScoreSocket activeKategori={kategoriAktif} />
    </main>
  );
}
