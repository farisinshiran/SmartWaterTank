# Panduan Belajar — UTS Pemrograman Berorientasi Platform

Dokumen ini adalah teman belajar. Cheat sheet 1 lembar: [UTS-CHEATSHEET-POP.md](./UTS-CHEATSHEET-POP.md).

Semua contoh diambil dari proyek nyata di repo ini (**SmartWaterTank**) supaya kamu bisa menunjukkan "paham", bukan hafalan.

---

## BAGIAN 1 — KARAKTERISTIK PLATFORM

### 1.1 Definisi

**Platform** = kumpulan teknologi yang menyediakan *runtime*, *API*, dan *tooling* untuk membangun serta menjalankan aplikasi di atasnya.

Contoh berjenjang:

| Level | Contoh | Peran |
|---|---|---|
| Hardware | ESP32, sensor XKC-Y25-V | Sumber data fisik |
| OS | Android, iOS, Windows | Tranportasi sumber daya |
| Runtime/VM | ART, JSC, Node.js | Menjalankan bytecode/JS |
| Framework | React Native, Flutter | Abstraksi UI & API |
| BaaS/Service | Firebase (Firestore, FCM, Functions) | Layanan sisi server |
| Tool/SDK | Metro, Xcode, Gradle, Firebase CLI | DX, build, deploy |

### 1.2 Lima karakteristik (hafal + bukti)

**1. Abstraksi**
Platform menyembunyikan kompleksitas di bawah API sederhana. Contoh di repo: `src/data/api/olagonClient.ts` menyembunyikan Cloud Function `askOlagonAgent`; konsumen cukup `sendToOlagon(messages)`. Di layer domain, tidak ada satupun `firebase` import — `src/domain/services/waterLevelService.ts` hanya bekerja dengan dua boolean.

**2. Enkapsulasi & Kontrak (API)**
API = antarmuka publik yang stabil. Bukti: `ISensorService.ts`, `ITankService.ts`, `IIncidentService.ts`, `I*Repository`. Implementasi bisa diganti (`FirebaseFirestoreService` ↔ `FakeSensorService`) tanpa mengubah pemanggil.

**3. Adaptabilitas / Portabilitas**
Satu basis kode berjalan di banyak platform. Bukti: `index.js` (native) dan `index.web.js` (web); `resolve.extensions` di [webpack.config.js](../webpack.config.js) memprioritaskan `.web.ts`/`.web.tsx`; alias `react-native$ → react-native-web`.
Konsekuensi nyata: **harus ada file kembar `.web.ts`** untuk modul yang tidak kompatibel (Notifikasi web butuh service worker `public/firebase-messaging-sw.js`).

**4. Reusability**
Komponen generik dipakai ulang. Bukti: `src/domain/models` & `src/data` tidak terikat use-case; `src/di/Container.ts` mendefinisikan *interface* `AppContainer` yang sama dipakai `ProductionContainer` (implementasi nyata) dan `TestContainer` (fakes).

**5. Interoperability & Kompatibilitas**
Integrasi antar sistem & antar versi. Bukti: `firestore.rules` mengunci skema akses; `functions/src/index.ts` (Cloud Function) bridging AI; FCM untuk push. `package.json` mensyaratkan `react` & `react-dom` versi sama persis (19.2.3) → **version compatibility constraint**.

### 1.3 Pertanyaan cepat untuk cek paham
- Jelaskan perbedaan *platform* dan *framework*.
- Mengapa domain layer di repo ini tidak boleh import `firebase`? (agar dependency rule & testability)
- Apa risiko "satu codebase multi platform"? (bridge performance, API native terbatas, perlu file `.web.ts`)

---

## BAGIAN 2 — STUDI KASUS PEMILIHAN PLATFORM

### 2.1 Framework penilaian terbaik: bobot → skor → total

Contoh penilaian (skor 1–5, bobot dalam %):

| Kriteria | Bobot | Native | React Native | Flutter | PWA |
|---|---|---|---|---|---|
| Kebutuhan 1 codebase (3 target) | 25% | 1 | 5 | 4 | 5 |
| Real-time sensor + BaaF | 20% | 5 | 5 | 3 | 2 |
| Tim & hiring (skill React/JS) | 15% | 2 | 5 | 3 | 5 |
| Performa/Akses hardware | 15% | 5 | 4 | 4 | 2 |
| Time-to-market | 15% | 1 | 5 | 4 | 5 |
| Biaya (lisensi + server) | 10% | 2 | 5 | 5 | 4 |
| **TOTAL (bobot×skor)** | | **2,45** | **4,80** | **3,80** | **3,65** |

