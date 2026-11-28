import { lazy, Suspense, useState } from 'react';
import { ArrowRight, Compass, MapPin } from 'lucide-react';
import heroCartographyImg from '@/assets/images/hero-cartography.jpg';
import packingFlatlayImg from '@/assets/images/packing-flatlay.jpg';
import type { AuthUser } from '../../../domain/entities/trip';
import type { IAuthPort } from '../../../domain/ports/authPort';
import type { AuthModalTab } from '../modals/AuthModal';

const AuthModal = lazy(() =>
  import('../modals/AuthModal').then((m) => ({ default: m.AuthModal })),
);

interface LandingPageProps {
  authPort: IAuthPort;
  onEnterGuestDemo: () => void;
  onAuthSuccess: (user: AuthUser) => void;
}

export function LandingPage({
  authPort,
  onEnterGuestDemo,
  onAuthSuccess,
}: LandingPageProps) {
  const [authModalState, setAuthModalState] = useState<{
    open: boolean;
    tab: AuthModalTab;
    instanceKey: number;
  }>({ open: false, tab: 'login', instanceKey: 0 });
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [packingImgFailed, setPackingImgFailed] = useState(false);

  const cloudAvailable = authPort.isConfigured;

  const openAuthModal = (tab: AuthModalTab) => {
    setAuthModalState((prev) => ({
      open: true,
      tab,
      instanceKey: prev.instanceKey + 1,
    }));
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#18181B] flex flex-col">
      {/* Clean 3-Zone Top Bar with Login / Signup actions */}
      <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-sm border-b border-[#E5E0D8]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3 sm:gap-8">
          <a
            href="#top"
            className="flex items-center gap-2 text-base sm:text-lg font-bold tracking-tight text-[#18181B] whitespace-nowrap shrink-0"
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#1E4D3B] text-white shrink-0">
              <Compass className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-editorial">RotaKarton</span>
          </a>

          <nav
            aria-label="Ana gezinme"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]"
          >
            <a
              href="#ozellikler"
              className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Özellikler
            </a>
            <a
              href="#nasil-calisir"
              className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Nasıl Çalışır
            </a>
            <a
              href="#gizlilik"
              className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Gizlilik
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {cloudAvailable ? (
              <>
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-[#18181B] hover:text-[#1E4D3B] bg-white border border-[#E5E0D8] hover:border-[#1E4D3B]/45 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Giriş Yap
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('signup')}
                  className="px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1E4D3B] hover:bg-[#163A2C] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Kayıt Ol
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onEnterGuestDemo}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1E4D3B] hover:bg-[#163A2C] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Planlamaya Başla
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Clean, Spacious Editorial Hero — No Heavy Auth Form */}
        <section className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-10 pb-14 sm:pt-14 sm:pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-semibold tracking-wide text-[#1E4D3B]">
                Türkiye’nin 81 İli İçin Seyahat Planlayıcı
              </p>

              <h1
                className="font-editorial font-semibold tracking-tight text-[#18181B] leading-[1.08]"
                style={{
                  fontSize: 'clamp(2.1rem, 4.2vw, 3.6rem)',
                  textWrap: 'balance',
                }}
              >
                Gezi notlarını haritalı rotaya ve hazır bavula dönüştür.
              </h1>

              <p className="text-base sm:text-lg text-[#57534E] leading-relaxed max-w-xl">
                Günlük planını haritada düzenle, hava durumuna göre bavulunu hazırla ve tek tıkla A4 gezi kartını al.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onEnterGuestDemo}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1E4D3B] hover:bg-[#163A2C] rounded-xl transition-colors cursor-pointer"
                >
                  <span>Hemen Planlamaya Başla</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>

                <a
                  href="#ozellikler"
                  className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-[#57534E] hover:text-[#18181B] transition-colors"
                >
                  Nasıl Çalışır?
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-2xl overflow-hidden border border-[#E5E0D8] bg-[#EFECE6] aspect-[4/3] shadow-xs">
                {!heroImgFailed ? (
                  <img
                    src={heroCartographyImg}
                    alt="Türkiye haritası, seyahat defteri, pusula ve kahve ile hazırlanmış gezi planlama masası"
                    decoding="async"
                    fetchPriority="high"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#F3EFE8] to-[#E5E0D8] text-[#57534E] p-6">
                    <Compass className="w-8 h-8 text-[#1E4D3B]" />
                    <span className="text-sm font-medium text-center">
                      RotaKarton — 81 İl Seyahat Planlayıcı
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Capabilities — Clean End-User Language */}
        <section
          id="ozellikler"
          className="border-t border-[#E5E0D8] bg-white py-14 sm:py-16 lg:py-20"
        >
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 space-y-10">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold text-[#1E4D3B]">
                Öne Çıkan Özellikler
              </p>
              <h2
                className="font-editorial text-2xl sm:text-3xl font-semibold text-[#18181B] tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Harita, günlük program, bütçe ve bavul listesi tek ekranda.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
                <article className="bg-[#FAF8F5] border border-[#E5E0D8] rounded-2xl p-5 sm:p-6 space-y-2.5">
                  <div className="text-xs font-semibold text-[#1E4D3B] font-mono-tabular">
                    01. Harita &amp; 81 İl
                  </div>
                  <h3 className="text-lg font-semibold text-[#18181B]">
                    Gerçek Harita Konumları
                  </h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">
                    Türkiye’nin 81 ilinden seçim yap; her durak gerçek konumuyla haritada işaretlenir ve en verimli sıraya dizilir.
                  </p>
                </article>

                <article className="bg-[#FAF8F5] border border-[#E5E0D8] rounded-2xl p-5 sm:p-6 space-y-2.5">
                  <div className="text-xs font-semibold text-[#1E4D3B] font-mono-tabular">
                    02. Kişisel Tempo
                  </div>
                  <h3 className="text-lg font-semibold text-[#18181B]">
                    Sana Özel Esnek Planlama
                  </h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">
                    Ulaşımını, gezi temponu ve ilgi alanlarını hazır seçeneklerden seç veya kendi tercihlerini ekle.
                  </p>
                </article>

                <article className="bg-[#FAF8F5] border border-[#E5E0D8] rounded-2xl p-5 sm:p-6 space-y-2.5">
                  <div className="text-xs font-semibold text-[#1E4D3B] font-mono-tabular">
                    03. Kişisel Arşiv
                  </div>
                  <h3 className="text-lg font-semibold text-[#18181B]">
                    Tarihleriyle Saklanan Rotalar
                  </h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">
                    Geçmiş ve yaklaşan seyahatlerin gezi tarihleriyle hesabında saklanır; istediğin zaman açıp güncelleyebilirsin.
                  </p>
                </article>

                <article className="bg-[#FAF8F5] border border-[#E5E0D8] rounded-2xl p-5 sm:p-6 space-y-2.5">
                  <div className="text-xs font-semibold text-[#1E4D3B] font-mono-tabular">
                    04. Hava &amp; Bavul
                  </div>
                  <h3 className="text-lg font-semibold text-[#18181B]">
                    Hava Durumuna Uyarlanan Bavul
                  </h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">
                    Gideceğin şehrin hava tahminini tek tıkla bavuluna yansıt; gün sayısına göre eksik bırakmadan hazırlan.
                  </p>
                </article>
              </div>

              <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-[#E5E0D8] bg-[#FAF8F5] flex flex-col">
                <div className="relative flex-1 min-h-[240px] bg-[#EFECE6]">
                  {!packingImgFailed ? (
                    <img
                      src={packingFlatlayImg}
                      alt="Hafta sonu seyahati için düzenlenmiş kanvas çanta, yağmurluk, şemsiye ve gezi defteri"
                      loading="lazy"
                      decoding="async"
                      onError={() => setPackingImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-sm text-[#57534E] p-6">
                      Dinamik Bavul Planlayıcı
                    </div>
                  )}
                </div>
                <div className="p-5 bg-white border-t border-[#E5E0D8] space-y-1">
                  <p className="text-sm font-semibold text-[#18181B]">
                    Tek Tıkla A4 Gezi Kartı &amp; Paylaşım
                  </p>
                  <p className="text-xs text-[#57534E] leading-relaxed">
                    Rotanı, kısa notlarını ve bavul kontrol listeni sade bir A4 çıktıya dönüştür ya da tek bağlantıyla yol arkadaşlarınla paylaş.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: How It Works & Privacy */}
        <section
          id="nasil-calisir"
          className="border-t border-[#E5E0D8] bg-[#FAF8F5] py-14 sm:py-16"
        >
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <div className="lg:col-span-5 space-y-3" id="gizlilik">
              <p className="text-xs font-semibold text-[#1E4D3B]">
                Gizlilik Önceliğimiz
              </p>
              <h2
                className="font-editorial text-2xl font-semibold text-[#18181B] tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Planların sana özel kalır, hassas bilgilerin otomatik korunur.
              </h2>
              <p className="text-sm text-[#57534E] leading-relaxed">
                Notlarında yanlışlıkla kalan kimlik, telefon, kart veya rezervasyon bilgileri otomatik olarak gizlenir. Kayıtlı rotalarını yalnızca sen görebilirsin.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="bg-white border border-[#E5E0D8] rounded-xl p-5 space-y-2">
                <span className="text-xs font-semibold text-[#1E4D3B] font-mono-tabular">
                  Adım 01
                </span>
                <h3 className="text-sm font-semibold text-[#18181B]">
                  Şehrini ve Tarihini Seç
                </h3>
                <p className="text-xs text-[#57534E] leading-relaxed">
                  81 il arasından hedefini belirle, tarih aralığını gir, ulaşım ve ilgi alanlarını seç.
                </p>
              </div>

              <div className="bg-white border border-[#E5E0D8] rounded-xl p-5 space-y-2">
                <span className="text-xs font-semibold text-[#1E4D3B] font-mono-tabular">
                  Adım 02
                </span>
                <h3 className="text-sm font-semibold text-[#18181B]">
                  Haritada Sürükle ve Düzenle
                </h3>
                <p className="text-xs text-[#57534E] leading-relaxed">
                  Durakları günler arasında taşı, tek durağı alternatifle değiştir; standart, uydu veya arazi görünümünde incele.
                </p>
              </div>

              <div className="bg-white border border-[#E5E0D8] rounded-xl p-5 space-y-2">
                <span className="text-xs font-semibold text-[#1E4D3B] font-mono-tabular">
                  Adım 03
                </span>
                <h3 className="text-sm font-semibold text-[#18181B]">
                  Kaydet &amp; A4 Çıktı Al
                </h3>
                <p className="text-xs text-[#57534E] leading-relaxed">
                  Rotanı hesabına kaydet, hava tahminine göre bavulunu tamamla ve yola çık.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E5E0D8] bg-white">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#57534E]">
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-[#1E4D3B]" aria-hidden="true" />
            <span>RotaKarton — Türkiye’nin 81 İli İçin Seyahat Planlayıcı</span>
          </div>
          <span>81 İl · Akıllı Harita · Dinamik Bavul</span>
        </div>
      </footer>

      {authModalState.open && (
        <Suspense fallback={null}>
          <AuthModal
            key={authModalState.instanceKey}
            isOpen={authModalState.open}
            initialTab={authModalState.tab}
            authPort={authPort}
            onClose={() =>
              setAuthModalState((prev) => ({ ...prev, open: false }))
            }
            onAuthSuccess={onAuthSuccess}
          />
        </Suspense>
      )}
    </div>
  );
}
