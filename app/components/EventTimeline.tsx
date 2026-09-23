"use client";

import React, {useEffect, useState} from "react";

interface TimelineItem {
 no: string;
 judul: string;
 tanggalMulai: string;
 tanggalSelesai: string;
 link: string;
 ikon: string;
 status: string;
 tampilDi: string;
}

const ITEMS_PER_ROW = 4;

function TimelineCard({item}: {item: TimelineItem}) {
 const isDone = item.status === "selesai";
 const isActive = item.status === "berlangsung";

 // Gunakan Hex Color statis untuk mencegah bug Tailwind Purge yang membuang warna
 const circleBg = isActive ? '#fefce8' : isDone ? '#f0fdf4' : '#f9fafb';
 const circleBorder = isActive ? '#facc15' : isDone ? '#4ade80' : '#e5e7eb';
 const titleColor = isActive ? '#a16207' : isDone ? '#15803d' : '#374151';
 const badgeBg = isDone ? '#22c55e' : isActive ? '#eab308' : '#9ca3af';

 return (
  <div className="relative flex flex-col items-center gap-1 w-full z-10 pb-2">
   {/* Icon Wrapper - Strictly sized to bind the absolute badge */}
   <div className="relative z-10 mt-2 shrink-0 w-12 h-12 sm:w-14 sm:h-14">
    <div
     className={`w-full h-full rounded-full flex items-center justify-center text-xl sm:text-2xl shadow-sm border-2 transition-all ${isActive ? 'ring-2 ring-yellow-300 ring-offset-1' : ''}`}
     style={{backgroundColor: circleBg, borderColor: circleBorder}}>
     <span>{item.ikon}</span>
    </div>

    {/* Circular Overlapping Badge - Fixed bottom right */}
    <div
     className="absolute w-5 h-5 rounded-full border-2 border-white flex items-center justify-center shadow-sm z-20 text-white"
     style={{
      bottom: 0,
      right: 0,
      transform: "translate(10%, 10%)",
      backgroundColor: badgeBg,
     }}>
     {isDone ? (
      <svg
       className="w-3 h-3"
       fill="none"
       viewBox="0 0 24 24"
       stroke="currentColor"
       strokeWidth={4}>
       <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5 13l4 4L19 7"
       />
      </svg>
     ) : isActive ? (
      <svg
       className="w-3 h-3 animate-spin"
       fill="none"
       viewBox="0 0 24 24"
       stroke="currentColor"
       strokeWidth={3}>
       <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
       />
      </svg>
     ) : (
      <svg
       className="w-3 h-3"
       fill="none"
       viewBox="0 0 24 24"
       stroke="currentColor"
       strokeWidth={3}>
       <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
       />
      </svg>
     )}
    </div>
   </div>

   <p
    className="text-center text-xs sm:text-sm font-bold leading-tight mt-1 px-1"
    style={{color: titleColor}}>
    {item.judul}
   </p>

   {(item.tanggalMulai || item.tanggalSelesai) && (
    <p className="text-[10px] text-gray-500 font-medium text-center leading-snug px-1">
     {item.tanggalMulai}
     {item.tanggalSelesai && item.tanggalSelesai !== item.tanggalMulai
      ? ` s/d ${item.tanggalSelesai}`
      : ""}
    </p>
   )}

   {item.link && (
    <a
     href={item.link}
     target="_blank"
     rel="noreferrer"
     className="mt-1 text-[10px] px-2 py-0.5 rounded border border-blue-300 text-blue-600 hover:bg-blue-50 transition-colors font-medium">
     Selengkapnya
    </a>
   )}
  </div>
 );
}

