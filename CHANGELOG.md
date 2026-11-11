# Changelog

All notable changes to this project will be documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.56.18] - 2026-11-11
### Changed
- feat(scoring): support ZHAMBY target face and exhibition category badges

## [2.56.17] - 2026-11-07
### Changed
- feat(lock): add EventLockOverlay with URL parameter bypass for draft events

## [2.56.16] - 2026-11-06
### Changed
- fix(og): use last logo from viewerHeader.logos for event specific branding

## [2.56.15] - 2026-11-06
### Changed
- feat(og): dynamic open graph driven by DB config.og with intelligent fallbacks

## [2.56.14] - 2026-11-06
### Changed
- feat(assets): add formasprov light and dark logo images

## [2.56.13] - 2026-11-06
### Changed
- feat(assets): add formasprov light and dark logo images

## [2.56.12] - 2026-11-06
### Changed
- feat(target-face): add BANDULAN target face and assets

## [2.56.11] - 2026-11-06
### Changed
- feat(metadata): dynamic event title, favicon, and og metadata from database

## [2.56.10] - 2026-11-06
### Changed
- fix(security): remove hardcoded master pin 082026 fallback from client and verify endpoints

## [2.56.9] - 2026-10-31
### Changed
- style(score): rename footer protocol to SANGSAKALA ARCH PROTOCOL

## [2.56.8] - 2026-10-31
### Changed
- style(score): add pb-16 to main container

## [2.56.7] - 2026-10-31
### Changed
- style(score): add pb-16 to main container

## [2.56.6] - 2026-10-31
### Changed
- feat(viewer): 100% dynamic multi-event header logos and sponsors

## [2.56.5] - 2026-10-31
### Changed
- fix(cert): render dynamic eventDate and eventLocation in 2 lines

## [2.56.4] - 2026-10-31
### Changed
- fix(cert): constrain eventDateLocation to max-width 42% for clean 2-line wrap

## [2.56.3] - 2026-10-31
### Changed
- fix(cert): use dynamic event title and date/location from config

## [2.56.2] - 2026-10-31
### Changed
- feat(viewer): pasang logo resmi garut horsebow scoring di header

## [2.56.1] - 2026-10-31
### Changed
- feat(viewer): host sensing garut-horsebow-scoring.sangsakala.com

## [2.56.0] - 2026-10-31
### Changed
- feat(pwa): add multi-pwa manifests for absen, runner, data-entry, and validasi-pembayaran

## [2.55.4] - 2026-10-31
### Changed
- fix(theme): tactical light podium, bracket modal portal, aduan contrast, kormi svg, and tactical pwa banner

## [2.55.3] - 2026-10-31
### Changed
- fix(theme): complete light mode contrast for collective dashboard, scorecards, aduan, and e-sertifikat

## [2.55.2] - 2026-10-30
### Changed
- feat(dashboard): full light/dark adaptive theme support and top utility HUD with theme toggle

## [2.55.1] - 2026-10-30
### Changed
- fix(theme): simplify theme toggle to binary light/dark with auto device default

## [2.55.0] - 2026-10-30
### Changed
- feat(pwa): add progressive web app manifest and service worker

## [2.54.3] - 2026-10-30
### Changed
- fix(bracket): ensure dark text for champions in light mode

## [2.54.2] - 2026-10-30
### Changed
- fix(ui): adapt tournament bracket styling in light mode

## [2.54.1] - 2026-10-30
### Changed
- fix(ui): adapt bright text contrast in light mode

## [2.54.0] - 2026-10-30
### Changed
- feat(theme): add light and dark mode toggle with device default

## [2.53.10] - 2026-10-30
### Changed
- feat: add ChunkErrorListener for zero-downtime deployment resilience

## [2.53.9] - 2026-10-21
### Changed
- fix(controller): remove obsolete allowRunnerManualRambahan toggle

## [2.53.8] - 2026-10-21
### Changed
- fix(score-flow): input-score event sensing, queue filtering and participant live sync

## [2.53.7] - 2026-10-21
### Changed
- fix(realtime): global-state sync and timeline listener

## [2.53.6] - 2026-10-21
### Changed
- fix: hubungkan fetchScores dashboard ke endpoint athlete-scores

## [2.53.5] - 2026-10-21
### Changed
- refactor: dekomposisi monolit ParticipantDashboard, data-entry, dan validasi-pembayaran

## [2.53.4] - 2026-10-21
### Changed
- chore: purge legacy dead code and gas dual-write artifacts

## [2.53.3] - 2026-10-21
### Changed
- feat(sec): HMAC-signed session tokens & authenticated socket events

## [2.53.2] - 2026-10-21
### Fixed
- fix(port): standardize production start port to 3005 aligning with Nginx upstream
- chore(pm2): rename process and directory to score-viewer

## [2.53.1] - 2026-10-21
### Security
- build(deps): upgrade Next.js to 16.4.2 & React 19.3.1
- patch CVE RCE Image Optimization SVG (CVE-2026-96889) and use cache typed arrays (GHSA-673q-mjm6-r5xr)
- patch DoS Server Actions CPU exhaustion (GHSA-p3m5-59mp-jv5r)

## [2.53.0] - 2026-10-17
### Added
- feat(data-entry): dynamic keypad adapting to 5 target faces (RING_6, RING_5, MEGA_MENDUNG, RING_PUTA, PUTA)
- feat(data-entry): anti-data-loss protection with strict await submission, input retention on network failure, and localStorage draft recovery
- feat(viewer): adaptive tie-breaker columns and arrow display styling across all 5 target face types in ScoreTable and PodiumDisplay

