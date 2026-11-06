import type { Metadata } from "next";
import { Inter, Montserrat, Oswald } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";
import { Toaster } from "sonner";
import { MaintenanceOverlay } from "./components/MaintenanceOverlay";
import { ChunkErrorListener } from "./components/ChunkErrorListener";
import { ThemeProvider } from "./components/ThemeProvider";
import { PwaRegister } from "./components/PwaRegister";
import { resolveEventSlug } from "@/lib/eventResolver";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
});

const oswald = Oswald({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

interface PublicEventMeta {
  title?: string;
  name?: string;
  slug?: string;
  description?: string;
  venue?: string;
  location?: string;
  faviconUrl?: string;
  viewerHeader?: {
    logos?: Array<{ url: string; lightUrl?: string; darkUrl?: string }>;
  };
}

async function getEventMetadata(slug: string): Promise<PublicEventMeta | null> {
  if (!slug) return null;
  const API_URL =
    process.env.INTERNAL_API_URL ||
    process.env.SANGSAKALA_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:4000";

  try {
    const res = await fetch(`${API_URL}/events/public/${encodeURIComponent(slug)}`, {
      next: { revalidate: 60 },
    });
    if (res.ok) {
      const data = await res.json();
      return (data.event as PublicEventMeta) || null;
    }
  } catch (err) {
    console.error(`[Metadata Resolver] Failed to fetch event meta for "${slug}":`, err);
  }
  return null;
}

export async function generateMetadata(): Promise<Metadata> {
  const reqHeaders = await headers();
  const host = (reqHeaders.get("x-forwarded-host") || reqHeaders.get("host") || "").toLowerCase();
  const envSub = (process.env.NEXT_PUBLIC_EVENT_SUBDOMAIN || "").toLowerCase();

  const detectedSlug = resolveEventSlug(host) || envSub;
  const event = await getEventMetadata(detectedSlug);

  const eventTitle = event?.title || event?.name || (detectedSlug ? detectedSlug.toUpperCase() : "Sangsakala Live Score");
  const pageTitle = `${eventTitle} - Live Score`;
  const description =
    event?.description?.trim() ||
    `Papan skor real-time untuk ${eventTitle}${event?.venue || event?.location ? ` - ${event?.venue || event?.location}` : ""}.`;

  // Tentukan Favicon dinamis:
  // 1. Dari event.faviconUrl
  // 2. Dari logo terakhir/pertama viewerHeader.logos
  // 3. Fallback default ke /favicon.ico
  let faviconHref = event?.faviconUrl || "";
  if (!faviconHref && event?.viewerHeader?.logos && event.viewerHeader.logos.length > 0) {
    const logos = event.viewerHeader.logos;
    faviconHref = logos[logos.length - 1]?.url || logos[0]?.url || "";
  }
  if (!faviconHref) {
    faviconHref = "/favicon.ico";
  }

  const baseOrigin = host
    ? (host.startsWith("http") ? host : `https://${host.split(":")[0]}`)
    : "https://score.sangsakala.com";

  return {
    metadataBase: new URL(baseOrigin),
    title: pageTitle,
    description,
    icons: {
      icon: faviconHref,
      shortcut: faviconHref,
      apple: "/icons/apple-touch-icon.png",
    },
    manifest: "/manifest.json",
    appleWebApp: {
      capable: true,
      statusBarStyle: "black-translucent",
      title: eventTitle,
    },
    openGraph: {
      title: pageTitle,
      description: "Pantau skor dan peringkat peserta secara real-time di sini!",
      url: "/",
      siteName: eventTitle,
      locale: "id_ID",
      type: "website",
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const reqHeaders = await headers();
  const host = (reqHeaders.get("x-forwarded-host") || reqHeaders.get("host") || "").toLowerCase();
  const envSub = (process.env.NEXT_PUBLIC_EVENT_SUBDOMAIN || "").toLowerCase();

  const detectedSlug = resolveEventSlug(host) || envSub;
  const event = await getEventMetadata(detectedSlug);

  let faviconHref = event?.faviconUrl || "";
  if (!faviconHref && event?.viewerHeader?.logos && event.viewerHeader.logos.length > 0) {
    const logos = event.viewerHeader.logos;
    faviconHref = logos[logos.length - 1]?.url || logos[0]?.url || "";
  }
  if (!faviconHref) {
    faviconHref = "/favicon.ico";
  }

  const appTitle = event?.title || event?.name || (detectedSlug ? detectedSlug.toUpperCase() : "Sangsakala Score");

  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${inter.variable} ${montserrat.variable} ${oswald.variable} h-full antialiased`}
    >
      <head>
        <link rel="icon" href={faviconHref} sizes="any" />
        <link rel="shortcut icon" href={faviconHref} />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#0f172a" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content={appTitle} />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-screen flex flex-col font-sans bg-background text-foreground transition-colors duration-200 tactical-scrollbar"
      >
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          <MaintenanceOverlay />
          <ChunkErrorListener />
          <PwaRegister />
          {children}
          <Toaster
            position="top-right"
            richColors
            closeButton
            theme="dark"
            toastOptions={{
              className: "font-sans text-xs border border-white/10 shadow-2xl backdrop-blur-md",
              style: {
                background: "rgba(11, 14, 20, 0.95)",
                color: "#F8FAFC",
              },
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
