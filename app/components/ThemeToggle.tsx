"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon } from "lucide-react";
import { TacticalOutline } from "./TacticalOutline";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <button
        type="button"
        aria-label="Toggle theme"
        className={`group relative inline-flex items-center justify-center p-2 text-xs font-mono clip-chamfer-btn bg-black/5 dark:bg-white/5 border border-slate-300 dark:border-white/10 ${className}`}
      >
        <span className="w-3.5 h-3.5 block opacity-0" />
      </button>
    );
  }

  // 2 Mode saja: Light atau Dark (default otomatis mendeteksi preferensi device pengguna)
  const isDark = resolvedTheme === "dark";

  const handleToggle = () => {
    setTheme(isDark ? "light" : "dark");
  };

  const currentLabel = isDark ? "Mode Gelap" : "Mode Terang";
  const nextActionLabel = isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap";

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={nextActionLabel}
      title={`${currentLabel} (Klik: ${nextActionLabel})`}
      className={`group relative inline-flex items-center justify-center p-2 text-xs font-mono font-bold uppercase transition-all duration-200 cursor-pointer clip-chamfer-btn bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 hover:text-slate-900 dark:text-white/80 dark:hover:text-white border border-slate-300 dark:border-white/10 active:scale-95 ${className}`}
    >
      <TacticalOutline
        variant="btn"
        className="text-slate-400 dark:text-white/15 group-hover:text-[#FF4655]/50"
      />
      <span className="relative z-10 flex items-center justify-center">
        {isDark ? (
          <Moon className="w-3.5 h-3.5 text-sky-400 transition-transform duration-300 group-hover:-rotate-12" />
        ) : (
          <Sun className="w-3.5 h-3.5 text-amber-500 transition-transform duration-300 group-hover:rotate-45" />
        )}
      </span>
    </button>
  );
}
export default ThemeToggle;
