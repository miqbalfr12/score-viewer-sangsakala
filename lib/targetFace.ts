export type TargetFaceType =
  | "RING_6"
  | "RING_5"
  | "MEGA_MENDUNG"
  | "RING_PUTA"
  | "PUTA"
  | "BANDULAN"
  | "ZHAMBY";

export interface KeypadButton {
  label: string;
  value: string;
  className: string;
  title?: string;
}

export interface TieBreakerColumn {
  key: string;
  label: string;
  colorClass: string;
}

export function normalizeTargetFace(raw?: string | null): TargetFaceType {
  if (!raw) return "RING_6";
  const s = raw.toUpperCase().trim();
  if (s.includes("ZHAMBY") || s.includes("ZAMBI")) return "ZHAMBY";
  if (s.includes("BANDUL") || s.includes("BANDULAN")) return "BANDULAN";
  if (s.includes("PUTA") && s.includes("RING")) return "RING_PUTA";
  if (s.includes("PUTA")) return "PUTA";
  if (s.includes("MEGA") || s.includes("MENDUNG")) return "MEGA_MENDUNG";
  if (s.includes("5") || s.includes("RING_5")) return "RING_5";
  return "RING_6";
}

export function getKeypadButtons(targetFace: TargetFaceType = "RING_6"): KeypadButton[] {
  switch (targetFace) {
    case "RING_5":
      return [
        { label: "+", value: "+", className: "bg-red-600 hover:bg-red-500 text-white font-black text-xl", title: "Inner Ten (+ / X) bernilai 5 poin" },
        { label: "5", value: "5", className: "bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-lg" },
        { label: "4", value: "4", className: "bg-slate-800 hover:bg-slate-700 text-white font-bold text-base" },
        { label: "3", value: "3", className: "bg-slate-800 hover:bg-slate-700 text-white font-bold text-base" },
        { label: "2", value: "2", className: "bg-slate-800 hover:bg-slate-700 text-white font-bold text-base" },
        { label: "1", value: "1", className: "bg-slate-800 hover:bg-slate-700 text-white font-bold text-base" },
        { label: "M", value: "M", className: "bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-300 font-bold text-sm", title: "Miss (0 Poin)" },
        { label: "DEL", value: "DEL", className: "bg-slate-800 hover:bg-amber-950/60 text-amber-400 hover:text-amber-300 border border-slate-700 font-semibold text-xs", title: "Hapus panah aktif" },
      ];

    case "MEGA_MENDUNG":
      return [
        { label: "10", value: "10", className: "bg-amber-600 hover:bg-amber-500 text-white font-black text-lg", title: "Bullseye 10 Poin" },
        { label: "9", value: "9", className: "bg-amber-700 hover:bg-amber-600 text-white font-bold text-lg" },
        { label: "8", value: "8", className: "bg-red-600 hover:bg-red-500 text-white font-bold text-base" },
        { label: "7", value: "7", className: "bg-red-700 hover:bg-red-600 text-white font-bold text-base" },
        { label: "6", value: "6", className: "bg-blue-600 hover:bg-blue-500 text-white font-bold text-base" },
        { label: "5", value: "5", className: "bg-blue-700 hover:bg-blue-600 text-white font-bold text-base" },
        { label: "4", value: "4", className: "bg-slate-700 hover:bg-slate-600 text-white font-bold text-base" },
        { label: "3", value: "3", className: "bg-slate-700 hover:bg-slate-600 text-white font-bold text-base" },
        { label: "2", value: "2", className: "bg-slate-800 hover:bg-slate-700 text-white font-bold text-base" },
        { label: "1", value: "1", className: "bg-slate-800 hover:bg-slate-700 text-white font-bold text-base" },
        { label: "M", value: "M", className: "bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-300 font-bold text-sm", title: "Miss (0 Poin)" },
        { label: "DEL", value: "DEL", className: "bg-slate-800 hover:bg-amber-950/60 text-amber-400 hover:text-amber-300 border border-slate-700 font-semibold text-xs", title: "Hapus panah aktif" },
      ];

    case "RING_PUTA":
      return [
        { label: "2 Poin", value: "2", className: "bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xl py-3.5", title: "Ring Dalam 2 Poin" },
        { label: "1 Poin", value: "1", className: "bg-blue-600 hover:bg-blue-500 text-white font-bold text-xl py-3.5", title: "Ring Luar 1 Poin" },
        { label: "M (Miss)", value: "M", className: "bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-300 font-bold text-base py-3.5", title: "Miss (0 Poin)" },
        { label: "DEL", value: "DEL", className: "bg-slate-800 hover:bg-amber-950/60 text-amber-400 hover:text-amber-300 border border-slate-700 font-semibold text-sm py-3.5", title: "Hapus panah aktif" },
      ];

    case "BANDULAN":
      return [
        { label: "2 (Merah)", value: "2", className: "bg-red-600 hover:bg-red-500 text-white font-black text-xl py-3.5", title: "Bandul Merah 2 Poin" },
        { label: "1 (Putih)", value: "1", className: "bg-slate-100 hover:bg-white text-slate-900 font-black text-xl py-3.5", title: "Bandul Putih 1 Poin" },
        { label: "M (Miss)", value: "M", className: "bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-300 font-bold text-base py-3.5", title: "Meleset (0 Poin)" },
        { label: "DEL", value: "DEL", className: "bg-slate-800 hover:bg-amber-950/60 text-amber-400 hover:text-amber-300 border border-slate-700 font-semibold text-sm py-3.5", title: "Hapus panah aktif" },
      ];

    case "PUTA":
    case "ZHAMBY":
      return [
        { label: "1 (Kena)", value: "1", className: "bg-emerald-600 hover:bg-emerald-500 text-white font-black text-2xl py-4", title: "Kena Sasaran (1 Poin)" },
        { label: "M (Miss)", value: "M", className: "bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-300 font-bold text-lg py-4", title: "Miss (0 Poin)" },
        { label: "DEL", value: "DEL", className: "bg-slate-800 hover:bg-amber-950/60 text-amber-400 hover:text-amber-300 border border-slate-700 font-semibold text-sm py-4", title: "Hapus panah aktif" },
      ];

    case "RING_6":
    default:
      return [
        { label: "+", value: "+", className: "bg-amber-600 hover:bg-amber-500 active:bg-amber-700 text-slate-950 font-black text-xl border border-amber-400", title: "Inner Ten (+ / X) bernilai 6 poin" },
        { label: "6", value: "6", className: "bg-blue-600 hover:bg-blue-500 text-white font-bold text-lg" },
        { label: "5", value: "5", className: "bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-lg" },
        { label: "4", value: "4", className: "bg-slate-800 hover:bg-slate-700 text-white font-bold text-base" },
        { label: "3", value: "3", className: "bg-slate-800 hover:bg-slate-700 text-white font-bold text-base" },
        { label: "2", value: "2", className: "bg-slate-800 hover:bg-slate-700 text-white font-bold text-base" },
        { label: "1", value: "1", className: "bg-slate-800 hover:bg-slate-700 text-white font-bold text-base" },
        { label: "M", value: "M", className: "bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-300 font-bold text-sm", title: "Miss (0 Poin)" },
        { label: "DEL", value: "DEL", className: "bg-slate-800 hover:bg-amber-950/60 text-amber-400 hover:text-amber-300 border border-slate-700 font-semibold text-xs", title: "Hapus panah aktif" },
      ];
  }
}

