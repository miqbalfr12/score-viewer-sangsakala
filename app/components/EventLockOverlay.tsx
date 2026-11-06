"use client";

import { useEffect, useState, useCallback } from "react";
import { Lock, ShieldAlert, KeyRound, ArrowRight } from "lucide-react";

interface EventLockConfig {
  isLocked: boolean;
  message?: string;
  bypassKey?: string;
  eventName?: string;
  logoUrl?: string;
}

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp("(^|;\\s*)" + name + "=([^;]*)"));
  return match ? decodeURIComponent(match[2]) : null;
}

function setBypassCookie(slug: string, val: string) {
  if (typeof document === "undefined") return;
  const isProd = typeof window !== "undefined" && window.location.hostname.endsWith("sangsakala.com");
  const domainPart = isProd ? "; domain=.sangsakala.com" : "";
  const securePart = isProd ? "; Secure" : "";
  const maxAge = 60 * 60 * 24 * 7; // 7 days
  document.cookie = `event_bypass_${slug}=${encodeURIComponent(val)}; path=/; max-age=${maxAge}${domainPart}${securePart}; SameSite=Lax`;
}

export function EventLockOverlay() {
  const [lockConfig, setLockConfig] = useState<EventLockConfig | null>(null);
  const [isBypassed, setIsBypassed] = useState(false);
  const [eventSlug, setEventSlug] = useState<string>("");

  const checkEventLock = useCallback(async () => {
    try {
      let slug = "";
      if (typeof window !== "undefined") {
        const hostname = window.location.hostname;
        const parts = hostname.split(".");
        if (parts.length > 2 && !["www", "admin", "api", "score", "viewer"].includes(parts[0])) {
          slug = parts[0];
        } else {
          const searchParams = new URLSearchParams(window.location.search);
          slug = searchParams.get("event") || searchParams.get("eventSlug") || "";
        }
      }

      if (!slug) return;
      setEventSlug(slug);

      // 1. Cek Admin Shared Token Cookie
      const adminToken = getCookie("sangsakala_admin_token");
      if (adminToken) {
        setIsBypassed(true);
        return;
      }

      let apiBase = process.env.NEXT_PUBLIC_API_URL;
      if (!apiBase) {
        if (typeof window !== "undefined" && window.location.hostname.endsWith("sangsakala.com")) {
          apiBase = "https://api.sangsakala.com";
        } else {
          apiBase = "http://localhost:4000";
        }
      }

      const res = await fetch(`${apiBase}/events/public/${encodeURIComponent(slug)}`, {
        cache: "no-store",
      });

      if (!res.ok) return;
      const data = await res.json();
      if (data && data.success && data.event) {
        const ev = data.event;
        const lockInfo = ev.lock;

        if (lockInfo && lockInfo.isLocked) {
          const config: EventLockConfig = {
            isLocked: true,
            message: lockInfo.message || "Event ini masih dalam tahap persiapan (Draft) oleh panitia pelaksana.",
            bypassKey: lockInfo.bypassKey || `${slug}-preview`,
            eventName: ev.name || ev.title || slug.toUpperCase(),
            logoUrl: ev.viewerHeader?.logos?.[ev.viewerHeader.logos.length - 1]?.darkUrl || ev.viewerHeader?.logos?.[ev.viewerHeader.logos.length - 1]?.url,
          };
          setLockConfig(config);

          // 2. Cek URL Query Param: ?bypass=xxx
          let urlBypass: string | null = null;
          if (typeof window !== "undefined") {
            const searchParams = new URLSearchParams(window.location.search);
            urlBypass = searchParams.get("bypass");
          }

          if (urlBypass && urlBypass === config.bypassKey) {
            setBypassCookie(slug, urlBypass);
            setIsBypassed(true);
            return;
          }

          // 3. Cek Cookie Bypass yang sudah tersimpan sebelumnya
          const savedCookie = getCookie(`event_bypass_${slug}`);
          if (savedCookie && savedCookie === config.bypassKey) {
            setIsBypassed(true);
            return;
          }

          setIsBypassed(false);
        } else {
          setLockConfig(null);
          setIsBypassed(true);
        }
      }
    } catch (err) {
      console.error("[EventLockOverlay] Error checking lock state:", err);
    }
  }, []);

  useEffect(() => {
    checkEventLock();
  }, [checkEventLock]);

  // Jika tidak terkunci atau sudah dibypass -> tidak merender apapun
  if (!lockConfig || !lockConfig.isLocked || isBypassed) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[9999] bg-[#080B10] text-[#ECE8E1] flex flex-col items-center justify-center p-4 sm:p-6 select-none overflow-y-auto">
      {/* Background Tactical Grid & Ambient Glow */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:36px_36px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-red-500/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Main Lock Card */}
      <div className="relative z-10 w-full max-w-lg bg-[#0E131B]/95 border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl text-center flex flex-col items-center">
        {/* Top Corner Crosshairs */}
        <div className="absolute top-3 left-3 text-red-500/60 font-mono text-xs">+</div>
        <div className="absolute top-3 right-3 text-red-500/60 font-mono text-xs">+</div>
        <div className="absolute bottom-3 left-3 text-red-500/60 font-mono text-xs">+</div>
        <div className="absolute bottom-3 right-3 text-red-500/60 font-mono text-xs">+</div>

        {/* Logo Event (jika ada) */}
        {lockConfig.logoUrl ? (
          <div className="mb-5 relative w-24 h-24 flex items-center justify-center">
            <img
              src={lockConfig.logoUrl}
              alt={lockConfig.eventName || "Event Logo"}
              className="max-w-full max-h-full object-contain filter drop-shadow-[0_0_15px_rgba(255,70,85,0.3)]"
            />
          </div>
        ) : (
          <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500 mb-5 shadow-lg shadow-red-950/40">
            <Lock className="w-8 h-8 animate-pulse" />
          </div>
        )}

        {/* Status Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 font-mono text-[11px] font-bold tracking-widest uppercase mb-3">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
          <span>// EVENT_UNDER_PREPARATION</span>
        </div>

        {/* Title */}
        <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight text-white mb-2 leading-tight">
          {lockConfig.eventName}
        </h1>

        {/* Locked Sub-tag */}
        <div className="text-xs font-mono text-slate-400 uppercase tracking-widest mb-4">
          STATUS: <span className="text-amber-400 font-bold">DRAFT / TERKUNCI</span>
        </div>

        {/* Custom Message Container */}
        <div className="w-full bg-black/40 border border-white/5 rounded-xl p-4 text-xs sm:text-sm text-slate-300 leading-relaxed font-sans text-center mb-6">
          {lockConfig.message}
        </div>

        {/* Footer info */}
        <div className="flex flex-col items-center gap-3 w-full pt-4 border-t border-white/10 text-xs font-mono text-slate-400">
          <div className="flex items-center gap-2 text-slate-400 text-[11px]">
            <KeyRound className="w-3.5 h-3.5 text-slate-400" />
            <span>Akses preview khusus panitia via tautan berparameter resmi.</span>
          </div>
          <a
            href="https://sangsakala.com"
            className="inline-flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 transition-colors uppercase tracking-wider font-bold mt-1"
          >
            <span>Kembali ke Sangsakala.com</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
