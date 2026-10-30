# 🏹 ARCH: `score-viewer` — Dokumen Arsitektur Internal

> **Status**: Aktif (Living Document)  
> **Versi SemVer**: `v2.53.9`  
> **Tanggal Dibuat**: 25 September 2026  
> **Terakhir Diperbarui**: 21 Oktober 2026 (Gen-2 SSOT: Smart Auto-Focus, Batch Multi-Rambahan Input, Pencabutan Total allowRunnerManualRambahan, Event-Scoped Global State)  
> **Penulis Analisis**: Senior Frontend Developer (AI Agent)  
> **Scope**: HANYA `score-viewer`. Sub-project lain diabaikan penuh.  
> **Referensi Kode**: Seluruh analisis merujuk kode aktual yang dibaca dari filesystem.

---

## 📌 1. Gambaran Umum Service

`score-viewer` adalah **"Swiss Army Knife"** ekosistem Sangsakala — satu Next.js app yang melayani tiga segmen pengguna sekaligus dari domain yang sama:

| Segmen | Halaman | Pengguna |
|:---|:---|:---|
| **Publik** | `/` | Penonton, atlet, livestream projector |
| **Operasional Lapangan** | `/runner`, `/data-entry`, `/absen`, `/controller` | Petugas panitia saat hari H |
| **Validasi Admin** | `/validasi-pembayaran`, `/dashboard` | Bendahara, admin event |

Di VPS, folder fisik bernama **`score-viewer-ihc`** dengan upstream repository GitHub **`miqbalfr12/score-viewer-sangsakala`**. Berjalan di **port 3000** dan diakses via dua subdomain Nginx:
- `indonesia-horsebow-competition-2026.sangsakala.com`
- `scoring-day-selekcab-garut-2026.sangsakala.com`


### Stack Teknologi

| Komponen | Teknologi | Versi |
|:---|:---|:---|
| **Framework** | Next.js (App Router) | 16.3.1 |
| **Runtime** | React | 19.2.8 |
| **Language** | TypeScript | ^5 |
| **Styling** | Tailwind CSS v4 | ^4 |
| **Animasi** | Framer Motion | ^13.1.1 |
| **Realtime** | Socket.io Client | ^4.8.3 |
| **QR Scanner** | html5-qrcode | ^2.3.8 |
| **QR Generator** | qrcode | ^1.5.4 |
| **CSV Parsing** | PapaParse | ^5.6.0 |
| **PDF Export** | @react-pdf/renderer | ^4.6.1 |
| **Kriptografi** | crypto-js | ^4.2.0 |
| **Toast** | Sonner | ^2.0.8 |
| **State Management** | **React `useState` / `useRef` murni** |

---

## 🌐 2. Host Sensing — Mekanisme Multi-Turnamen

Ini adalah fitur paling krusial dari `score-viewer`. Satu codebase melayani **dua event berbeda** berdasarkan deteksi hostname HTTP request, tanpa perlu deployment terpisah.

### 2.1 Server-Side Host Sensing (`layout.tsx` + `app/page.tsx`)

Di komponen Server (`app/layout.tsx` dan `app/page.tsx`), Next.js membaca header `host` menggunakan `headers()` dari `next/headers`:

```typescript
// layout.tsx — Server Component
const reqHeaders = await headers();
const host = reqHeaders.get("host") || "";
const isSelekcab = host.toLowerCase().includes("selekcab") ||
                   host.toLowerCase().includes("scoring-day");
```

**Apa yang berubah berdasarkan host:**

| Aspek | `indonesia-horsebow-*` | `scoring-day-selekcab-*` |
|:---|:---|:---|
| **Favicon** | `/favicon.ico` | `/fespatigarut.png` |
| **OG Title** | "Indonesia Horsebow Competition 2026" | "Scoring Day & SELEKCAB FESPATI Garut 2026" |
| **Event Slug** | `indonesia-horsebow-competition-2026` | `scoring-day-selekcab-garut-2026` |
| **Tanggal Event** | `19 September 2026` | `17 Oktober 2026` |
| **Lokasi** | Stadion Sepakbola Jayaraga | SOR Raa Adiwidjaya, Garut |
| **Sponsor Marquee** | ✅ Tampil | ❌ Disembunyikan |
| **Logo header** | KORMI + Fespati + IHC logo | KORMI + Fespati saja |

### 2.2 Client-Side Host Sensing (`controller/page.tsx`)

Untuk komponen Client yang tidak bisa membaca header server, deteksi dilakukan via `window.location.hostname`:

```typescript
// controller/page.tsx — Client Component
useEffect(() => {
  if (typeof window !== "undefined") {
    const host = window.location.hostname.toLowerCase();
    if (host.includes("selekcab") || host.includes("scoring-day")) {
      setEventSlug("scoring-day-selekcab-garut-2026");
      setEventName("Scoring Day & SELEKCAB FESPATI Garut 2026");
    } else {
      setEventSlug("indonesia-horsebow-competition-2026");
      setEventName("Indonesia Horsebow Competition 2026");
    }
  }
}, []);
```

### 2.3 URL Query Param Override

Sebagai mekanisme ketiga, halaman utama (`app/page.tsx`) juga menerima event slug via query string:

```typescript
const queryEvent = (params.event as string) || (params.eventSlug as string);
const currentEventSlug = queryEvent || (isSelekcab ? "scoring-day-..." : (isIhc ? "indonesia-horsebow-..." : ""));
```

Ini memungkinkan QA/testing lintas event dari satu subdomain: `/?event=selekcab-event-slug`.

---

## 🗂️ 3. Struktur Folder & Tanggung Jawab

