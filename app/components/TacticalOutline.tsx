import React from "react";

interface TacticalOutlineProps {
  variant?: "btn" | "card" | "chamfer" | "chip";
  className?: string;
  zIndex?: string;
}

export function TacticalOutline({
  variant = "btn",
  className = "text-white/15",
  zIndex = "z-20",
}: TacticalOutlineProps) {
  if (variant === "card") {
    // Top-Right 24px chamfer cut (matches .clip-chamfer-card)
    return (
      <div className={`absolute inset-0 pointer-events-none ${zIndex} ${className}`}>
        {/* Top Edge (overlaps 1px into chamfer) */}
        <div className="absolute top-0 left-0 right-[23px] h-[1.5px] bg-current transition-colors duration-200" />
        {/* Diagonal Chamfer Cut (Top-Right 24px) */}
        <svg viewBox="0 0 24 24" className="w-6 h-6 absolute top-0 right-0 overflow-visible pointer-events-none">
          <line
            x1="-0.5"
            y1="-0.5"
            x2="24.5"
            y2="24.5"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="square"
            className="transition-colors duration-200"
          />
        </svg>
        {/* Right Edge (starts 1px before chamfer ends, extends 1px past bottom to prevent corner gap) */}
        <div className="absolute top-[23px] right-0 bottom-[-1px] w-[1.5px] bg-current transition-colors duration-200" />
        {/* Bottom Edge (extends 1px past right edge to close bottom-right corner completely) */}
        <div className="absolute bottom-0 left-0 right-[-1px] h-[1.5px] bg-current transition-colors duration-200" />
        {/* Left Edge (overlaps top and bottom corners) */}
        <div className="absolute top-0 left-0 bottom-0 w-[1.5px] bg-current transition-colors duration-200" />
      </div>
    );
  }

  if (variant === "chamfer") {
    // Top-Right 14px + Bottom-Left 14px chamfer cut (matches .clip-chamfer)
    return (
      <div className={`absolute inset-0 pointer-events-none ${zIndex} ${className}`}>
        {/* Top Edge */}
        <div className="absolute top-0 left-0 right-[13px] h-[1.5px] bg-current transition-colors duration-200" />
        {/* Top-Right Diagonal Chamfer Cut (14px) */}
        <svg viewBox="0 0 14 14" className="w-3.5 h-3.5 absolute top-0 right-0 overflow-visible pointer-events-none">
          <line
            x1="-0.5"
            y1="-0.5"
            x2="14.5"
            y2="14.5"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="square"
            className="transition-colors duration-200"
          />
        </svg>
        {/* Right Edge */}
        <div className="absolute top-[13px] right-0 bottom-[-1px] w-[1.5px] bg-current transition-colors duration-200" />
        {/* Bottom Edge */}
        <div className="absolute bottom-0 left-[13px] right-[-1px] h-[1.5px] bg-current transition-colors duration-200" />
        {/* Bottom-Left Diagonal Chamfer Cut (14px) */}
        <svg viewBox="0 0 14 14" className="w-3.5 h-3.5 absolute bottom-0 left-0 overflow-visible pointer-events-none">
          <line
            x1="-0.5"
            y1="14.5"
            x2="14.5"
            y2="-0.5"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="square"
            className="transition-colors duration-200"
          />
        </svg>
        {/* Left Edge */}
        <div className="absolute top-0 left-0 bottom-[13px] w-[1.5px] bg-current transition-colors duration-200" />
      </div>
    );
  }

  if (variant === "chip") {
    // Bottom-Right 8px chamfer cut (matches .clip-chamfer-chip)
    return (
      <div className={`absolute inset-0 pointer-events-none ${zIndex} ${className}`}>
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-current transition-colors duration-200" />
        <div className="absolute top-0 left-0 bottom-0 w-[1px] bg-current transition-colors duration-200" />
        <div className="absolute top-0 right-0 bottom-[7px] w-[1px] bg-current transition-colors duration-200" />
        <div className="absolute bottom-0 left-0 right-[7px] h-[1px] bg-current transition-colors duration-200" />
        <svg viewBox="0 0 8 8" className="w-2 h-2 absolute bottom-0 right-0 overflow-visible pointer-events-none">
          <line
            x1="-0.5"
            y1="8.5"
            x2="8.5"
            y2="-0.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="square"
            className="transition-colors duration-200"
          />
        </svg>
      </div>
    );
  }

  // Default: variant === "btn" -> Bottom-Right 12px chamfer cut (matches .clip-chamfer-btn)
  return (
    <div className={`absolute inset-0 pointer-events-none ${zIndex} ${className}`}>
      {/* Top Edge */}
      <div className="absolute top-0 left-0 right-0 h-[1.2px] bg-current transition-colors duration-200" />
      {/* Left Edge */}
      <div className="absolute top-0 left-0 bottom-0 w-[1.2px] bg-current transition-colors duration-200" />
      {/* Right Edge (up to 11px from bottom to overlap with diagonal) */}
      <div className="absolute top-0 right-0 bottom-[11px] w-[1.2px] bg-current transition-colors duration-200" />
      {/* Bottom Edge (up to 11px from right to overlap with diagonal) */}
      <div className="absolute bottom-0 left-0 right-[11px] h-[1.2px] bg-current transition-colors duration-200" />
      {/* Diagonal Chamfer Cut (Bottom-Right 12px) */}
      <svg viewBox="0 0 12 12" className="w-3 h-3 absolute bottom-0 right-0 overflow-visible pointer-events-none">
        <line
          x1="-0.5"
          y1="12.5"
          x2="12.5"
          y2="-0.5"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="square"
          className="transition-colors duration-200"
        />
      </svg>
    </div>
  );
}