export function isKeyAllowed(key: string, targetFace: TargetFaceType = "RING_6"): boolean {
  const k = key.toLowerCase();
  if (k === "backspace" || k === "delete" || k === "arrowleft" || k === "arrowright") return true;

  switch (targetFace) {
    case "RING_5":
      return ["1", "2", "3", "4", "5", "+", "x", "m", "0"].includes(k);
    case "MEGA_MENDUNG":
      return ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "m", "0"].includes(k);
    case "RING_PUTA":
    case "BANDULAN":
      return ["1", "2", "m", "0"].includes(k);
    case "PUTA":
    case "ZHAMBY":
      return ["1", "m", "0"].includes(k);
    case "RING_6":
    default:
      return ["1", "2", "3", "4", "5", "6", "+", "x", "m", "0"].includes(k);
  }
}

export function getTieBreakerColumns(targetFace: TargetFaceType = "RING_6"): TieBreakerColumn[] {
  switch (targetFace) {
    case "RING_5":
      return [
        { key: "total", label: "Total", colorClass: "text-white" },
        { key: "jmlPlus", label: "Jml (+)", colorClass: "text-red-400" },
        { key: "jml5", label: "Jml (5)", colorClass: "text-emerald-400" },
        { key: "jml4", label: "Jml (4)", colorClass: "text-blue-400" },
      ];
    case "MEGA_MENDUNG":
      return [
        { key: "total", label: "Total", colorClass: "text-white" },
        { key: "jml10", label: "Jml (10)", colorClass: "text-amber-400" },
        { key: "jml9", label: "Jml (9)", colorClass: "text-yellow-400" },
        { key: "jml8", label: "Jml (8)", colorClass: "text-red-400" },
      ];
    case "RING_PUTA":
      return [
        { key: "total", label: "Total", colorClass: "text-white" },
        { key: "jml2", label: "Jml (2)", colorClass: "text-emerald-400" },
        { key: "jml1", label: "Jml (1)", colorClass: "text-blue-400" },
      ];
    case "BANDULAN":
      return [
        { key: "total", label: "Total", colorClass: "text-white" },
        { key: "jml2", label: "Merah (2)", colorClass: "text-red-400" },
        { key: "jml1", label: "Putih (1)", colorClass: "text-slate-200" },
      ];
    case "PUTA":
    case "ZHAMBY":
      return [
        { key: "total", label: "Total", colorClass: "text-white" },
        { key: "jml1", label: "Kena (1)", colorClass: "text-emerald-400" },
      ];
    case "RING_6":
    default:
      return [
        { key: "total", label: "Total", colorClass: "text-white" },
        { key: "jmlPlus", label: "Jml (+)", colorClass: "text-red-400" },
        { key: "jml6", label: "Jml (6)", colorClass: "text-blue-400" },
        { key: "jml5", label: "Jml (5)", colorClass: "text-emerald-400" },
      ];
  }
}