```
score-viewer/
├── .env.local                        # PIN, API URL, SOCKET URL, flags GAS/WABOT (disabled)
├── middleware.ts                     # (tidak ada) — tidak ada Next.js middleware
├── next.config.ts                    # Konfigurasi minimal
│
├── lib/                              # Root-level utilities
│   ├── constants.ts                  # KUMPULAN_SHEET (kosong-legacy), DEFAULT_CATEGORIES
│   ├── format.ts                     # formatKategori() — "u9-pa" → "U9 Putra"
│   ├── verify-crypto.ts              # [Crypto utility — helper verifikasi]
│   └── og-generator.tsx              # [OG Image generator helper]
│
├── app/                              # Next.js App Router
│   ├── globals.css                   # Tailwind CSS v4 directives
│   ├── layout.tsx                    # Root Layout: Host Sensing + MaintenanceOverlay + Toaster
│   ├── page.tsx                      # / → Live Scoreboard Publik (SERVER COMPONENT)
│   ├── opengraph-image.tsx           # OG Image dinamis
│   │
│   ├── lib/                          # App-level server utilities
│   │   └── auth.ts                   # verifyRole() — helper PIN verification untuk API routes
│   │
│   ├── components/                   # Shared UI Components
│   │   ├── TacticalViewerHeader.tsx  # 🛰️ Tactical HUD Header (live telemetry, return to Sangsakala, Dashboard Peserta trigger)
│   │   ├── ParticipantLookupModal.tsx# 🔍 Dialog pencarian ID Peserta / Order ID menuju /dashboard
│   │   ├── TacticalOutline.tsx       # 📐 SVG chamfer border renderer
│   │   ├── LiveScoreSocket.tsx       # 🔌 Socket.io client: debounce 300ms + router.refresh() + HUD sync toast
│   │   ├── ScoreTable.tsx            # 📊 Tabel klasemen FESPATI (Tactical dark theme + Framer Motion spring + tie-breaker canon)
│   │   ├── TabContainer.tsx          # 🗂️ Tactical Tab switcher: Daftar Peserta / Kualifikasi / Eliminasi / Aduan
│   │   ├── CategorySwitcher.tsx      # 🏷️ Tactical category buttons (URL param ?kategori=)
│   │   ├── TournamentBracket.tsx     # 🏆 Tactical dark bagan H2H eliminasi/aduan
│   │   ├── DaftarPesertaTable.tsx    # 📋 Tactical table daftar pendaftar (pra-skor)
│   │   ├── MaintenanceOverlay.tsx    # 🔧 Overlay maintenance mode (polling API + bypass cookie)
│   │   ├── EventTimeline.tsx         # 📅 Timeline jadwal event
│   │   ├── SponsorMarquee.tsx        # 🎞️ Banner sponsor scrolling (IHC only)
│   │   ├── FadeIn.tsx                # ✨ Wrapper animasi fade-in per tab switch
│   │   └── FailedQueueMonitor.tsx    # ⚠️ Monitor DLQ di /controller
│   │
│   ├── api/                          # BFF (Backend-For-Frontend) — Next.js API Routes
│   │   ├── verify-pin/route.ts       # POST: Verifikasi PIN (3-tier fallback)
│   │   ├── runner-upload/route.ts    # POST: Upload foto scorecard (proxy ke sangsakala-api)
│   │   ├── input-score/route.ts      # POST: Submit skor (proxy ke sangsakala-api)
│   │   ├── clear-cache/route.ts      # POST: Broadcast refresh ke sangsakala-socket
│   │   ├── get-score-queue/route.ts  # GET: Ambil antrean scorecard
│   │   ├── runner-history/route.ts   # GET: History scan runner
│   │   ├── search-participants/route.ts # GET: Cari peserta untuk koreksi langsung
│   │   ├── participant-scores/route.ts  # GET: Ambil data skor per peserta (data-entry drill-down)
│   │   ├── absen-scanner/route.ts    # POST: Check-in kehadiran peserta
│   │   ├── decode-qr/route.ts        # POST: Dekripsi isi QR code
│   │   ├── generate-qr-string/route.ts  # POST: Generate QR code string terenkripsi
│   │   ├── dashboard-data/route.ts   # GET: Data statistik dashboard
│   │   ├── collective-scores/route.ts   # GET: Skor kolektif per event
│   │   ├── athlete-scores/route.ts   # GET: Skor individual atlet
│   │   ├── timeline/route.ts         # GET: Jadwal event
│   │   ├── free-bypass/route.ts      # POST: Free bypass maintenance
│   │   ├── send-invoice/route.ts     # POST: Kirim invoice via WhatsApp
│   │   ├── pending-validations/route.ts # GET: Daftar pembayaran pending
│   │   ├── validate-payment/route.ts    # POST: Validasi pembayaran + generate e-ticket
│   │   ├── reject-payment/route.ts      # POST: Tolak pembayaran
│   │   ├── upload-bukti/route.ts     # POST: Upload bukti pembayaran
│   │   ├── update-nisn/route.ts      # POST: Update NISN peserta
│   │   ├── update-wilayah/route.ts   # POST: Update wilayah peserta
│   │   └── failed-queue/route.ts     # GET/DELETE: Manajemen DLQ proxy
│   │
│   ├── runner/
│   │   └── page.tsx                  # /runner → QR Scan + Foto Upload Scorecard (1210 baris)
│   ├── data-entry/
│   │   └── page.tsx                  # /data-entry → Input Skor + Mutex Lock (1616 baris)
│   ├── absen/
│   │   └── page.tsx                  # /absen → QR Scan Check-in Peserta (774 baris)
│   ├── controller/
│   │   └── page.tsx                  # /controller → Control Center Komandan (513 baris)
│   ├── dashboard/
│   │   └── page.tsx                  # /dashboard → Statistik & Overview
│   ├── v/
│   │   └── page.tsx                  # /v → [Halaman verifikasi/variant]
│   ├── validasi-pembayaran/
│   │   └── page.tsx                  # /validasi-pembayaran → Validasi pembayaran + E-Ticket
│   └── uploads/
│       └── [lokasi mount placeholder untuk static files via Nginx]
│
├── data/                             # [Kosong — direktori data lokal]
└── public/                           # Static assets
    ├── favicon.ico                   # Logo IHC
    ├── fespatigarut.png              # Logo FESPATI Garut (juga favicon Selekcab)
    ├── kormi.png                     # Logo KORMI
    └── indonesia-horsebow-competition-2026.png
```