## [2.52.9] - 2026-10-16
### Changed
- fix(data-entry): deteksi babak aduan pada antrean, header dan submit skor

## [2.52.8] - 2026-10-16
### Changed
- feat(viewer): auto rightmost tab, shoot-off podium filtering, dan penamaan juara berjenjang

## [2.52.7] - 2026-10-16
### Changed
- feat(data-entry): realtime auto-refresh antrean dan sinkronisasi foto scorecard baru

## [2.52.6] - 2026-10-16
### Changed
- fix(podium): only display podium cards for athletes with confirmed scores

## [2.52.5] - 2026-10-16
### Changed
- fix(overlay): hide bypass admin maintenance badge to prevent obscuring buttons

## [2.52.4] - 2026-10-16
### Changed
- fix(data-entry): respect queue arrow count and forward eventSlug in participant-scores

## [2.52.3] - 2026-10-16
### Changed
- fix(maintenance): sync maintenance overlay with active event & preview

## [2.52.2] - 2026-10-15
### Changed
- fix(bracket): centering layout bagan size 2

## [2.52.1] - 2026-10-15
### Changed
- feat(multi-event): support NEXT_PUBLIC_EVENT_SUBDOMAIN fallback for local gladi

## [2.52.0] - 2026-10-14
### Added
- feat(viewer): pisahkan baris kategori aktif (>0 atlet) dan kategori kosong (0 atlet) dengan garis batas taktikal & disable status

## [2.51.0] - 2026-10-13
### Changed
- feat(podium): F1-style podium display top 3 dengan FLIP animation, foto cutout no-bg, tema tactical HUD

## [2.50.0] - 2026-10-13
### Added
- feat(viewer): implement tactical podium display for top 3 archers with cutout photo overhang and staggered entrance

## [2.49.11] - 2026-10-04
### Changed
- feat(viewer): robust multi-format category matching on livescore socket update

## [2.49.10] - 2026-10-04
### Changed
- feat(data-entry): skip blurry photo button and decouple runner from rambahan lock

## [2.49.9] - 2026-10-03
### Changed
- fix(dashboard): guard tampilan KTA bundling hanya untuk peserta dengan ktaFee nyata

## [2.49.8] - 2026-10-03
### Changed
- fix(dashboard): protect unpaid KTA bundles filter from false active status

## [2.49.7] - 2026-10-03
### Changed
- feat(core): enforce multi-event isolation across dashboard and api routes

## [2.49.6] - 2026-10-02
### Changed
- feat(invoice): dynamic subdomain link and breakdown detail in wa notification

## [2.49.5] - 2026-10-02
### Changed
- feat(ui): update WA notification and split event vs kta fee in lunas

## [2.49.4] - 2026-10-02
### Changed
- feat(ui): display KTA bundle info in validation dashboard

## [2.49.3] - 2026-10-02
### Changed
- fix(ui): show MENUNGGU PEMBAYARAN for unpaid KTA renewals in dashboard

## [2.49.2] - 2026-10-02
### Changed
- fix(ui): dynamic semver in score-viewer dashboard HUD

## [2.49.1] - 2026-10-02
### Changed
- fix(ui): dynamic semver in score-viewer footer

## [2.49.0] - 2026-10-02
### Changed
- feat(ui): implement kta club dropdown and admin club management

## [2.48.55] - 2026-10-01
### Added
- Initial production release of Sangsakala Score Viewer Gen-2.
- Real-time tournament scoring display with 300ms debounced WebSocket listeners.
- Subdomain-based Host Sensing for automatic multi-event switching (`indonesia-horsebow-competition-2026` vs `scoring-day-selekcab-garut-2026`).
- Canonical FESPATI tie-breaker ranking display (`+` Inner Bullseye priority, 6s, 5s, Shootoff).
- Direct static scorecard image loading (`/uploads/`) bypassing API proxy for maximum concurrency.
- Full responsive tactical HUD layout with dark cyber theme and zero unwanted scrollbars.
- SANGSAKALA ARTERY PROTOCOL v2.0.0 badge alignment.
- Dynamic scorecard matrix with smart auto-focus, runner admin full review selector, and queue tags.
- E-Sertifikat preview, download, and verification badge.
- DOKU payment gateway popup integration, auto-reconciliation, and KTA bundle support.
- Collective dashboard with real-time socket updates, multi-upload proof of payment, and regional warning form.
- 1v1 automated elimination bracket viewer and shoot-off decision modal.
- Participant lookup modal and live search across categories.

### Fixed & Refactored
- Complete eradication of legacy Google Sheets and Google Apps Script dependencies.
- Connected broken chamfer notched border lines and matched tactical dashboard background.
- Eliminated accidental vertical and horizontal scrollbars in ScoreTable and DaftarPesertaTable.
- Synchronized bundleItems payload and payableAmount across participant and collective dashboards.
- Maintained canonical category ordering in switcher (Pelajar U-9 -> U-12 -> U-15 -> U-18 -> Dewasa -> Dewasa Jemparing).
- Correct multi-bank account mapping per tournament event (Selekcab Mandiri vs IHC BCA).
- Handled remaining unpaid balance and per-category breakdown on collective dashboard.