export default function EventTimeline({ title }: { title?: string }) {
 const [items, setItems] = useState<TimelineItem[]>([]);
 const [loading, setLoading] = useState(true);
 const [eventTitle, setEventTitle] = useState(title || "");

 useEffect(() => {
  if (!title && typeof window !== "undefined") {
   const host = window.location.hostname.toLowerCase();
   if (host.includes("selekcab") || host.includes("scoring-day")) {
    setEventTitle("SCORING DAY & SELEKCAB FESPATI GARUT 2026");
   } else {
    setEventTitle("INDONESIA HORSEBOW COMPETITION 2026");
   }
  } else if (title) {
   setEventTitle(title);
  }
 }, [title]);

 useEffect(() => {
  // Normal fetch call to respect revalidate caching
  fetch("/api/timeline?tampil=livescore")
   .then((r) => r.json())
   .then((result) => {
    if (result.success) setItems(result.data || []);
    setLoading(false);
   });
 }, []);

 if (loading) return <div className="text-center py-4">Memuat timeline...</div>;
 if (!items.length) return null;

 const rows: TimelineItem[][] = [];
 for (let i = 0; i < items.length; i += ITEMS_PER_ROW) {
  rows.push(items.slice(i, i + ITEMS_PER_ROW));
 }

 return (
  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6 mb-6">
   <h2 className="text-xs sm:text-sm font-black text-gray-400 mb-6 uppercase tracking-wider flex items-center gap-2">
    <span>📅</span> RANGKAIAN ACARA {eventTitle.toUpperCase()}
   </h2>

   <div className="flex flex-col w-full relative">
    {rows.map((row, rowIndex) => {
     const displayRow = row; // Always read left-to-right 1,2,3,4
     const isLastRow = rowIndex === rows.length - 1;

     return (
      <div
       key={rowIndex}
       className="flex flex-col w-full">
       {/* Main Row Container */}
       <div className="relative w-full">
        {/* Horizontal Arrows Overlay (Mathematically perfect alignment) */}
        <svg
         className="absolute top-0 left-0 w-full h-full pointer-events-none z-0"
         style={{overflow: "visible"}}>
         {displayRow.map((item, i) => {
          if (i === displayRow.length - 1) return null;
          const isDone = item.status === "selesai";
          const strokeColor = isDone ? "#22c55e" : "#e5e7eb"; // green-500 or gray-200
          const cx1 = i * 25 + 12.5;
          const cx2 = (i + 1) * 25 + 12.5;
          // Y = 34px exactly crosses the middle of the circle (8px mt + 24px/28px radius)
          return (
           <g key={`arrow-${i}`}>
            <line
             x1={`calc(${cx1}% + 32px)`}
             y1="34px"
             x2={`calc(${cx2}% - 32px)`}
             y2="34px"
             stroke={strokeColor}
             strokeWidth="2"
            />
            <path
             d={`M calc(${cx2}% - 32px - 5px) 30px L calc(${cx2}% - 32px) 34px L calc(${cx2}% - 32px - 5px) 38px`}
             fill="none"
             stroke={strokeColor}
             strokeWidth="2"
             strokeLinecap="round"
             strokeLinejoin="round"
            />
           </g>
          );
         })}
        </svg>

        {/* Items Grid */}
        <div className="grid grid-cols-4 gap-0 w-full relative z-10">
         {displayRow.map((item, i) => (
          <TimelineCard
           key={i}
           item={item}
          />
         ))}
        </div>
       </div>

       {/* Pure SVG Snake connector between rows */}
       {!isLastRow && (
        <div className="w-full h-8 my-1 relative">
         <svg
          className={`w-full h-full ${row[row.length - 1].status === "selesai" ? "text-green-500" : "text-gray-300"}`}
          style={{overflow: "visible"}}>
          <line
           x1={`${(displayRow.length - 1) * 25 + 12.5}%`}
           y1="0"
           x2={`${(displayRow.length - 1) * 25 + 12.5}%`}
           y2="50%"
           stroke="currentColor"
           strokeWidth="2"
          />
          <line
           x1={`${(displayRow.length - 1) * 25 + 12.5}%`}
           y1="50%"
           x2="12.5%"
           y2="50%"
           stroke="currentColor"
           strokeWidth="2"
          />
          <line
           x1="12.5%"
           y1="50%"
           x2="12.5%"
           y2="100%"
           stroke="currentColor"
           strokeWidth="2"
          />
          <svg
           x="12.5%"
           y="100%"
           width="12"
           height="12"
           style={{overflow: "visible"}}>
           <path
            d="M-4 -5 L0 0 L4 -5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
           />
          </svg>
         </svg>
        </div>
       )}
      </div>
     );
    })}
   </div>
  </div>
 );
}