### Peta Halaman: Publik vs Operasional

| Halaman | Kategori | Auth | Socket | Tujuan |
|:---|:---|:---|:---|:---|
| `/` | **Publik (Proyektor)** | Tidak | `livescore_updated` (listen) | Live scoreboard read-only |
| `/runner` | **Operasional** | PIN Runner | `sync_global_state`, `global_state_changed` | Upload foto scorecard |
| `/data-entry` | **Operasional** | PIN Data-Entry | `sync_locks`, `item_locked`, `item_unlocked`, `queue_added`, `item_completed` | Input skor dari foto |
| `/absen` | **Operasional** | PIN Absen | Socket (force_logout) | Scan QR check-in peserta |
| `/controller` | **Operasional** | PIN Admin | `set_global_state` (emit), `sync_global_state` (listen) | Command center rambahan & stage |
| `/dashboard` | **Admin** | PIN Admin | — | Statistik ringkasan |
| `/validasi-pembayaran` | **Admin** | PIN Validasi | — | Verifikasi bayar + e-ticket |

---

## 🔄 4. Alur Proses Utama (Function Tracing)

### 4.1 Live Scoreboard Publik (`/`) — Full SSR + Socket Refresh

```mermaid
sequenceDiagram
    autonumber
    actor Browser as Browser Penonton
    participant Next as Next.js Server (score-viewer)
    participant API as sangsakala-api :4000
    participant Socket as sangsakala-socket :3002
    participant Nginx as Nginx (/uploads/)

    Browser->>Next: GET /?kategori=u9-pa&tab=kualifikasi
    Next->>Next: headers().get("host") → deteksi isSelekcab / isIhc
    Next->>Next: currentEventSlug = "indonesia-horsebow-competition-2026"
    Next->>API: GET /scores/viewer/u9-pa?event=indonesia-horsebow-competition-2026 (cache: no-store)
    API-->>Next: { parsedPesertaData, parsedEliminasiData, parsedAduanData, showKualifikasi, categories, event }
    Next-->>Browser: HTML + JSON embedded (Server Component render)
    Note over Browser: ScoreTable + TabContainer di-render dengan data awal

    Browser->>Socket: WS connect io(NEXT_PUBLIC_SOCKET_URL)
    Socket-->>Browser: connected

    Note over Browser: [Beberapa menit kemudian - skor baru masuk]
    API->>Socket: POST /clear-cache (internal) → socket.emit("livescore_updated", {kategori: "u9-pa"})
    Socket-->>Browser: event "livescore_updated" { kategori: "u9-pa" }
    Browser->>Browser: LiveScoreSocket.tsx: if kategori cocok → debounce 300ms
    Browser->>Browser: debounceTimer berakhir → router.refresh()
    Note over Browser: Next.js refetch Server Component → SSR fresh data
    Browser->>API: GET /scores/viewer/u9-pa?event=... (background, via router.refresh)
    API-->>Browser: Data fresh di-inject ke halaman
    Browser->>Browser: ScoreTable re-render dengan animasi Framer Motion
    Note over Browser: Spinner "Memperbarui Data..." tampil 1.5 detik lalu hilang
```

**Debounce 300ms pada `LiveScoreSocket.tsx`:**

```typescript
socket.on("livescore_updated", (data: any) => {
  // Filter: hanya refresh jika kategori cocok atau "all"
  if (data?.kategori && activeKategori) {
    const katTarget = String(data.kategori).toLowerCase().trim();
    const katAktif = String(activeKategori).toLowerCase().trim();
    if (katTarget !== katAktif && katTarget !== "all") return; // Lewati!
  }

  // Debounce: batalkan timer sebelumnya, set timer baru
  if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
  debounceTimerRef.current = setTimeout(() => {
    setIsRefreshing(true);
    router.refresh();         // Next.js App Router re-fetch Server Component
    setTimeout(() => setIsRefreshing(false), 1500);
  }, 300);
});
```

> [!IMPORTANT]
> `router.refresh()` adalah kunci arsitektur ini. Alih-alih menyimpan data skor di state React (yang akan kehilangan data saat komponen unmount), halaman `app/page.tsx` adalah **Server Component murni** yang melakukan fetch saat render. `router.refresh()` memaksa Next.js me-refetch Server Component tanpa full page reload, sehingga data selalu fresh dari PostgreSQL.

**Nginx Static File Serving untuk gambar scorecard:**

```
Browser ──→ https://indonesia-horsebow-competition-2026.sangsakala.com/uploads/scorecards/foto.jpg
               ↓
           Nginx: location /uploads/ { alias /home/sangsakala/sangsakala-api/uploads/; }
               ↓
           File langsung dibaca dari disk VPS
           (TANPA melewati Next.js atau sangsakala-api)
```

Foto scorecard disimpan oleh `sangsakala-api` ke disk (`/uploads/scorecards/`), lalu diakses langsung via Nginx static serving. Ini menjelaskan mengapa `getPhotoUrl()` di berbagai halaman perlu menyambungkan base URL secara manual jika path yang dikembalikan API adalah relative path.

