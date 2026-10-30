"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon } from "lucide-react";
import { TacticalOutline } from "./TacticalOutline";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, setTheme, resolvedTheme } = useTheme();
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

  const isDark = resolvedTheme === "dark";

  const handleToggle = () => {
    if (theme === "system") {
      setTheme(resolvedTheme === "dark" ? "light" : "dark");
    } else if (theme === "light") {
      setTheme("dark");
    } else {
      setTheme("system");
    }
  };

  const currentLabel =
    theme === "system"
      ? `Otomatis Perangkat (${resolvedTheme === "dark" ? "Gelap" : "Terang"})`
      : isDark
      ? "Mode Gelap"
      : "Mode Terang";

  const nextActionLabel =
    theme === "system"
      ? resolvedTheme === "dark"
        ? "Ubah ke Terang"
        : "Ubah ke Gelap"
      : theme === "light"
      ? "Ubah ke Gelap"
      : "Kembalikan ke Otomatis Perangkat";

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={`${currentLabel}. ${nextActionLabel}`}
      title={`${currentLabel} (Klik: ${nextActionLabel})`}
      className={`group relative inline-flex items-center justify-center p-2 text-xs font-mono font-bold uppercase transition-all duration-200 cursor-pointer clip-chamfer-btn bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 hover:text-slate-900 dark:text-white/80 dark:hover:text-white border border-slate-300 dark:border-white/10 active:scale-95 ${className}`}
    >
      <TacticalOutline
        variant="btn"
        className="text-slate-400 dark:text-white/15 group-hover:text-[#FF4655]/50"
      />
      <span className="relative z-10 flex items-center justify-center">
        {theme === "system" ? (
          <span className="relative flex items-center justify-center">
            {isDark ? (
              <Moon className="w-3.5 h-3.5 text-sky-400 transition-transform duration-300 group-hover:-rotate-12" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-amber-500 transition-transform duration-300 group-hover:rotate-45" />
            )}
            <span
              className="absolute -bottom-1 -right-1 w-1.5 h-1.5 rounded-full bg-emerald-500 ring-1 ring-slate-100 dark:ring-[#0B0E14]"
              title="Mengikuti pengaturan sistem perangkat"
            />
          </span>
        ) : isDark ? (
          <Moon className="w-3.5 h-3.5 text-sky-400 transition-transform duration-300 group-hover:-rotate-12" />
        ) : (
          <Sun className="w-3.5 h-3.5 text-amber-500 transition-transform duration-300 group-hover:rotate-45" />
        )}
      </span>
    </button>
  );
}
export default ThemeToggle;
