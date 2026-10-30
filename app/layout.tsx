import type {Metadata} from "next";
import {Inter, Montserrat, Oswald} from "next/font/google";
import {headers} from "next/headers";
import "./globals.css";
import { Toaster } from 'sonner';
import { MaintenanceOverlay } from "./components/MaintenanceOverlay";
import { ChunkErrorListener } from "./components/ChunkErrorListener";
import { ThemeProvider } from "./components/ThemeProvider";
import { PwaRegister } from "./components/PwaRegister";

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

export async function generateMetadata(): Promise<Metadata> {
 const reqHeaders = await headers();
 const host = reqHeaders.get("host") || "";
 const envSub = (process.env.NEXT_PUBLIC_EVENT_SUBDOMAIN || "").toLowerCase();
 const isSelekcab = host.toLowerCase().includes("selekcab") || host.toLowerCase().includes("scoring-day") || envSub.includes("selekcab") || envSub.includes("scoring-day");

 if (isSelekcab) {
  return {
   metadataBase: new URL("https://scoring-day-selekcab-garut-2026.sangsakala.com"),
   title: "Scoring Day & SELEKCAB FESPATI Garut 2026 - Live Score",
   description:
    "Papan skor real-time untuk Scoring Day & SELEKCAB FESPATI Garut 2026 - SOR Raa Adiwijaya, Garut.",
   icons: {
    icon: "/fespatigarut.png",
    shortcut: "/fespatigarut.png",
    apple: "/icons/apple-touch-icon.png",
   },
   manifest: "/manifest.json",
   appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "SELEKCAB Score",
   },
   openGraph: {
    title: "Scoring Day & SELEKCAB FESPATI Garut 2026 - Live Score",
    description: "Pantau skor dan peringkat peserta secara real-time di sini!",
    url: "/",
    siteName: "Scoring Day & SELEKCAB FESPATI Garut 2026",
    locale: "id_ID",
    type: "website",
   },
  };
 }

 return {
  metadataBase: new URL(
   "https://indonesia-horsebow-competition-2026.sangsakala.com",
  ),
  title: "Indonesia Horsebow Competition 2026",
  description:
   "Papan skor real-time untuk kejuaraan Garut Scoring Horsebow - 15 Agustus 2026 di SOR Raa Adiwijaya.",
  icons: {
   icon: "/favicon.ico",
   shortcut: "/favicon.ico",
   apple: "/icons/apple-touch-icon.png",
  },
  manifest: "/manifest.json",
  appleWebApp: {
   capable: true,
   statusBarStyle: "black-translucent",
   title: "Sangsakala Score",
  },
  openGraph: {
   title: "Indonesia Horsebow Competition 2026 - Live Score",
   description: "Pantau skor dan peringkat peserta secara real-time di sini!",
   url: "/",
   siteName: "Indonesia Horsebow Competition 2026",
   locale: "id_ID",
   type: "website",
  },
 };
}

export default async function RootLayout({children}: {children: React.ReactNode}) {
 const reqHeaders = await headers();
 const host = reqHeaders.get("host") || "";
 const envSub = (process.env.NEXT_PUBLIC_EVENT_SUBDOMAIN || "").toLowerCase();
 const isSelekcab = host.toLowerCase().includes("selekcab") || host.toLowerCase().includes("scoring-day") || envSub.includes("selekcab") || envSub.includes("scoring-day");
 const faviconHref = isSelekcab ? "/fespatigarut.png" : "/favicon.ico";

 return (
  <html
   lang="id"
   suppressHydrationWarning
   className={`${inter.variable} ${montserrat.variable} ${oswald.variable} h-full antialiased`}>
   <head>
    <link rel="icon" href={faviconHref} sizes="any" />
    <link rel="shortcut icon" href={faviconHref} />
    <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
    <link rel="manifest" href="/manifest.json" />
    <meta name="theme-color" content="#0f172a" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content={isSelekcab ? "SELEKCAB Score" : "Sangsakala Score"} />
   </head>
   <body
    suppressHydrationWarning
    className="min-h-screen flex flex-col font-sans bg-background text-foreground transition-colors duration-200 tactical-scrollbar">
    <ThemeProvider
     attribute="class"
     defaultTheme="system"
     enableSystem
     disableTransitionOnChange>
     {children}
     <MaintenanceOverlay />
     <ChunkErrorListener />
     <PwaRegister />
     <Toaster position="top-right" richColors />
    </ThemeProvider>
   </body>
  </html>
 );
}