#### 4.1.1 Desain Antarmuka Tactical HUD (VALORANT-Themed)
Halaman utama `/` telah dimutakhirkan ke arsitektur desain Tactical HUD yang senada dengan ekosistem `sangsakala-web` dan `/dashboard`:
- **Palette & Background**: `#080B10` background dengan tactical grid 4rem, radial glow ambient `#FF4655`, dan watermark HUD.
- **Header HUD (`TacticalViewerHeader`)**: Bar utilitas atas dengan status sync telemetri live, tautan cepat menuju portal utama `https://sangsakala.com`, dan tombol akses cepat "Dashboard Peserta".
- **Modal Pencarian Peserta (`ParticipantLookupModal`)**: Modal dialog tactical yang menerima input ID Peserta (misal `P-001`) atau Kode Transaksi / Order ID (misal `ORD-xxx`) dan mengarahkan pengguna ke `/dashboard?peserta=...` atau `/dashboard?kolektif=...`.
- **Klasemen & Bagan Pertandingan (`ScoreTable`, `DaftarPesertaTable`, `TournamentBracket`)**:
  - Badge podium khusus: Emas (`#E5B842`), Perak (`#94A3B8`), Perunggu (`#B45309`).
  - Animasi sorting naik/turun row yang mulus via `framer-motion` layout spring (`stiffness: 300, damping: 30`).
  - Hierarki tie-breaker FESPATI mutlak ($Total \to + \to 6 \to 5 \to SO$) tetap dijaga kanonikal.
  - Telemetry sync indicator mengambang (`LiveScoreSocket`) dengan pulsing red LED pill.

---

### 4.2 Runner Upload Scorecard (`/runner`) — Full Call Stack

```mermaid
sequenceDiagram
    autonumber
    actor Runner as Runner Lapangan (HP)
    participant RunnerPage as /runner/page.tsx
    participant BFF as /api/runner-upload/route.ts
    participant API as sangsakala-api POST /queue/upload
    participant Socket as sangsakala-socket
    participant SocketClient as Socket.io (runner page)

    Runner->>RunnerPage: Buka /runner → input PIN
    RunnerPage->>BFF: POST /api/verify-pin { pin, role: "runner" }
    BFF->>API: POST /auth/login { pin, role: "runner" }
    API-->>BFF: { success, nama, role }
    BFF-->>RunnerPage: { success: true, nama, role }
    RunnerPage->>RunnerPage: sessionStorage.setItem("panitia_pin", pin)
    RunnerPage->>Socket: io.connect() → listen sync_global_state (auto-set rambahan)

    Runner->>RunnerPage: Arahkan kamera ke QR Code atlet
    RunnerPage->>RunnerPage: Html5Qrcode.start() → onSuccess → handleQrSuccess()
    RunnerPage->>RunnerPage: Dekripsi Caesar cipher (-3): "SS26*ID*NAMA*KATEGORI*TAHAP*ARROW"
    Note over RunnerPage: playBeep("scan") + speakName(nama) via Web Speech API
    RunnerPage->>RunnerPage: setScanMode("photo") → kamera beralih ke live preview foto

    Runner->>RunnerPage: Tekan "Ambil Foto" → capturePhoto()
    Note over RunnerPage: Canvas capture: max 1280px, JPEG quality 0.75 (~200-300KB)
    RunnerPage->>RunnerPage: setPhotoBase64(dataUrl), setScanMode("preview")

    Runner->>RunnerPage: Konfirmasi → handleSubmitScorecard()
    RunnerPage->>RunnerPage: [FIRE & FORGET] uploadTask() dijalankan tanpa await
    RunnerPage->>RunnerPage: toast.info("Mengunggah..."), resetScanner() → Runner bisa scan berikutnya!

    RunnerPage->>BFF: POST /api/runner-upload { pin, fileBase64, idPeserta, kategori, tahapan, ... }
    BFF->>BFF: verifyRole(pin, "runner") → cek otorisasi
    BFF->>API: POST /queue/upload { fileBase64, idPeserta, ... }
    Note over API: Bun.write() → simpan JPEG ke /uploads/scorecards/
    Note over API: INSERT ke score_queue tabel PostgreSQL
    API-->>BFF: { success: true, id: queueId }
    BFF->>Socket: POST /clear-cache (internal, fire-and-forget)
    BFF-->>RunnerPage: { success: true }

    RunnerPage->>SocketClient: socket.emit("new_queue_item", { idPeserta, kategori, tahapan, ... })
    Socket-->>DataEntry: broadcast "queue_added" → Data Entry muat ulang antrean
```

**Evolusi Alur Runner (Gen-2: Bebas Rambahan)**:

Runner di lapangan beroperasi tanpa dikunci oleh status rambahan global socket:
- **Tugas Utama Runner**: Memindai QR Code atlet untuk validasi identitas, lalu memotret lembar skor fisik secara jelas dan mengunggahnya.
- **Bebas Rambahan**: Foto fisik dapat mencakup 1 rambahan atau akumulasi beberapa rambahan sekaligus. Runner tidak lagi mendengarkan `sync_global_state` untuk mengunci rambahan, dan toggle Controller `allowRunnerManualRambahan` telah resmi dicabut permanen.
- **Queue Supersede (Opsi A)**: Jika runner mengunggah ulang foto untuk atlet yang sama pada babak yang sama saat antrean sebelumnya masih berstatus `PENDING`, sistem secara otomatis memperbarui (*supersede*) foto antrean tersebut tanpa membuat entri duplikat.

**QR Code Format — Caesar Cipher (-3):**

Format plaintext: `SS26*{uniqueId}*{nama}*{kategori}*{tahapan}*{arrowCount}`

Enkripsi: Setiap huruf digeser +3 (Caesar cipher). Karakter non-huruf tidak berubah.

Dekripsi di runner: geser -3. Jika gagal, fallback ke format Base64 JSON lama (`SANGSAKALA2026||{json}`).

---

### 4.3 Data-Entry — Mutex Lock via Socket.io

Ini adalah mekanisme paling kompleks di `score-viewer`. Tujuannya: **mencegah dua data-entry mengerjakan antrean yang sama secara bersamaan**.

