"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { User, Users, ArrowRight, X, ShieldAlert, Sparkles } from "lucide-react";
import { TacticalOutline } from "./TacticalOutline";

interface ParticipantLookupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ParticipantLookupModal({
  isOpen,
  onClose,
}: ParticipantLookupModalProps) {
  const router = useRouter();
  const [accessId, setAccessId] = useState("");
  const [accessType, setAccessType] = useState<"peserta" | "kolektif">("peserta");
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = accessId.trim();
    if (!cleanId) {
      setError("Masukkan ID Peserta atau Order ID terlebih dahulu.");
      return;
    }

    // Auto detect if starts with ORD
    const effectiveType = cleanId.toUpperCase().startsWith("ORD") ? "kolektif" : accessType;

    if (effectiveType === "peserta") {
      router.push(`/dashboard?peserta=${encodeURIComponent(cleanId)}`);
    } else {
      router.push(`/dashboard?kolektif=${encodeURIComponent(cleanId)}`);
    }
    onClose();
  };

  const handleInputChange = (val: string) => {
    setAccessId(val);
    setError("");
    if (val.toUpperCase().startsWith("ORD")) {
      setAccessType("kolektif");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-[#0E131B] p-6 sm:p-8 clip-chamfer-card shadow-2xl text-[#ECE8E1]"
        onClick={(e) => e.stopPropagation()}
      >
        <TacticalOutline variant="card" className="text-white/20" zIndex="z-30" />

        {/* Top Header */}
        <div className="flex items-start justify-between border-b border-white/10 pb-4 mb-6">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-mono text-[#FF4655] tracking-widest uppercase mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF4655] animate-ping" />
              <span>// ATHLETE_ACCESS_TERMINAL</span>
            </div>
            <h3 className="font-display text-xl sm:text-2xl font-bold uppercase text-white tracking-wide">
              Buka Dashboard Peserta
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="group relative p-2 bg-white/5 hover:bg-[#FF4655] text-white/60 hover:text-white clip-chamfer-btn transition-colors cursor-pointer"
            title="Tutup"
          >
            <TacticalOutline variant="btn" className="text-white/15 group-hover:text-white/40" />
            <X className="w-4 h-4 relative z-10" />
          </button>
        </div>

        {/* Description */}
        <p className="text-xs text-white/60 font-sans leading-relaxed mb-6">
          Akses ringkasan data atlet, jadwal tembak, e-ticket pertandingan, dan unduh sertifikat resmi FESPATI.
        </p>

        {/* Type Selector Tabs */}
        <div className="grid grid-cols-2 gap-2 mb-6">
          <button
            type="button"
            onClick={() => setAccessType("peserta")}
            className={`group relative flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-mono font-bold uppercase tracking-wider clip-chamfer-btn transition-all cursor-pointer ${
              accessType === "peserta"
                ? "bg-[#FF4655] text-white shadow-md shadow-red-950/50"
                : "bg-white/5 text-white/60 hover:text-white hover:bg-white/10"
            }`}
          >
            <TacticalOutline
              variant="btn"
              className={accessType === "peserta" ? "text-white/40" : "text-white/15 group-hover:text-[#FF4655]/50"}
            />
            <User className="w-3.5 h-3.5 relative z-10" />
            <span className="relative z-10">Perorangan</span>
          </button>

          <button
            type="button"
            onClick={() => setAccessType("kolektif")}
            className={`group relative flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-mono font-bold uppercase tracking-wider clip-chamfer-btn transition-all cursor-pointer ${
              accessType === "kolektif"
                ? "bg-[#FF4655] text-white shadow-md shadow-red-950/50"
                : "bg-white/5 text-white/60 hover:text-white hover:bg-white/10"
            }`}
          >
            <TacticalOutline
              variant="btn"
              className={accessType === "kolektif" ? "text-white/40" : "text-white/15 group-hover:text-[#FF4655]/50"}
            />
            <Users className="w-3.5 h-3.5 relative z-10" />
            <span className="relative z-10">Kolektif Klub</span>
          </button>
        </div>

        {/* Form Input */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-mono text-white/70 uppercase tracking-wider mb-2">
              {accessType === "peserta" ? "ID Peserta (Contoh: P-001)" : "Order ID (Contoh: ORD-12345)"}
            </label>
            <div className="relative group">
              <TacticalOutline variant="btn" className="text-white/20 group-focus-within:text-[#FF4655]" />
              <input
                type="text"
                value={accessId}
                onChange={(e) => handleInputChange(e.target.value)}
                placeholder={accessType === "peserta" ? "Masukkan ID Peserta..." : "Masukkan Order ID..."}
                className="relative z-10 w-full bg-black/60 text-white font-mono text-sm px-4 py-3 outline-none clip-chamfer-btn transition-colors placeholder:text-white/25 uppercase"
                autoFocus
              />
            </div>
            {error && (
              <p className="mt-2 text-xs font-mono text-red-400 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>{error}</span>
              </p>
            )}
          </div>

          <div className="p-3 bg-white/5 border border-white/10 text-[11px] font-sans text-white/50 space-y-1">
            <p>💡 <span className="text-white/80 font-medium">Petunjuk:</span> ID Peserta dan Order ID tertera pada pesan konfirmasi WhatsApp dan invoice pendaftaran Anda.</p>
          </div>

          <button
            type="submit"
            className="group relative w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 bg-[#FF4655] hover:bg-[#e03444] text-white text-xs font-bold font-mono uppercase tracking-wider clip-chamfer-btn shadow-lg shadow-red-950/50 transition-all cursor-pointer"
          >
            <TacticalOutline variant="btn" className="text-white/30" />
            <span className="relative z-10">Buka Dashboard</span>
            <ArrowRight className="w-4 h-4 relative z-10" />
          </button>
        </form>
      </div>
    </div>
  );
}
