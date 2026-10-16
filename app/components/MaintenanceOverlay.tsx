"use client";

import { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import { Clock, RefreshCw, MessageCircle, ShieldAlert, Sparkles, ExternalLink } from "lucide-react";

interface MaintenanceConfig {
  enabled: boolean;
  message: string;
  estimatedEndTime: string;
  bypassKey: string;
}

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp("(^|;\\s*)" + name + "=([^;]*)"));
  return match ? decodeURIComponent(match[2]) : null;
}

function setBypassCookie(val: string) {
  if (typeof document === "undefined") return;
  const isProd = typeof window !== "undefined" && window.location.hostname.endsWith("sangsakala.com");
  const domainPart = isProd ? "; domain=.sangsakala.com" : "";
  const securePart = isProd ? "; Secure" : "";
  const maxAge = 60 * 60 * 24; // 24 hours
  document.cookie = `maintenance_bypass=${encodeURIComponent(val)}; path=/; max-age=${maxAge}${domainPart}${securePart}; SameSite=Lax`;
}

export function MaintenanceOverlay() {
  const [maintenance, setMaintenance] = useState<MaintenanceConfig | null>(null);
  const [isBypassed, setIsBypassed] = useState(false);
  const [bypassType, setBypassType] = useState<"admin" | "vip" | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [previewAsVisitor, setPreviewAsVisitor] = useState(false);

  const checkMaintenance = useCallback(async () => {
    try {
      let apiBase = process.env.NEXT_PUBLIC_API_URL;
      if (!apiBase) {
        if (typeof window !== "undefined" && window.location.hostname.endsWith("sangsakala.com")) {
          apiBase = "https://api.sangsakala.com";
        } else {
          apiBase = "http://localhost:4000";
        }
      }

      let eventSlug: string | null = null;
      if (typeof window !== "undefined") {
        const hostname = window.location.hostname;
        const parts = hostname.split(".");
        if (parts.length > 2 && parts[0] !== "www" && parts[0] !== "admin" && parts[0] !== "api") {
          eventSlug = parts[0];
        }
      }
      const queryParam = eventSlug ? `?eventSlug=${encodeURIComponent(eventSlug)}` : "";

      const res = await fetch(`${apiBase}/public/maintenance${queryParam}`, {
        cache: "no-store",
      });

      if (!res.ok) return;
      const data = await res.json();
      if (data && data.success && data.maintenance) {
        const config: MaintenanceConfig = data.maintenance;
        setMaintenance(config);

        // Check Bypass conditions
        // 1. Admin Shared Cookie
        const adminToken = getCookie("sangsakala_admin_token");
        if (adminToken) {
          setIsBypassed(true);
          setBypassType("admin");
          return;
        }

        // 2. URL Query Param: ?bypass=xxx
        let urlBypass: string | null = null;
        if (typeof window !== "undefined") {
          const searchParams = new URLSearchParams(window.location.search);
          urlBypass = searchParams.get("bypass");
        }

        if (urlBypass && urlBypass === config.bypassKey) {
          setBypassCookie(urlBypass);
          setIsBypassed(true);
          setBypassType("vip");
          return;
        }

        // 3. Saved VIP Bypass Cookie
        const savedBypass = getCookie("maintenance_bypass");
        if (savedBypass && savedBypass === config.bypassKey) {
          setIsBypassed(true);
          setBypassType("vip");
          return;
        }

        // Neither admin nor VIP bypass
        setIsBypassed(false);
        setBypassType(null);
      }
    } catch {
      console.warn("Maintenance check unreachable, allowing normal access");
    }
  }, []);

  useEffect(() => {
    checkMaintenance();

    // Re-check periodically every 30 seconds
    const interval = setInterval(checkMaintenance, 30000);
    return () => clearInterval(interval);
  }, [checkMaintenance]);

  // Lock body scroll and prevent keyboard dismissals when maintenance is active & not bypassed (or when previewing)
  useEffect(() => {
    const isLocked = maintenance?.enabled && (!isBypassed || previewAsVisitor);
    if (isLocked) {
      document.body.style.overflow = "hidden";
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          e.preventDefault();
          if (previewAsVisitor) {
            setPreviewAsVisitor(false);
          }
        }
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        document.body.style.overflow = "";
        window.removeEventListener("keydown", handleKeyDown);
      };
    } else {
      document.body.style.overflow = "";
    }
  }, [maintenance?.enabled, isBypassed, previewAsVisitor]);

  const handleManualRefresh = async () => {
    setIsChecking(true);
    await checkMaintenance();
    setTimeout(() => setIsChecking(false), 800);
  };

  // If maintenance is not enabled or not loaded yet, render nothing
  if (!maintenance || !maintenance.enabled) {
    return null;
  }

  // If maintenance is enabled AND user has bypass (Admin / VIP), show floating indicator
  if (isBypassed && !previewAsVisitor) {
    if (bypassType === "admin") {
      return (
        <div className="fixed bottom-4 right-4 z-[99999] pointer-events-auto">
          <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-slate-900/95 text-slate-200 border border-amber-500/50 shadow-2xl backdrop-blur-md text-xs font-medium animate-in fade-in slide-in-from-bottom-3 duration-300">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping shrink-0" />
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="flex flex-col text-left">
              <span className="font-semibold text-amber-300">Mode Maintenance AKTIF</span>
              <span className="text-[10px] text-slate-400">Anda melihat web via Bypass Admin</span>
            </div>
            <button
              type="button"
              onClick={() => setPreviewAsVisitor(true)}
              className="ml-2 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 text-[11px] font-semibold transition-all cursor-pointer"
            >
              Pratinjau Pengunjung
            </button>
            <a
              href={
                typeof window !== "undefined" && window.location.hostname.endsWith("sangsakala.com")
                  ? "https://admin.sangsakala.com/settings"
                  : "http://localhost:3005/settings"
              }
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-slate-400 hover:text-white underline flex items-center gap-0.5 ml-1"
            >
              Settings <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </div>
        </div>
      );
    }
    return null;
  }

  // Fullscreen Uncloseable Modal Overlay for standard visitors
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[99999] bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-4 sm:p-6 overflow-y-auto select-none"
    >
      <div className="relative w-full max-w-lg bg-slate-900/90 border border-amber-500/30 rounded-3xl p-6 sm:p-8 text-center shadow-2xl shadow-amber-500/5 my-auto">
        {previewAsVisitor && (
          <div className="mb-4 p-2.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs flex items-center justify-between gap-2">
            <span>👁️ <strong>Mode Pratinjau Pengunjung</strong> (Tampilan Publik Terkunci)</span>
            <button
              type="button"
              onClick={() => setPreviewAsVisitor(false)}
              className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 transition-all text-[11px] cursor-pointer"
            >
              Kembali ke Mode Admin
            </button>
          </div>
        )}
        {/* Glow ambient effect */}
        <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-64 h-32 bg-amber-500/10 blur-3xl rounded-full pointer-events-none" />

        {/* Badge */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold tracking-wider uppercase mb-5">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
          Pemeliharaan Sistem Sedang Berlangsung
        </div>

        {/* Style Heartbeat Animation */}
        <style dangerouslySetInnerHTML={{ __html: `
          @keyframes heartbeatSlow {
            0%, 100% { transform: scale(1); }
            14% { transform: scale(1.045); }
            28% { transform: scale(1); }
            42% { transform: scale(1.06); }
            70% { transform: scale(1); }
          }
          .animate-heartbeat-slow {
            animation: heartbeatSlow 3.2s ease-in-out infinite;
          }
        ` }} />

        {/* Heartbeat Construction Illustration */}
        <div className="relative w-48 h-48 sm:w-56 sm:h-56 mx-auto mb-4 group flex items-center justify-center">
          <div className="w-full h-full animate-heartbeat-slow origin-center">
            <Image
              src="/underContruction.svg"
              alt="Website Under Construction"
              width={260}
              height={260}
              priority
              className="w-full h-full object-contain drop-shadow-2xl"
            />
          </div>
        </div>

        {/* Headline */}
        <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight mb-2">
          Kami Sedang Mempersiapkan Sesuatu yang Luar Biasa!
        </h1>

        <p className="text-xs sm:text-sm text-slate-300 font-normal leading-relaxed mb-6">
          {maintenance.message ||
            "Kami sedang melakukan optimalisasi sistem dan persiapan data untuk Indonesia Horsebow Competition 2026 agar performa maksimal."}
        </p>

        {/* Estimated Completion Card */}
        {maintenance.estimatedEndTime && (
          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3.5 mb-6 flex items-center justify-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div className="text-left">
              <span className="block text-[11px] text-slate-400 font-medium leading-none">
                Perkiraan Selesai:
              </span>
              <span className="text-sm font-bold text-amber-300 tracking-wide">
                {maintenance.estimatedEndTime}
              </span>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <a
            href="https://wa.me/62895396161325?text=Halo%20Admin%20Sangsakala,%20saya%20ingin%20menanyakan%20status%20sistem%20Indonesia%20Horsebow%20Competition%202026."
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white text-xs font-semibold shadow-lg shadow-emerald-900/30 transition-all"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Hubungi Panitia / Helpdesk</span>
          </a>

          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={isChecking}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-98 text-slate-200 border border-slate-700 text-xs font-medium transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? "animate-spin text-amber-400" : "text-slate-400"}`} />
            <span>{isChecking ? "Memeriksa..." : "Cek Status"}</span>
          </button>
        </div>

        {/* Footer info */}
        <p className="text-[11px] text-slate-500 mt-6 leading-normal">
          Halaman ini akan otomatis menyegarkan status setiap 30 detik. Mohon menunggu dengan tenang.
        </p>
      </div>
    </div>
  );
}