```mermaid
sequenceDiagram
    autonumber
    participant DE1 as Data-Entry 1 (HP 1)
    participant DE2 as Data-Entry 2 (HP 2)
    participant Socket as sangsakala-socket :3002
    participant BFF as /api/input-score/route.ts
    participant API as sangsakala-api :4000

    DE1->>Socket: connect + auth via /api/verify-pin
    DE2->>Socket: connect + auth via /api/verify-pin
    Socket-->>DE1: sync_locks { } (antrean kosong)
    Socket-->>DE2: sync_locks { } (antrean kosong)

    Note over DE1,DE2: Runner mengupload scorecard baru
    Socket->>DE1: queue_added → fetchQueue() → tampilkan item baru
    Socket->>DE2: queue_added → fetchQueue() → tampilkan item baru

    DE1->>Socket: emit("lock_item", { queueId: "uuid-123", panitiaName: "Budi" })
    Socket->>Socket: activeLocks["uuid-123"] = { panitiaName: "Budi", socketId: de1.id }
    Socket-->>DE1: item_locked { queueId: "uuid-123", panitiaName: "Budi" }
    Socket-->>DE2: item_locked { queueId: "uuid-123", panitiaName: "Budi" }
    DE2->>DE2: activeLocks["uuid-123"] = "Budi" → tampilkan badge "🔒 Dikerjakan Budi"

    DE1->>DE1: Lihat foto scorecard, input skor anak panah per rambahan
    DE1->>BFF: POST /api/input-score { pin, scores, idPeserta, kategori, rambahan, ... }
    BFF->>API: POST /scores/input { ... }
    API->>API: calculateRambahanScores() → updateCategoryRankings() → trigger socket clear-cache
    API-->>BFF: { success: true }
    BFF-->>DE1: { success: true }

    DE1->>Socket: emit("queue_completed", { queueId: "uuid-123" })
    Socket->>Socket: delete activeLocks["uuid-123"]
    Socket-->>DE1: item_completed { queueId: "uuid-123" }
    Socket-->>DE2: item_completed { queueId: "uuid-123" }
    DE1->>DE1: setQueue(prev => prev.filter(q => id !== "uuid-123"))
    DE2->>DE2: setQueue(prev => prev.filter(q => id !== "uuid-123"))
    Note over DE1,DE2: Item menghilang dari antrean kedua perangkat

    Note over DE1,DE2: Jika DE1 DISCONNECT saat mengerjakan:
    Socket->>Socket: disconnect event → loop activeLocks → hapus kunci milik socketId DE1
    Socket-->>DE2: item_unlocked { queueId: "uuid-123" }
    DE2->>DE2: activeLocks = {} → item bisa diklaim lagi
```

**State `activeLocks` di Data-Entry:**

```typescript
const [activeLocks, setActiveLocks] = useState<Record<string, string>>({}); // { queueId: panitiaName }

// Tiga cara lock diperbarui:
socket.on("sync_locks", (locks) => setActiveLocks(locks));          // Initial state saat connect
socket.on("item_locked", ({ queueId, panitiaName }) =>
  setActiveLocks(prev => ({ ...prev, [queueId]: panitiaName })));  // Item baru dikunci
socket.on("item_unlocked", ({ queueId }) =>
  setActiveLocks(prev => { const n = {...prev}; delete n[queueId]; return n; })); // Kunci dilepas

// Safety check: jika selectedItem hilang dari queue (dikerjakan orang lain)
useEffect(() => {
  if (selectedItem && !isSubmitting && !selectedItem.isDirectCorrection) {
    const stillInQueue = queue.find(q => getQueueItemKey(q) === getQueueItemKey(selectedItem));
    if (!stillInQueue) {
      setSelectedItem(null);
      setSubmitMessage("Data ini baru saja diselesaikan oleh panitia lain...");
    }
  }
}, [queue, selectedItem, isSubmitting]);
```

**Local Arrow Calculation di Data-Entry:**

Data-entry menghitung skor secara lokal (client-side) untuk preview instan sebelum submit:

```typescript
const parseLocalArrow = (arrow: string) => {
  const str = String(arrow).trim().toUpperCase();
  if (str === "+" || str === "X" || str === "10+") {
    return { val: 6, isPlus: true, is6: false, is5: false }; // Inner bullseye = 6, bukan 6 biasa
  }
  const num = parseInt(str, 10);
  if (!isNaN(num)) {
    return { val: num, isPlus: false, is6: num === 6, is5: num === 5 };
  }
  return { val: 0, isPlus: false, is6: false, is5: false };
};
```

> [!IMPORTANT]
> Logika `parseLocalArrow()` ini **mirror identik** dari `parseArrow()` di `sangsakala-api/src/lib/scoring.ts`. Sistem mendukung adaptasi 5 tipe sasaran (`RING_6`, `RING_5`, `MEGA_MENDUNG`, `RING_PUTA`, `PUTA`):
> - Pada `MEGA_MENDUNG`: menerima angka 1..10 (tanpa `+`).
> - Pada `RING_PUTA`: menerima angka 1..2 dan `M`.
> - Pada `PUTA`: menerima angka 1 (Hit) dan `M` (Miss).
> - **Anti-Data-Loss**: `uploadTask()` wajib `await` response HTTP 200 dari backend sebelum membersihkan form atau mem-pop antrean, dilengkapi Local Draft persistence (`localStorage`) dan pencegahan reset skor saat network error.

**Fitur Unggulan Workstation Data-Entry (Gen-2 Modern):**
1. **Smart Auto-Focus & Pre-fill Riwayat Skor**:
   - Memanggil `GET /api/participant-scores?idPeserta=...&tahapan=...` saat item dibuka.
   - Mengambil data rambahan yang sudah tersimpan sebelumnya dan melakukan *pre-fill*.
   - Mendeteksi `data.firstUnfilledRambahan` (rambahan kosong pertama).
   - Kursor/fokus aktif langsung diarahkan otomatis ke rambahan kosong tersebut (`focusNum = data.firstUnfilledRambahan`).
