// 🏹 SANGSAKALA ECOSYSTEM
// Seluruh sistem telah 100% migrasi ke database PostgreSQL 16 & Server API (sangsakala-api).
// Ketergantungan pada Google Sheets telah pensiun permanen.

export const KUMPULAN_SHEET: Record<string, { nama: string; id: string }> = {};

export const DEFAULT_CATEGORIES = [
  { slug: "u9-pa", name: "Pelajar U-9 Putra" },
  { slug: "u9-pi", name: "Pelajar U-9 Putri" },
  { slug: "u12-pa", name: "Pelajar U-12 Putra" },
  { slug: "u12-pi", name: "Pelajar U-12 Putri" },
  { slug: "u15-pa", name: "Pelajar U-15 Putra" },
  { slug: "u15-pi", name: "Pelajar U-15 Putri" },
  { slug: "u18-pa", name: "Pelajar U-18 Putra" },
  { slug: "u18-pi", name: "Pelajar U-18 Putri" },
  { slug: "dewasa-pa", name: "Dewasa Putra" },
  { slug: "dewasa-pi", name: "Dewasa Putri" },
  { slug: "jemparing-pa", name: "Dewasa Jemparing Putra" },
  { slug: "jemparing-pi", name: "Dewasa Jemparing Putri" },
];
