"use client";

import { useEffect } from "react";
import { toast } from "sonner";

/**
 * ChunkErrorListener - Menangani kegagalan muat aset (ChunkLoadError)
 * ketika proses deploy menghasilkan build hash baru di VPS.
 * Menggantikan layar error putih dengan notifikasi halus & auto-refresh ke versi terbaru.
 */
export function ChunkErrorListener() {
  useEffect(() => {
    let isReloading = false;

    const triggerGracefulReload = (reason: string) => {
      if (isReloading) return;
      isReloading = true;

      console.warn(`[Sangsakala Resilience] Terdeteksi chunk mismatch (${reason}). Memperbarui halaman ke versi rilis terbaru...`);
      
      try {
        toast.info("Pembaruan Aplikasi Terdeteksi", {
          description: "Menyinkronkan data & aset terbaru dari server...",
          duration: 3500,
        });
      } catch (e) {
        // Fallback jika toast belum mount
      }

      setTimeout(() => {
        window.location.reload();
      }, 1200);
    };

    const handleError = (event: ErrorEvent) => {
      const message = event?.message || "";
      if (
        message.includes("Loading chunk") ||
        message.includes("Failed to fetch dynamically imported module") ||
        message.includes("Loading CSS chunk") ||
        message.includes("SyntaxError: Unexpected token '<'") // Sering terjadi jika request chunk mengembalikan halaman HTML 502/404
      ) {
        triggerGracefulReload("Script Chunk Error");
      }
    };

    const handleRejection = (event: PromiseRejectionEvent) => {
      const reason = event?.reason?.message || String(event?.reason || "");
      if (
        reason.includes("Loading chunk") ||
        reason.includes("Failed to fetch dynamically imported module") ||
        reason.includes("Loading CSS chunk") ||
        reason.includes("SyntaxError: Unexpected token '<'")
      ) {
        triggerGracefulReload("Promise Chunk Rejection");
      }
    };

    window.addEventListener("error", handleError);
    window.addEventListener("unhandledrejection", handleRejection);

    return () => {
      window.removeEventListener("error", handleError);
      window.removeEventListener("unhandledrejection", handleRejection);
    };
  }, []);

  return null;
}