2. **Batch Multi-Rambahan Simultaneous Input**:
   - Operator tidak perlu men-submit satu per satu per rambahan.
   - Operator bebas berpindah antar tab rambahan (R1, R2, ..., Rn) dan menginput nilai pada beberapa rambahan sekaligus.
   - Setiap perubahan dicatat di `modifiedRambahans: Record<number, string[]>`.
   - Saat submit, seluruh rambahan yang terisi dirangkum ke `rambahansPayload: { rambahan: number; scores: string[] }[]` dan dikirim secara atomik ke `POST /api/input-score` ➔ `sangsakala-api` `POST /scores/input`.
3. **Pelepasan Antrean Foto Buram (Skip Queue)**:
   - Jika lembar foto buram, gelap, atau tidak terbaca, operator cukup menekan tombol `[📷 Foto Buram / Lewati]`.
   - Mengirim request `POST /api/skip-queue`, melepaskan lock Redis Mutex, dan menandai antrean dilewati tanpa memasukkan angka salah ke database.

**Image Viewer di Data-Entry:**

Panel kiri menampilkan foto scorecard dari Nginx static path dengan kontrol:
- **Mouse wheel zoom**: `0.5x – 5.0x`, step 0.2
- **Click-and-drag pan**: via `PointerEvent` capture API
- **Keyboard navigasi anak panah**: `ArrowLeft`/`ArrowRight` untuk pindah sel input
- **Rotate**: tombol putar 90° (untuk foto miring)

---

### 4.4 Controller (`/controller`) — Command Center Rambahan & Stage

```mermaid
sequenceDiagram
    actor Komandan as Komandan Lapangan
    participant Controller as /controller/page.tsx
    participant Socket as sangsakala-socket :3002
    participant AllClients as Semua Client (Runner, Data-Entry, Scoreboard)
    participant BFF as /api/clear-cache

    Komandan->>Controller: Login PIN Admin / Komandan
    Controller->>BFF: POST /api/verify-pin { pin, role: "admin" }
    BFF->>API: POST /auth/login { pin, role: "admin" }
    API-->>BFF: { token: JWT }
    BFF-->>Controller: Simpan panitia_pin & panitia_token
    Controller->>Socket: io.connect({ query: { event: eventSlug }, auth: { pin, token } })
    Socket-->>Controller: sync_global_state { rambahan, tanding, aduan, upp, sertifikat }

    Komandan->>Controller: Pilih "Rambahan 3"
    Controller->>Socket: emit("set_global_state", { eventSlug, rambahan: "Rambahan 3", pin, token })
    Socket->>Socket: allStates.events[eventSlug].rambahan = "Rambahan 3" → simpan state.json
    Socket-->>AllClients: broadcast "global_state_changed" { rambahan: "Rambahan 3" }

    Komandan->>Controller: Toggle Status "Tanding: Done"
    Controller->>Socket: emit("set_global_state", { eventSlug, tanding: "done", pin, token })
    Socket-->>AllClients: broadcast "global_state_changed" { tanding: "done" }

    Komandan->>Controller: Klik "Force Refresh Live Score"
    Controller->>BFF: POST /api/clear-cache { pin }
    BFF->>Socket: POST /clear-cache (internal, x-socket-secret)
    Socket-->>AllClients: broadcast "livescore_updated" → semua scoreboard publik refresh
```

**Socket Events yang di-emit oleh Controller:**

| Emit | Payload | Efek |
|:---|:---|:---|
| `set_global_state` | `{ eventSlug, rambahan, pin, token }` | Update rambahan aktif event |
| `set_global_state` | `{ eventSlug, tanding/aduan/upp/sertifikat, pin, token }` | Update stage status timeline |
| `send_push_notification` | `{ title, body, pin, token }` | Push notif darurat ke semua client peserta/panitia |
| `force_logout_all` | `{ pin, token }` | Logout paksa semua sesi panitia |
| ~~`allowRunnerManualRambahan`~~ | — | **[DEPRECATED / RETIRED]** Dicabut permanen dari Controller karena runner telah bebas rambahan. |

---

## 🏗️ 5. BFF Layer — Next.js API Routes sebagai Proxy

`score-viewer` memiliki **24 API routes** yang berfungsi sebagai BFF (Backend-for-Frontend). Polanya seragam dan direct ke PostgreSQL SSOT:

```
Browser/App → POST /api/[route] → verifyRole(pin) → fetch(SANGSAKALA_API_URL/...) → return response
                                                     (PostgreSQL 16 via sangsakala-api)
```

**Keuntungan arsitektur BFF:**
1. **PIN tersembunyi**: PIN panitia dikirim ke BFF (server), tidak pernah keluar ke sangsakala-api langsung dari browser
2. **Secret key tersembunyi**: `SOCKET_SECRET` dan `SANGSAKALA_API_URL` tidak terekspos ke client
3. **Pure PostgreSQL SSOT**: Seluruh fallback Google Sheets dan Google proxy telah dimusnahkan secara permanen


### 5.1 BFF: `POST /api/verify-pin` — 4-Tier Auth Chain

```
Request { pin, role }
    │
    ├─ 1. Master PIN check (env MASTER_PIN) → "082026" → return { role: "master" }
    │
    ├─ 2. sangsakala-api POST /auth/login
    │       ├─ 200: return { success, nama, role }
    │       └─ 401/403: return error (stop, jangan fallback)
    │
    ├─ 3. Google Spreadsheet CSV (jika API offline)
    │       ├─ Parse CSV "Data Panitia" sheet
    │       ├─ Cari PIN, cek Status aktif, cek Role match
    │       └─ return { success, nama, role } atau error
    │
    └─ 4. ENV PIN variables (jika Spreadsheet juga gagal)
             PIN_RUNNER / PIN_DATA_ENTRY / PIN_ABSEN / PIN_VALIDASI
```

### 5.2 BFF: `POST /api/runner-upload` — Upload dengan Dual Fallback

