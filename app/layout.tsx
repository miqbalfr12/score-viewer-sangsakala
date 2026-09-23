import type {Metadata} from "next";
import {Geist, Geist_Mono} from "next/font/google";
import {headers} from "next/headers";
import "./globals.css";
import { Toaster } from 'sonner';
import { MaintenanceOverlay } from "./components/MaintenanceOverlay";

const geistSans = Geist({
 variable: "--font-geist-sans",
 subsets: ["latin"],
});

const geistMono = Geist_Mono({
 variable: "--font-geist-mono",
 subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
 const reqHeaders = await headers();
 const host = reqHeaders.get("host") || "";
 const isSelekcab = host.toLowerCase().includes("selekcab") || host.toLowerCase().includes("scoring-day");

 if (isSelekcab) {
  return {
   metadataBase: new URL("https://scoring-day-selekcab-garut-2026.sangsakala.com"),
   title: "Scoring Day & SELEKCAB FESPATI Garut 2026 - Live Score",
   description:
    "Papan skor real-time untuk Scoring Day & SELEKCAB FESPATI Garut 2026 - SOR Raa Adiwijaya, Garut.",
   icons: {
    icon: "/fespatigarut.png",
    shortcut: "/fespatigarut.png",
    apple: "/fespatigarut.png",
   },
   openGraph: {
    title: "Scoring Day & SELEKCAB FESPATI Garut 2026 - Live Score",
    description: "Pantau skor dan peringkat peserta secara real-time di sini!",
    url: "/",
    siteName: "Scoring Day & SELEKCAB FESPATI Garut 2026",
    images: [{ url: "/fespatigarut.png" }],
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
   apple: "/favicon.ico",
  },
  openGraph: {
   title: "Indonesia Horsebow Competition 2026 - Live Score",
   description: "Pantau skor dan peringkat peserta secara real-time di sini!",
   url: "/",
   siteName: "Indonesia Horsebow Competition 2026",
   images: [
    {
     url: "/opengraph-image.png",
     width: 1200,
     height: 630,
     alt: "Indonesia Horsebow Competition 2026 Preview",
    },
   ],
   locale: "id_ID",
   type: "website",
  },
 };
}

export default async function RootLayout({children}: {children: React.ReactNode}) {
 const reqHeaders = await headers();
 const host = reqHeaders.get("host") || "";
 const isSelekcab = host.toLowerCase().includes("selekcab") || host.toLowerCase().includes("scoring-day");
 const faviconHref = isSelekcab ? "/fespatigarut.png" : "/favicon.ico";

 return (
  <html
   lang="id"
   suppressHydrationWarning
   className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
   <head>
    <link rel="icon" href={faviconHref} sizes="any" />
    <link rel="shortcut icon" href={faviconHref} />
    <link rel="apple-touch-icon" href={faviconHref} />
   </head>
   <body
    suppressHydrationWarning
    className="min-h-full flex flex-col">
    {children}
    <MaintenanceOverlay />
    <Toaster position="top-right" richColors />
   </body>
  </html>
 );
}
