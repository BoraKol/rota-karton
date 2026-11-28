<div align="center">

# RotaKarton

**Türkiye'nin 81 İli İçin Gizlilik Odaklı, OpenStreetMap Doğrulamalı Seyahat Çalışma Masası & Dinamik Bavul Planlayıcı**

[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vercel Ready](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white)](https://vercel.com/)

</div>

---

## Genel Bakış

**RotaKarton**, klasik bir sohbet botu yerine **etkileşimli harita çalışma masası** yaklaşımıyla tasarlanmış, gizlilik odaklı bir seyahat planlama uygulamasıdır. Dağınık seyahat notlarını (Instagram kayıtları, WhatsApp mesajları, kişisel notlar) veya seçilen seyahat kısıtlarını; **OpenStreetMap Nominatim** ile gerçek koordinatlarına doğrulanmış gün bazlı rotalara, canlı **Open-Meteo** hava tahminine uyarlanan **deterministik bavul listesine**, günlük bütçe takipçisine ve tek sayfalık **A4 PDF gezi kartına** dönüştürür.

### Temel Özellikler

- **81 İl Desteği & Çift Katmanlı Anti-Halüsinasyon Denetimi** — Türkiye'nin tüm 81 ili için deterministik parametre denetimi (`inputGuard`) ve yapılandırılmış JSON şemalı yapay zeka rota düzenleme.
- **OpenStreetMap Doğrulamalı Etkileşimli Harita (Leaflet)** — Standart OSM, Uydu (Esri) ve Topoğrafik katman desteği; hiçbir durak için uydurma koordinat yerleştirilmez.
- **Algoritmik Rota Optimizasyonu (TSP)** — 11 durağa kadar tam optimal **Held-Karp Dinamik Programlama**, 12+ durak için bellek-dostu **yerinde (in-place) 2-Opt** algoritması ile yürüyüş ve araç geçiş süreleri hesaplama.
- **Canlı Hava Durumu & Deterministik Bavul Motoru** — Open-Meteo verilerini tek tıkla kural tabanlı bavul motoruna aktarır; gün sayısı, mevsim, ulaşım ve aktivitelere göre eşya adetlerini işaretli durumları koruyarak günceller.
- **Günlük Bütçe & Kategori Dağılımı Analizi** — Kategori bazlı süre-maliyet takibi ve etkileşimli halka grafik (Recharts).
- **Gizlilik Kalkanı & Sunucusuz `#plan=` Paylaşımı** — Yapay zekaya gönderim öncesi tarayıcıda TC Kimlik, telefon, e-posta, IBAN ve PNR kodlarını `[GİZLENDİ]` ile maskeler. Paylaşım bağlantıları yalnızca URL parçasında (`#plan=...`) taşınır, sunucuya gitmez.
- **İsteğe Bağlı Kişisel Bulut Arşivi (`.env` İzoleli)** — Firebase Auth, Firestore ve Firebase Storage entegrasyonu yalnızca `.env` değişkenleri üzerinden yapılandırılır; yapılandırılmadığında uygulama sıfır hata ile tam fonksiyonel yerel/misafir modunda çalışır.
- **Tek Tıkla A4 Gezi Kartı (Print / PDF)** — Çevrimdışı kullanıma hazır, `@media print` optimize edilmiş yazdırılabilir seyahat föyü.

---

## Mimari & Yazılım Mühendisliği İlkeleri

Proje **Clean Architecture (Katmanlı / Hexagonal Mimari)**, **SOLID**, **DRY** ve modern tasarım kalıpları gözetilerek dört bağımsız katmana ayrılmıştır:

```text
rotakarton/
├── api/                          # Vercel Serverless Functions (ince HTTP adaptörleri)
│   ├── health.ts                 # GET  /api/health
│   └── gemini/
│       ├── organize.ts           # POST /api/gemini/organize
│       └── swap.ts               # POST /api/gemini/swap
├── server/                       # Sunucu katmanı (Vercel & Vite Dev ortak çekirdeği)
│   ├── config/env.ts             # Yalnızca sunucu ortam değişkenleri
│   ├── domain/errors.ts          # Hata eşleme & sanitizasyon
│   ├── application/              # Stateless Gemini rota düzenleyici servisi
│   └── http/                     # Sınırlı bellekli rate limiter & Node HTTP adaptörü
├── src/
│   ├── domain/                   # Saf iş mantığı (React / Firebase / DOM bağımsız)
│   │   ├── entities/             # Çekirdek modeller ve ortak preset sabitleri
│   │   ├── constants/            # 81 il kataloğu (O(1) Set doğrulama)
│   │   ├── ports/                # Dependency Inversion arayüzleri (IAuthPort, ITripRepositoryPort, IBlobStoragePort...)
│   │   ├── services/             # Packing (Strategy), TSP Optimizer, Budget, PII Scrubber, Share Codec, Validator
│   │   └── utils/                # Önbellekli Intl.DateTimeFormat & metin yardımcıları
│   ├── infrastructure/           # Dış dünya adaptörleri (Ports implementasyonları)
│   │   ├── config/env.ts         # Yalnızca .env tabanlı Firebase/Storage yükleyici
│   │   ├── cache/                # Bounded LRU Memory + localStorage önbelleği
│   │   ├── firebase/             # Lazy singleton client, Auth, Firestore & Storage adaptörleri + Null Object
│   │   ├── geocoding/            # AbortSignal & rate-queue destekli OSM Nominatim adaptörü
│   │   ├── weather/              # İstek tekilleştirmeli (in-flight dedup) Open-Meteo adaptörü
│   │   ├── ai/                   # Pre-flight PII maskelemeli API istemcisi
│   │   └── persistence/          # Debounce destekli yerel depolama
│   ├── application/              # Composition Root (DI) ve use-case hook'ları
│   └── presentation/             # Web & Mobil duyarlı, React.lazy + React.memo arayüz katmanı
├── firestore.rules               # Default-deny, doğrulanmış sahip izoleli Firestore kuralları
├── storage.rules                 # Default-deny, boyut ve MIME sınırlı Firebase Storage kuralları
├── vercel.json                   # Vercel SPA yönlendirme, serverless limitleri & HTTP güvenlik başlıkları
└── docs/SECURITY.md              # Ayrıntılı güvenlik mimarisi dokümanı
```

### Uygulanan Tasarım Kalıpları & Optimizasyonlar

- **Ports & Adapters + Dependency Injection**: `src/application/container.ts` (Composition Root) tüm arayüzleri somut adaptörlere bağlar; UI katmanı doğrudan Firebase SDK'ya bağımlı değildir.
- **Strategy Pattern**: Bavul kuralları (`PACKING_RULE_STRATEGIES`) ve TSP çözücüsü (`heldKarpExactStrategy` / `nearestNeighborTwoOptStrategy`) Open/Closed prensibine uygun olarak genişletilebilir.
- **Null Object Pattern**: Firebase `.env` değişkenleri tanımlanmadığında `NullAuthAdapter`, `NullTripRepository` ve `NullBlobStorageAdapter` devreye girerek misafir çalışma masasını hatasız çalıştırır.
- **Bellek & Performans Optimizasyonu**:
  - `React.lazy` + `Suspense` ve Vite `manualChunks` ile `firebase`, `leaflet`, `recharts` ve `react` paketlerinin ayrıştırılması.
  - Leaflet haritasında durak seçildiğinde tüm katmanları yıkıp yeniden oluşturmak yerine O(1) marker ikon/z-index güncellemesi.
  - `AbortController` ile iptal edilebilir hava durumu ve OSM doğrulama istekleri + eşzamanlı istek tekilleştirme.
  - `BoundedStorageCache` (LRU) ve sunucu `SlidingWindowRateLimiter` sınırlı harita tahliyesi ile bellek sızıntılarının önlenmesi.
  - Debounce + `pagehide` flush ile ana iş parçacığını (main thread) kilitlemeyen `localStorage` kaydı.

---

## Güvenlik & Ortam Değişkenleri (`.env`)

Tüm gizli anahtarlar, Firebase proje bilgileri ve **Firebase Storage** yapılandırması **yalnızca `.env` / Vercel Environment Variables** içerisinde tutulur; kaynak kodda hiçbir kimlik bilgisi, proje ID'si veya bucket adı bulunmaz.

1. `.env.example` dosyasını `.env.local` olarak kopyalayın:

```bash
cp .env.example .env.local
```

2. Gerekli değişkenleri doldurun:

| Değişken | Kapsam | Zorunlu | Açıklama |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yalnızca Sunucu | AI için evet | Google Gemini API anahtarı (`VITE_` öneki asla eklenmez) |
| `GEMINI_MODEL` | Yalnızca Sunucu | Hayır | Varsayılan: `gemini-3-flash-preview` |
| `API_RATE_LIMIT_MAX_REQUESTS` | Yalnızca Sunucu | Hayır | IP başına pencere limiti (varsayılan: `20`) |
| `API_RATE_LIMIT_WINDOW_MS` | Yalnızca Sunucu | Hayır | Rate-limit pencere süresi ms (varsayılan: `60000`) |
| `VITE_FIREBASE_API_KEY` | İstemci (Opsiyonel) | Bulut için | Firebase Web API anahtarı |
| `VITE_FIREBASE_AUTH_DOMAIN` | İstemci (Opsiyonel) | Bulut için | Firebase Auth domain |
| `VITE_FIREBASE_PROJECT_ID` | İstemci (Opsiyonel) | Bulut için | Firebase proje kimliği |
| `VITE_FIREBASE_APP_ID` | İstemci (Opsiyonel) | Bulut için | Firebase Web App ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | İstemci (Opsiyonel) | Storage için | Firebase Storage bucket (yalnızca `.env` üzerinden okunur) |
| `VITE_FIREBASE_STORAGE_ENABLED` | İstemci (Opsiyonel) | Hayır | `"true"` yapıldığında sahip-izoleli JSON yedeklemeyi açar |
| `VITE_FIREBASE_FIRESTORE_DATABASE_ID` | İstemci (Opsiyonel) | Hayır | Özel adlandırılmış Firestore veritabanı varsa belirtilir |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | İstemci (Opsiyonel) | Hayır | Firebase Messaging Sender ID |
| `VITE_FIREBASE_MEASUREMENT_ID` | İstemci (Opsiyonel) | Hayır | Opsiyonel ölçüm kimliği |

> Güvenlik kuralları (`firestore.rules` ve `storage.rules`) ve API koruma katmanları hakkında ayrıntılar için [docs/SECURITY.md](docs/SECURITY.md) belgesine göz atın.

---

## Yerel Kurulum & Geliştirme

### Gereksinimler

- **Node.js** `>= 20.18.0`
- **npm** `>= 10`

### Komutlar

```bash
# 1. Bağımlılıkları kurun
npm install

# 2. Geliştirme sunucusunu başlatın (Frontend + yerel /api/* middleware)
npm run dev
```

Uygulama varsayılan olarak `http://localhost:3000` adresinde açılır.

### Kalite Kontrol & Test Komutları

```bash
npm run typecheck   # TypeScript tip kontrolü (strict mode)
npm run lint        # ESLint (TypeScript + React Hooks + React Refresh + Firestore Rules)
npm test            # Domain motorları, Rate Limiter ve Firestore/Storage güvenlik testleri
npm run build       # Üretim paketi derlemesi (dist/)
npm run check       # Tüm doğrulama adımlarını tek seferde çalıştırır
```

---

## Vercel Üzerinde Yayınlama (Deploy)

Proje sıfır ek yapılandırma ile doğrudan **Vercel** üzerinde çalışacak şekilde (`vercel.json` + `/api/*.ts` Serverless Functions + statik Vite `dist/`) hazırdır.

### Adım Adım Vercel Deploy

1. Repoyu GitHub hesabınıza yükleyin ve [Vercel Dashboard](https://vercel.com/new) üzerinden projeyi içe aktarın.
2. Vercel otomatik olarak **Vite** framework ayarlarını ve `vercel.json` yapılandırmasını algılar:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Serverless Functions**: `api/gemini/organize.ts`, `api/gemini/swap.ts`, `api/health.ts`
3. **Project Settings → Environment Variables** bölümüne `.env.example` içindeki değişkenleri ekleyin:
   - AI özellikleri için: `GEMINI_API_KEY` (ve isteğe bağlı `GEMINI_MODEL`).
   - Kişisel bulut arşivi & Firebase Storage için: `VITE_FIREBASE_*` değişkenleri.
4. Firebase kullanıyorsanız:
   - Firebase Console → **Authentication → Settings → Authorized domains** listesine Vercel alan adınızı (`*.vercel.app` veya özel alan adınız) ekleyin.
   - `firestore.rules` ve `storage.rules` dosyalarını Firebase projenize deploy edin:
     ```bash
     firebase deploy --only firestore:rules,storage
     ```
5. **Deploy** butonuna tıklayın (veya CLI ile `npx vercel --prod`).

---

## Teknoloji Yığını

- **Frontend**: React 19, TypeScript 6, Vite 8, Tailwind CSS 4
- **Harita & Veri Görselleştirme**: Leaflet (OpenStreetMap / Esri / OpenTopoMap), Recharts, Lucide Icons, Sonner
- **Backend / Serverless**: Vercel Node.js Serverless Functions, `@google/genai`
- **Veri & Kimlik (Opsiyonel)**: Firebase Authentication, Cloud Firestore, Firebase Storage
- **Harici Açık Veri Kaynakları**: OpenStreetMap Nominatim, Open-Meteo

---

## Lisans

Bu proje özel kullanım ve geliştirme amaçlı olarak yapılandırılmıştır. Kendi dağıtım lisansınızı (ör. MIT) `LICENSE` dosyası ekleyerek belirleyebilirsiniz.