```
Request { pin, fileBase64, idPeserta, kategori, tahapan, ... }
    │
    ├─ 1. verifyRole(pin, "runner") → 401 jika gagal
    │
    ├─ 2. POST sangsakala-api/queue/upload
    │       ├─ OK: POST socket/clear-cache (fire-forget) → return success
    │       └─ Error: log warning, lanjut ke fallback
    │
    ├─ 3. [FALLBACK LEGACY] POST GAS_URL (SCORE_VIEWER_GAS_URL)
    │       ├─ OK: POST socket/clear-cache → return success
    │       ├─ Retry 3x dengan exponential delay (2s, 4s)
    │       └─ Semua gagal: lanjut ke DLQ
    │
    └─ 4. POST sangsakala-socket/dlq → { type: 'runner-upload', payload }
             return { success: true, queued: true }
             (Runner tetap dapat response sukses — data "diamankan")
```

> [!NOTE]
> **Fallback GAS masih ada di kode** meskipun `SCORE_VIEWER_GAS_URL=disabled`. Ini berarti di VPS produksi, path #3 selalu gagal langsung (karena URL "disabled" bukan URL valid) dan langsung ke DLQ. Ini aman — DLQ hanya sebagai safety net terakhir.

### 5.3 BFF: `POST /api/clear-cache` — Relay ke Socket Server

```typescript
// /api/clear-cache/route.ts
export async function POST(req: Request) {
  const { kategori, pin } = await req.json();
  const socketUrl = process.env.INTERNAL_SOCKET_URL || "http://localhost:3002";

  // Forward ke sangsakala-socket /clear-cache dengan x-socket-secret
  const res = await fetch(`${socketUrl}/clear-cache`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-socket-secret": process.env.SOCKET_SECRET || "SANGSAKALA_SECRET",
      ...(pin ? { "x-pin": String(pin) } : {}),
    },
    body: JSON.stringify({ kategori: kategori || null }),
  });
  // ...
}
```

Ini adalah BFF relay murni — tidak ada logika bisnis, hanya menambahkan `x-socket-secret` header yang disimpan di environment server (tidak terekspos ke browser).

---

## 🔐 6. Autentikasi Per-Halaman — PIN + sessionStorage

`score-viewer` tidak menggunakan JWT atau cookie untuk halaman operasional. Setiap halaman memiliki auth independen berbasis **PIN + sessionStorage**:

```typescript
// Pattern yang konsisten di semua halaman operasional:
useEffect(() => {
  const storedPin = sessionStorage.getItem("panitia_pin");
  if (storedPin) {
    // Cek masa berlaku: 24 jam
    const loginTime = parseInt(sessionStorage.getItem("panitia_login_time") || "0");
    if (Date.now() - loginTime > 24 * 60 * 60 * 1000) {
      sessionStorage.removeItem("panitia_pin");
      alert("Sesi login Anda telah kedaluwarsa (1 Hari).");
      window.location.reload();
      return;
    }
    // Verifikasi PIN masih valid
    fetch("/api/verify-pin", { method: "POST", body: JSON.stringify({ pin: storedPin, role }) })
      .then(res => { if (res.ok) setIsAuthenticated(true); });
  }
}, []);
```

**Session Storage keys:**
- `panitia_pin` — PIN numerik 6 digit
- `panitia_nama` — Nama petugas (dari API/Spreadsheet)
- `panitia_role` — `runner` | `data-entry` | `absen` | `admin` | `master` | `runner_admin`
- `panitia_login_time` — Timestamp login (ms epoch)

> [!IMPORTANT]
> **Force Logout via Socket**: Event `force_logout` diterima semua halaman operasional. Ketika Controller emit `force_logout_all`, semua HP panitia langsung dibersihkan `sessionStorage`-nya dan `window.location.reload()` dipanggil — keluar secara paksa tanpa interaksi manual.

---

## 🎨 7. Animasi & Optimasi UI

### 7.1 `ScoreTable.tsx` — Framer Motion Animated Rows

```typescript
// Setiap tbody (satu atlet) dibungkus motion
<motion.tbody
  layout                // Animasi perubahan posisi saat sorting
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ type: "spring", stiffness: 300, damping: 30 }}
  key={peserta.originalIndex}   // Key stabil berdasarkan originalIndex, bukan array index
>
```

- `layout` prop: Framer Motion mendeteksi perubahan posisi elemen dan animasikan perpindahannya (ketika klasemen berubah urutan setelah `router.refresh()`)
- Key `peserta.originalIndex` (bukan `index`): mencegah animasi salah target saat baris di-expand

**Smart Auto-Sort:**

```typescript
const effectiveSortConfig = useMemo(() => {
  if (sortConfig && userHasSortedManually) return sortConfig; // User override
  if (hasAnyScoreData) return { key: "totalSkor", direction: "desc" }; // Ada skor → sort by skor
  return { key: "bantalan", direction: "asc" };                         // Belum ada → sort by bantalan
}, [sortConfig, userHasSortedManually, hasAnyScoreData]);
```

Sebelum ada skor masuk, tabel otomatis sort berdasarkan bantalan (urutan gelombang lapangan). Setelah ada skor, otomatis sort by total skor descending. User bisa override kapan saja.

### 7.2 Expandable Row — CSS Grid Animation

```typescript
// Animasi expand/collapse tanpa JavaScript height calculation
<div className={`grid transition-all duration-300 ease-in-out ${
  isExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
}`}>
  <div className="overflow-hidden">
    {/* Konten detail rambahan */}
  </div>
</div>
```

Teknik `grid-rows-[1fr]` vs `grid-rows-[0fr]` adalah cara modern untuk animasi height `0 → auto` tanpa JavaScript — murni CSS transition pada `grid-template-rows`.

### 7.3 `FadeIn.tsx` — Fade Saat Ganti Tab

```typescript
// Komponen minimal yang menggunakan CSS animation
// animationKey berubah → React unmount + remount → fade dimulai ulang
<FadeIn animationKey={`${kategoriAktif}-${activeTab}`}>
  {children}
</FadeIn>
```

### 7.4 `MaintenanceOverlay.tsx` — Polling API + Bypass Mechanism

