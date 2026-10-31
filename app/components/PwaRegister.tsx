'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Download, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function PwaRegister() {
  const pathname = usePathname();
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  // Dynamic role configuration based on active pathname
  const getRoleConfig = () => {
    if (pathname?.startsWith('/absen')) {
      return {
        key: 'absen',
        tag: '// PWA // ABSEN_GATE',
        title: 'INSTALL ABSEN',
        subtitle: 'Akses instan pemindai QR & absensi peserta',
        icon: '/icons/absen/icon-192x192.png',
        accentColor: '#10B981',
        pulseBg: 'bg-[#10B981]',
        btnBg: 'bg-[#10B981] hover:bg-[#10B981]/90 shadow-[0_0_12px_rgba(16,185,129,0.35)]',
        topLine: 'from-[#10B981] via-emerald-400 to-transparent',
      };
    }
    if (pathname?.startsWith('/runner')) {
      return {
        key: 'runner',
        tag: '// PWA // RUNNER_LAPANGAN',
        title: 'INSTALL RUNNER',
        subtitle: 'Akses instan pengambilan skor & nomor bantalan',
        icon: '/icons/runner/icon-192x192.png',
        accentColor: '#F59E0B',
        pulseBg: 'bg-[#F59E0B]',
        btnBg: 'bg-[#F59E0B] hover:bg-[#F59E0B]/90 shadow-[0_0_12px_rgba(245,158,11,0.35)]',
        topLine: 'from-[#F59E0B] via-amber-400 to-transparent',
      };
    }
    if (pathname?.startsWith('/data-entry')) {
      return {
        key: 'data-entry',
        tag: '// PWA // DATA_ENTRY',
        title: 'INSTALL DATA ENTRY',
        subtitle: 'Akses instan entri & verifikasi skor panahan',
        icon: '/icons/data-entry/icon-192x192.png',
        accentColor: '#8B5CF6',
        pulseBg: 'bg-[#8B5CF6]',
        btnBg: 'bg-[#8B5CF6] hover:bg-[#8B5CF6]/90 shadow-[0_0_12px_rgba(139,92,246,0.35)]',
        topLine: 'from-[#8B5CF6] via-purple-400 to-transparent',
      };
    }
    if (pathname?.startsWith('/validasi-pembayaran')) {
      return {
        key: 'validasi-pembayaran',
        tag: '// PWA // VALIDASI_BAYAR',
        title: 'INSTALL VALIDASI',
        subtitle: 'Akses instan validasi pembayaran peserta',
        icon: '/icons/validasi-pembayaran/icon-192x192.png',
        accentColor: '#06B6D4',
        pulseBg: 'bg-[#06B6D4]',
        btnBg: 'bg-[#06B6D4] hover:bg-[#06B6D4]/90 shadow-[0_0_12px_rgba(6,182,212,0.35)]',
        topLine: 'from-[#06B6D4] via-cyan-400 to-transparent',
      };
    }
    return {
      key: 'score_viewer',
      tag: '// PWA // SCORE_VIEWER',
      title: 'INSTALL APLIKASI',
      subtitle: 'Pasang di layar utama untuk akses instan & layar penuh',
      icon: '/icons/icon-192x192.png',
      accentColor: '#FF4655',
      pulseBg: 'bg-[#FF4655]',
      btnBg: 'bg-[#FF4655] hover:bg-[#FF4655]/90 shadow-[0_0_12px_rgba(255,70,85,0.35)]',
      topLine: 'from-[#FF4655] via-amber-500 to-transparent',
    };
  };

  const role = getRoleConfig();

  useEffect(() => {
    // 1. Register Service Worker
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/sw.js', { scope: '/' })
          .then((reg) => {
            console.log('[PWA] Service Worker registered with scope:', reg.scope);
          })
          .catch((err) => {
            console.warn('[PWA] Service Worker registration failed:', err);
          });
      });
    }

    // 2. Detect if already running in standalone mode
    const checkStandalone = () => {
      const isStandaloneMode =
        window.matchMedia('(display-mode: standalone)').matches ||
        // @ts-expect-error - iOS Safari specific property
        Boolean(window.navigator.standalone);
      setIsStandalone(isStandaloneMode);
      return isStandaloneMode;
    };

    if (checkStandalone()) {
      return;
    }

    // 3. Check dismiss cooldown from localStorage (per role)
    const currentKey = pathname?.split('/')[1] || 'root';
    const dismissedUntil = localStorage.getItem(`sangsakala_pwa_dismissed_${currentKey}`);
    if (dismissedUntil && Number(dismissedUntil) > Date.now()) {
      return;
    }

    // 4. Capture BeforeInstallPrompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
      setIsVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // 5. Detect app installed event
    const handleAppInstalled = () => {
      setIsVisible(false);
      setInstallPrompt(null);
      console.log('[PWA] App successfully installed');
    };

    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [pathname]);

  const handleInstallClick = async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsVisible(false);
      }
      setInstallPrompt(null);
    } catch (err) {
      console.error('[PWA] Error launching install prompt:', err);
    }
  };

  const handleDismiss = () => {
    setIsVisible(false);
    const currentKey = pathname?.split('/')[1] || 'root';
    // Dismiss for 7 days
    localStorage.setItem(
      `sangsakala_pwa_dismissed_${currentKey}`,
      String(Date.now() + 7 * 24 * 60 * 60 * 1000)
    );
  };

  if (!isVisible || isStandalone) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm w-[calc(100vw-2rem)] sm:w-auto animate-in fade-in slide-in-from-bottom-4 duration-300 print:hidden">
      <div
        style={{ clipPath: 'polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 0 100%)' }}
        className="relative overflow-hidden p-3.5 bg-white/95 dark:bg-[#0B0E14]/95 border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white shadow-2xl backdrop-blur-md"
      >
        {/* Tactical decorative accent top line */}
        <div
          className={`absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r ${role.topLine} pointer-events-none`}
        />

        <div className="flex items-center gap-3">
          {/* Tactical Icon Box */}
          <div
            style={{ clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 0 100%)' }}
            className="w-10 h-10 shrink-0 border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-black/60 flex items-center justify-center p-1 shadow-inner"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={role.icon}
              alt="Sangsakala Icon"
              className="w-7 h-7 object-contain"
            />
          </div>

          {/* Tactical Text Info */}
          <div className="flex-1 min-w-0 pr-1 text-left">
            <div className="flex items-center gap-1.5 mb-0.5">
              <span className={`w-1.5 h-1.5 rounded-full ${role.pulseBg} animate-pulse`} />
              <p
                style={{ color: role.accentColor }}
                className="text-[9.5px] font-mono font-bold uppercase tracking-widest"
              >
                {role.tag}
              </p>
            </div>
            <p className="text-xs font-mono font-bold uppercase tracking-wider text-slate-900 dark:text-white truncate">
              {role.title}
            </p>
            <p className="text-[11px] font-mono text-slate-500 dark:text-white/60 truncate">
              {role.subtitle}
            </p>
          </div>

          {/* Tactical Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={handleInstallClick}
              style={{ clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)' }}
              className={`flex items-center gap-1.5 px-3 py-1.5 ${role.btnBg} active:scale-95 text-white font-mono font-bold text-xs uppercase tracking-wider transition-all cursor-pointer`}
              title="Install PWA"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Install</span>
            </button>
            <button
              onClick={handleDismiss}
              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 rounded transition-colors cursor-pointer"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
