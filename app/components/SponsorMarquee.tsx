"use client";

import React from "react";

export interface SponsorItem {
  name?: string;
  logoUrl: string;
}

interface SponsorMarqueeProps {
  sponsors?: SponsorItem[];
}

export default function SponsorMarquee({ sponsors }: SponsorMarqueeProps) {
  // Jika event tidak memiliki sponsor atau array kosong, sembunyikan marquee sepenuhnya
  if (!sponsors || sponsors.length === 0) {
    return null;
  }

  return (
    <div className="w-full py-8 mb-6">
      <div className="text-center mb-6">
        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest">
          Supported By
        </h3>
      </div>

      {/* Marquee Container with fade effect */}
      <div className="relative flex overflow-hidden group [mask-image:linear-gradient(to_right,transparent_0%,black_20%,black_80%,transparent_100%)]">
        <div className="animate-marquee flex items-center gap-3 md:gap-8 whitespace-nowrap pl-6 md:pl-8 w-max hover:[animation-play-state:paused]">
          {[...sponsors, ...sponsors].map((item, i) => (
            <div
              key={`s-${i}`}
              className="w-24 md:w-32 lg:w-40 h-16 md:h-24 relative flex-shrink-0 flex items-center justify-center hover:scale-105 transition-transform duration-300"
            >
              <img
                src={item.logoUrl}
                alt={item.name || `Sponsor ${i}`}
                className="max-w-full max-h-full object-contain filter contrast-105"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
