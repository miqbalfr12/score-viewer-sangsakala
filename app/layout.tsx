import type {Metadata} from "next";
import {Geist, Geist_Mono} from "next/font/google";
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

export const metadata: Metadata = {
 metadataBase: new URL(
  "https://indonesia-horsebow-competition-2026.sangsakala.com",
 ),

 title: "Indonesia Horsebow Competition 2026",
 description:
  "Papan skor real-time untuk kejuaraan Garut Scoring Horsebow - 15 Agustus 2026 di SOR Raa Adiwijaya.",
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

export default function RootLayout({children}: {children: React.ReactNode}) {
 return (
  <html
   lang="en"
   suppressHydrationWarning
   className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
   <body
    suppressHydrationWarning
    className="min-h-full flex flex-col">
    {children}
    <MaintenanceOverlay />
    <Toaster position="top-center" richColors />
   </body>
  </html>
 );
}