> Rumus: $\text{Total}_i = \sum_j (\text{bobot}_j \times \text{skor}_{ij})$, $\sum \text{bobot} = 100\%$.
> Poin penting di UTS: **"keputusan harus diturunkan dari kriteria berbobot, bukan preferensi pribadi"** + **konsekuensi (trade-off) harus ditulis**.

### 2.2 Justifikasi terpilih (kalimat siap pakai)
> "Aplikasi monitoring level air butuh tiga target (Android, iOS, Web) dari satu tim, serta data real-time dari ESP32. React Native + react-native-web memenuhi ini dengan satu basis kode; Firebase (Firestore real-time listener, FCM, Cloud Functions) menghilangkan kebutuhan serverize penuh. Trade-off yang diterima: performa bridge lebih rendah dari native, dan modul native perlu implementasi `.web.ts` yang terpisah."

### 2.3 Trade-off yang harus bisa kamu kuasai
| Yang didapat | Yang dikorbankan |
|---|---|
| 1 codebase, 3 platform | Performa & akses API native kelas rendah |
| Hot reload cepat, produktivitas tinggi |Ukuran binary & startup time lebih besar |
| BaaS-managed (tidak ops server) | Vendor lock-in, biaya scales with traffic |
| Library pihak ketiga luas | Inkonsistensi platform & bugs di bridge |
|Tim yang sama (JS) | Butuhadekuat native untuk fitur sangat khas |

### 2.4 Pemecahan yang sering ditanya
**Native vs Cross-platform vs PWA vs Hybrid (WebView) vs Desktop**
- Native: sdk wajib, tidak bisa jalan di web.
- Cross-platform: satu basis kode, render native.
- PWA: web app yang installable; terbatas di background push & sensor.
- Hybrid: web app dibungkus shell native → mudah tapi performa & akses API terbatas.

---

## BAGIAN 3 — STUDI KASUS ARSITEKTUR APLIKASI

### 3.1 Arsitektur yang dipakai & kenapa

**Clean Architecture (Domain-centric) + DI + Repository Pattern.**

Diagram lengkap ada di cheat sheet. Perhatikan **arah panah dependency**:

```
View  ──▶  ViewModel (logic/hooks)  ──▶  Domain (models + services)
                     ▲                          ▲
                     │                          │
              (port/interface)          (implementasi)
                     │                          │
                 Data layer  ◀──────────────────┘
```

Rule: **Domain = pusat, nol dependensi keluar.** `src/domain/services/waterLevelService.ts` bisa diuji dengan `jest` tanpa Firebase, tanpa RN, tanpa device. Ini persisolaan *fitness* arsitektur.

### 3.2 Lapisan & tanggung jawab

| Lapisan | Lokasi | Tanggung jawab | Larangan |
|---|---|---|---|
| **View** | `src/view` | Render, navigasi, interaksi | Logika bisnis |
| **ViewModel / Logic** | `src/logic/hooks` | State UI, orkestrasi, life-cycle (subscribe/unsubscribe) | Akses DB langsung |
| **Domain** | `src/domain` | Model, aturan bisnis, invariants | Import SDK eksternal |
| **Data** | `src/data` | Repository, service, DTO, mapper, API client | Menentukan UI |
| **DI** | `src/di` | Wiring, factory, test double | Bisnis |

### 3.3 Komponen kunci yang sering ditanya

- **Repository** = "collection of data" yang menyembunyikan detail sumber data. `SensorRepository` jadi *single source of truth* untuk data sensor; View tidak tahu itu Firestore.
- **DTO & Mapper** = bentuk data mentah (FirestoreLogDTO) dipisahkan dari model domain (WaterLevel). Mapper `src/data/mappers/waterLevelMapper.ts` menerjemahkan. Advantage: ganti skema DB tidak menyentuh domain.
- **DI Container** = `src/di/Container.ts` (tipe `AppContainer`), `ProductionContainer.ts` (asli), `TestContainer.ts` + `fakes/` (palsu). ViewModel menerima `repoOverride` → **dependency inversion** dan test tanpa network.
- **Observer / Streaming** = `subscribeToLogs()` mengembalikan fungsi `unsubscribe`; `useTankMonitor` mendaftarkan di `useEffect` dan membersihkannya saat unmount. Ini **reactive UI**: data sensor baru → UI berubah tanpa polling.
- **State UI lengkap** = `isLoading`, `isConnected`, `error`, `lastUpdate` — Handle empat kondisi: loading, sukses, error, stale/offline.
- **Adapter/Strategy** = `*.web.ts` (mis. `firebase.web.ts`, `olagonClient.web.ts`) mengimplementasikan kontrak yang sama dengan versi native → **satu API, dua implementasi**.
- **Security boundary** = `firestore.rules` + API key dari `.env` via `DefinePlugin` (tidak ada secret di repo).

