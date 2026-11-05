# UTS PEMROGRAMAN BERORIENTASI PLATFORM — CHEAT SHEET (1 LEMBAR)

*Open book. Contoh = SmartWaterTank (repo ini). Cetak 1 halaman A4, font 9–10pt.*

## 1. KARAKTERISTIK PLATFORM

| # | Karakteristik | Bukti di SmartWaterTank |
|---|---|---|
| 1 | **Abstraksi** — platform hide detail rendah lewat API seragam | `olagonClient` hide Cloud Function `askOlagonAgent`; domain tak pernah import `firebase` |
| 2 | **Enkapsulasi & Kontrak (API/SDK)** — antarmuka stabil, implementasi tersembunyi | `ISensorService`, `ITankService`, `IIncidentService`; `Firebase*Service` ↔ `Fake*Service` |
| 3 | **Adaptabilitas/Portabilitas** — 1 codebase → banyak platform | `index.js` (native) vs `index.web.js` (web); alias `react-native$→react-native-web` di `webpack.config.js`; file kembar `*.web.ts` |
| 4 | **Reusability** — komponen generik dipakai ulang | `src/domain`, `src/data` bebas use-case; `AppContainer` dipakai Production & Test |
| 5 | **Interoperability & Kompatibilitas** — integrasi antar sistem/versi | Firestore (ESP32→app), FCM, Cloud Functions (AI); `react` & `react-dom` dipin ke 19.2.3 |

*Tambahan: **Environment/runtime** (Metro, browser, ART) · **Hardware abstraction** (sensor → 2 boolean, domain tak tahu ADC) · **Security boundary** (Firestore Rules, key via `.env`+`DefinePlugin`).*

> Platform = hardware + OS + runtime + API/framework + tool/SDK + ecosystem.

## 2. STUDI KASUS PEMILIHAN PLATFORM

**Kriteria:** (1) 1 codebase multi target, (2) real-time IoT, (3) skill tim/hiring, (4) performa & akses hardware, (5) time-to-market, (6) biaya, (7) vendor lock-in, (8) skalabilitas, (9) keamanan, (10) DX.

**Metode:** *Weighted scoring* $\text{Total}_i=\sum_j(\text{bobot}_j\times\text{skor}_{ij})$, $\sum\text{bobot}=100\%$, skor 1–5. Bandingkan: Native / **React Native** / Flutter / PWA.

| Kriteria (bobot) | Native | RN ✅ | Flutter | PWA |
|---|---|---|---|---|
| 1 codebase, 3 target (25%) | 1 | 5 | 4 | 5 |
| Real-time IoT + BaaS (20%) | 5 | 5 | 3 | 2 |
| Tim & hiring JS (15%) | 2 | 5 | 3 | 5 |
| Performa/hardware (15%) | 5 | 4 | 4 | 2 |
| Time-to-market (15%) | 1 | 5 | 4 | 5 |
| Biaya (10%) | 2 | 5 | 5 | 4 |
| **TOTAL** | **2,45** | **4,80** | **3,80** | **3,65** |

**Keputusan:** React Native 0.87 + React 19 + react-native-web + Firebase.
**Alasan:** 1 tim → 3 target; butuh *real-time* (Firestore listener) sehingga BaaS menghemat ops server; butuh AI agent (Cloud Functions); ekosistem & hot reload; biaya lisensi 0.
**Trade-off diterima:** performa bridge < native; modul native butuh implementasi `*.web.ts` terpisah; vendor lock-in Firebase (dimitigasi *repository pattern* → `I*Repository`); `react`/`react-dom` wajib versi sama.

## 3. STUDI KASUS ARSITEKTUR APLIKASI

**Gaya dipilih:** Clean Architecture (domain-centric) + DI + Repository Pattern, client-side monolit modular.

```
VIEW        src/view        screen/component (Dashboard, TankVisual, StatusCard)
   │  ViewModel  src/logic/hooks  useTankMonitor, useTelemetry, useChatAgent
   ▼
DOMAIN      src/domain      models(Tank,WaterLevel,Telemetry,Incident)
   │                       services(waterLevelService: calculate, advice, overflow)
   │  ← nol dependensi keluar (tanpa firebase/RN)
   ▲  port/interface  I*Repository · I*Service
DATA        src/data        repositories, services(Firebase*Service, OlagonService),
   │                       mappers(DTO→Domain), api(fcmClient, olagonClient.web)
   ▼
DI          src/di          Container.ts (AppContainer) · ProductionContainer
                            TestContainer + fakes/ (Fake*Service)
ESP32 XKC-Y25-V → Firestore(telemetry_logs) → Service → Repository → ViewModel → View
Cloud Functions (askOlagonAgent) → AI · FCM → push notification
```

**Aturan dependensi (satu arah):** `View → ViewModel → Domain ← Data`; Domain = lapisan terdalam & paling murni.

**Konsep kunci:** *Layer* (domain/data/logic/view) · *Component* · *Interface/Contract* · *Dependency Injection* (`repoOverride` → test tanpa network) · *DTO & Mapper* (terpisah dari skema DB) · *Repository* (single source of truth) · *Observer/Streaming* (`subscribeToLogs` + `unsubscribe` di cleanup, **bukan polling**) · *State UI* (`isLoading`,`isConnected`,`error`,`lastUpdate`) · *Adapter/Strategy* (`*.web.ts`) · *Security boundary* (Firestore Rules).

**Aliran data real-time:** ESP32 → Firestore `telemetry_logs` → `onSnapshot` → `FirebaseFirestoreService.subscribeToLogs()` → `SensorRepository.subscribe()` + mapper → `useTankMonitor` → `DashboardScreen`.

**Alternatif & alasan ditolak:** Monolit 1 file (sulit dites) · MVC/MVVM (MVP sudah implisit) · Event bus total (overkill) · Microservices client-side (skala 1 toren tak perlu; Cloud Functions sudah serverless).

**Kriteria evaluate:** maintainability, testability, performance, scalability, security, observability, DX, evolvability.

## 4. FRASA KUNCI
- "Platform choice harus based on **weighted criteria**, not preference."
- "**Dependency rule**: domain tidak depend ke luar → testable & portable."
- "Real-time via **streaming subscription**, not polling."
- "Cross-platform = code sharing, **bukan** native performance."
- "Arsitektur = keputusan **non-functional** yang mahal diubah."
- Prinsip: YAGNI, DRY, SOLID, separation of concerns.