Overlay maintenance di-mount di root `layout.tsx` (artinya aktif di **semua halaman**). Polling `GET /public/maintenance` setiap N detik:

**Tiga cara bypass maintenance:**
1. Cookie `sangsakala_admin_token` ada (admin sudah login dari `sangsakala-admin`)
2. URL query `?bypass=<bypassKey>` (kunci ditulis di `app_settings` PostgreSQL)
3. Cookie `maintenance_bypass` tersimpan dari sesi sebelumnya (24 jam)

### 7.5 `ChunkErrorListener.tsx` — Zero-Downtime Deployment Resilience

Di-mount di root `layout.tsx` untuk menangani masa transisi saat rilis versi baru di VPS:
- Mendengarkan event `error` (`Loading chunk ... failed`, `Loading CSS chunk ...`) dan unhandled promise rejection dynamic import.
- Menggantikan crash blank screen / unhandled exception dengan toast notifikasi bertema Sangsakala: *"Pembaruan Aplikasi Terdeteksi. Menyinkronkan data & aset terbaru..."*.
- Memicu auto-reload `window.location.reload()` secara halus agar user langsung mendapatkan bundle rilis terbaru tanpa intervensi manual.

---

## 📊 8. Ringkasan Dependency Graph

```mermaid
flowchart TD
    subgraph Public["/ → Live Scoreboard (Server Component)"]
        PAGE[page.tsx]
        LS[LiveScoreSocket.tsx]
        ST[ScoreTable.tsx]
        TC[TabContainer.tsx]
        CS[CategorySwitcher.tsx]
        TB[TournamentBracket.tsx]
    end

    subgraph Ops["Halaman Operasional (Client Components)"]
        RUN[/runner/page.tsx]
        DE[/data-entry/page.tsx]
        ABS[/absen/page.tsx]
        CTR[/controller/page.tsx]
    end

    subgraph BFF["BFF API Routes"]
        VP[/api/verify-pin]
        RU[/api/runner-upload]
        IS[/api/input-score]
        CC[/api/clear-cache]
        GQ[/api/get-score-queue]
        PS[/api/participant-scores]
    end

    PAGE -->|GET /scores/viewer/:cat| APISVR[sangsakala-api :4000]
    LS -->|io.connect| SOCK[sangsakala-socket :3002]
    SOCK -->|livescore_updated| LS
    LS -->|router.refresh| PAGE

    RUN -->|/api/runner-upload| RU
    RU -->|POST /queue/upload| APISVR
    RU -->|POST /clear-cache| SOCK
    RUN -->|socket.emit new_queue_item| SOCK

    DE -->|/api/verify-pin| VP
    DE -->|/api/get-score-queue| GQ
    DE -->|/api/input-score| IS
    IS -->|POST /scores/input| APISVR
    DE -->|socket.emit lock_item/unlock_item| SOCK
    SOCK -->|sync_locks, item_locked, item_completed| DE

    CTR -->|/api/verify-pin| VP
    CTR -->|/api/clear-cache| CC
    CTR -->|socket.emit set_global_state| SOCK
    SOCK -->|sync_global_state| CTR

    VP -->|POST /auth/login| APISVR
    GQ -->|GET /queue| APISVR
    PS -->|GET /scores/viewer| APISVR

    CC -->|POST /clear-cache| SOCK

    APISVR -. "/uploads/ bypass" .-> NGINX[Nginx Static]
    NGINX -. "serve JPEG" .-> DE & RUN
```

---

## 🔑 9. Environment Variables Penting

```env
# PIN Auth (Tier 4 fallback saat API dan Spreadsheet offline)
MASTER_PIN="082026"
PIN_ABSEN="112233"
PIN_RUNNER="123123"
PIN_DATA_ENTRY="456456"
PIN_VALIDASI="123654"

# API & Socket
SANGSAKALA_API_URL="http://localhost:4000"       # Server-side (BFF)
NEXT_PUBLIC_API_URL="http://localhost:4000"      # Client-side (MaintenanceOverlay)
INTERNAL_SOCKET_URL="http://localhost:3002"      # Server-side (BFF relay)
NEXT_PUBLIC_SOCKET_URL="http://localhost:3002"   # Client-side (Socket.io)

# Feature Flags
DISABLE_GAS=true                  # GAS fallback dinonaktifkan
DISABLE_WABOT=true                # WA bot dinonaktifkan
SCORE_VIEWER_GAS_URL=disabled     # URL GAS = "disabled" (tidak valid)
NEXT_PUBLIC_USE_NEW_BACKEND=true  # Flag legacy (selalu true di produksi)
NEXT_PUBLIC_SHOW_DEMO=true        # Tampilkan kategori demo (lokal saja)
NEXT_PUBLIC_EVENT_SUBDOMAIN=indonesia-horsebow-competition-2026
```

## 🌓 12. Sistem Tema Adaptif (Light / Dark Mode & Device Default)

`score-viewer` mengintegrasikan sistem tema adaptif modern menggunakan `next-themes` dan Tailwind CSS v4 `@custom-variant dark`:
1. **Device Preference Default**: Pengunjung yang membuka leaderboard secara otomatis mengikuti pengaturan skema warna perangkat bawaan (`system`).
2. **Siklus Toggle Cepat (ThemeToggle)**: Terintegrasi di HUD Header `TacticalViewerHeader`, mendukung siklus:
   - `system` (Otomatis perangkat, dilengkapi indikator titik hijau aktif)
   - `light` (Mode terang kontras tinggi)
   - `dark` (Mode gelap taktikal Valorant khas Sangsakala)
3. **Variabel CSS Adaptif**: Seluruh komponen taktikal (`.tactical-card-chamfer-tr`, `.tactical-btn-chamfer`, `.tactical-chip-chamfer`, `.tactical-grid`, dan scrollbar) memiliki varian warna adaptif otomatis berbasis `:is(.dark)` dan `:root`.

---

*Dokumen ini diperbarui secara berkala merujuk arsitektur aktual `score-viewer`.*