export function calculateLocalScoresDynamic(arrows: string[], targetFace: TargetFaceType = "RING_6") {
  let total = 0;
  let jmlPlus = 0;
  let jml10 = 0;
  let jml9 = 0;
  let jml8 = 0;
  let jml7 = 0;
  let jml6 = 0;
  let jml5 = 0;
  let jml4 = 0;
  let jml3 = 0;
  let jml2 = 0;
  let jml1 = 0;

  for (const raw of arrows) {
    const s = (raw || "").trim().toUpperCase();
    if (!s || s === "M" || s === "0" || s === "-") continue;

    if (s === "+" || s === "X") {
      if (targetFace === "RING_5") {
        total += 5;
        jmlPlus++;
      } else {
        total += 6;
        jmlPlus++;
      }
      continue;
    }

    const val = parseInt(s, 10);
    if (isNaN(val) || val <= 0) continue;

    total += val;
    if (val === 10) jml10++;
    else if (val === 9) jml9++;
    else if (val === 8) jml8++;
    else if (val === 7) jml7++;
    else if (val === 6) jml6++;
    else if (val === 5) jml5++;
    else if (val === 4) jml4++;
    else if (val === 3) jml3++;
    else if (val === 2) jml2++;
    else if (val === 1) jml1++;
  }

  return {
    total,
    jmlPlus,
    jml10,
    jml9,
    jml8,
    jml7,
    jml6,
    jml5,
    jml4,
    jml3,
    jml2,
    jml1,
  };
}

export function getShootoffOptions(targetFace: TargetFaceType = "RING_6"): string[] {
  switch (targetFace) {
    case "RING_5":
      return ["0 (M)", "1", "2", "3", "4", "5", "+ (Center)"];
    case "MEGA_MENDUNG":
      return ["0 (M)", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"];
    case "RING_PUTA":
    case "BANDULAN":
      return ["0 (M)", "1", "2"];
    case "PUTA":
    case "ZHAMBY":
      return ["0 (M)", "1"];
    case "RING_6":
    default:
      return ["0 (M)", "1", "2", "3", "4", "5", "6", "+ (Center)"];
  }
}