### 3.4 Diagram alur data (hafal, sering jadi soal)
```
ESP32 + XKC-Y25-V
   │  (WiFi → HTTPS)
   ▼
Firestore: telemetry_logs/{tankId}
   │  real-time listener (onSnapshot)
   ▼
FirebaseFirestoreService.subscribeToLogs()   [data/services]
   ▼
SensorRepository.subscribe()  →  map DTO→Domain  [data/repositories]
   ▼
useTankMonitor()  [logic/hooks]  →  state: loading/error/data
   ▼
DashboardScreen / TankVisual / StatusCard  [view]
```
Sisi lain: `OlagonService` → Cloud Function `askOlagonAgent` (AI agent) → `useChatAgent` → `ChatScreen`.
Dan FCM: token perangkat → Cloud Function → `NotificationService` → `NotificationCenter`.

### 3.5 Alternatif arsitektur & alasan tidak dipilih
- **Monolit 1 file** → cepat awal, tapi sulit dites & berkembang.
- **MVC/MVVM murni** → MVP sudah ada secara implisit (ViewModel = Presenter).
- **Event-driven penuh** → real-time sudah ada via streaming listener; total event bus overkill.
- **Microservices** → Cloud Functions memang serverless microservice, tapi **client-side** tetap monolit modular (App-level). Cukup untuk skala satu toren.

### 3.6 Kriteria evaluasi arsitektur (untuk kalimat penutup)
Maintainability, testability, performance, scalability, security, observability, developer experience, evolvability (bisa ganti service tanpa rewrite).

---

## BAGIAN 4 — SIMULASI SOAL + KUNCI

**Soal 1 (5 poin).** Jelaskan 3 karakteristik platform dan buktikan dari kode SmartWaterTank.
> Kunci: abstraksi (olagonClient menyembunyikan Cloud Function), portabilitas (index.js vs index.web.js + alias react-native-web), reusability/enkapsulasi (interface ISensorService + FakeSensorService), interoperability (Firestore/FCM/Functions + versi react & react-dom pin).

**Soal 2 (10 poin).** Jelaskan alasan pemilihan React Native dibanding native & Flutter untuk SmartWaterTank, lengkap dengan kriteria berbobot dan konsekuensinya.
> Kunci: criteria list (3 target 1 kode, real-time, tim, biaya, time-to-market), bobot→skor→total, Justifikasi trade-off bridge perf & file `.web.ts`, vendor lock-in Firebase dimitigasi repository pattern.

**Soal 3 (15 poin).** Gambar arsitektur SmartWaterTank dan jelaskan aturan dependensi, peran DI, dan bagaimana menguji tanpa network.
> Kunci: diagram 5 lapis, dependency rule (View→ViewModel→Domain←Data), DI container + fakes + `repoOverride`, mapper DTO→Domain, subscribe/unsubscribe reatime, testability.

**Soal 4 (5 poin).** Mengapa domain layer tidak boleh import `firebase`?
> Kunci: dependency inversion/rule, domain testable tanpa SDK, portabilitas (ganti backend), menjaga invariants tetap murni.

**Soal 5 (5 poin).** Apa perbedaan *platform* dan *framework*? Beri contoh dari repo.
> Kunci: platform = runtime+OS+API+tooling (Android, Firebase, ESP32); framework = library di atas platform (React Native, React Native Web).

---

## BAGIAN 5 — RENCANA BELAJAR 3 HARI

1. **Hari 1**: hafal definisi + 5 karakteristik; latentih kalimat pembuka "Platform adalah…". Baca `src/domain/services/waterLevelService.ts` dan `src/data/repositories/SensorRepository.ts`.
2. **Hari 2**: siapkan argumen pemilihan platform (bobot–skor–total) dan 3 trade-off. Latih Tories "mengapa bukan native/Flutter/PWA".
3. **Hari 3**: gambar ulang arsitektur dari atas (pakai diagram di cheat sheet, hafal sampai 5 lapis + aturan dependensi). Jawab 5 soal simulasi dengan timer.
4. **H-1**: print cheat sheet 1 lembar, tandai 3 kata yang paling sering keluar: *trade-off*, *dependency rule*, *streaming vs polling*.
