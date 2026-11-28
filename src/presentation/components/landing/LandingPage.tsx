import { useState } from 'react';
import {
  ArrowRight,
  Compass,
  Loader2,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import heroCartographyImg from '@/assets/images/hero-cartography.jpg';
import packingFlatlayImg from '@/assets/images/packing-flatlay.jpg';
import type { AuthUser } from '../../../domain/entities/trip';
import type { IAuthPort } from '../../../domain/ports/authPort';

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
  const [authTab, setAuthTab] = useState<'login' | 'signup'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [packingImgFailed, setPackingImgFailed] = useState(false);

  const cloudAvailable = authPort.isConfigured;

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setGoogleLoading(true);
    try {
      const user = await authPort.signInWithGoogle();
      toast.success(
        `Hoş geldin${user.displayName ? `, ${user.displayName}` : ''}! Kişisel rota arşivin hazır.`,
      );
      onAuthSuccess(user);
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Giriş sırasında bir sorun oluştu.';
      setAuthError(msg);
      toast.error(msg);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      const msg = 'Lütfen geçerli bir e-posta adresi gir.';
      setAuthError(msg);
      toast.warning(msg);
      return;
    }

    if (password.length < 6) {
      const msg = 'Şifren en az 6 karakter uzunluğunda olmalıdır.';
      setAuthError(msg);
      toast.warning(msg);
      return;
    }

    if (authTab === 'signup') {
      if (displayName.trim().length < 2) {
        const msg = 'Lütfen en az 2 karakterlik bir ad veya takma ad gir.';
        setAuthError(msg);
        toast.warning(msg);
        return;
      }
      if (password !== confirmPassword) {
        const msg = 'Girdiğin şifreler birbiriyle eşleşmiyor.';
        setAuthError(msg);
        toast.warning(msg);
        return;
      }
    }

    setSubmitting(true);
    try {
      if (authTab === 'signup') {
        const { user, verificationEmailSent } = await authPort.signUpWithEmail(
          cleanEmail,
          password,
          displayName,
        );
        if (verificationEmailSent) {
          toast.success(
            'Hesabın oluşturuldu! Bulut kaydı açmak için e-postana gönderilen doğrulama bağlantısına tıkla.',
            { duration: 6000 },
          );
        } else {
          toast.success('Hesabın oluşturuldu ve giriş yapıldı.');
        }
        onAuthSuccess(user);
      } else {
        const user = await authPort.signInWithEmail(cleanEmail, password);
        toast.success(
          `Tekrar hoş geldin${user.displayName ? `, ${user.displayName}` : ''}!`,
        );
        onAuthSuccess(user);
      }
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Giriş sırasında bir sorun oluştu.';
      setAuthError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#18181B] flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-sm border-b border-[#E5E0D8]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#top"
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#18181B] whitespace-nowrap shrink-0"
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

          <div className="shrink-0">
            {cloudAvailable ? (
              <a
                href="#giris-panel"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1E4D3B] hover:bg-[#163A2C] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Giriş Yap
              </a>
            ) : (
              <button
                type="button"
                onClick={onEnterGuestDemo}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1E4D3B] hover:bg-[#163A2C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Çalışma Masasını Aç
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-8 pb-12 sm:pt-10 sm:pb-14 lg:pt-14 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Column: Editorial Headline + Visual Proof */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-7">
              <div className="space-y-5">
                <p className="text-xs font-medium text-[#57534E]">
                  Türkiye’nin 81 ili · OpenStreetMap doğrulamalı · Kişiye özel gizli arşiv
                </p>

                <h1
                  className="font-editorial font-semibold tracking-tight text-[#18181B] leading-[1.08]"
                  style={{
                    fontSize: 'clamp(2rem, 4vw, 3.5rem)',
                    textWrap: 'balance',
                  }}
                >
                  Dağınık gezi notlarını doğrulanmış harita rotasına ve akıllı bavula dönüştür.
                </h1>

                <p className="text-sm sm:text-base text-[#57534E] leading-relaxed max-w-2xl">
                  RotaKarton, Türkiye’nin 81 ili için semt bazlı sürükle-bırak günlük rota masası, canlı Open-Meteo hava tahmini, kural tabanlı bavul listesi ve 1 sayfalık A4 gezi kartını tek çalışma alanında toplar. Eski rotaların ve tarihlerin yalnızca sana özel, gizlilik esaslı bulut kasanda saklanır.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <button
                    type="button"
                    onClick={onEnterGuestDemo}
                    className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#1E4D3B] bg-white border border-[#1E4D3B]/35 hover:border-[#1E4D3B] rounded-lg transition-colors cursor-pointer"
                  >
                    <span className="hidden sm:inline">
                      Giriş Yapmadan Örnek Eskişehir Rotasını İncele
                    </span>
                    <span className="sm:hidden">
                      Örnek Eskişehir Rotasını İncele
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="relative rounded-2xl overflow-hidden border border-[#E5E0D8] bg-[#EFECE6] aspect-[16/9]">
                {!heroImgFailed ? (
                  <img
                    src={heroCartographyImg}
                    alt="Türkiye haritası, keten seyahat defteri, pirinç pusula ve filtre kahve ile hazırlanmış gezi planlama masası"
                    decoding="async"
                    fetchPriority="high"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#F3EFE8] to-[#E5E0D8] text-[#57534E] p-6">
                    <Compass className="w-8 h-8 text-[#1E4D3B]" />
                    <span className="text-sm font-medium text-center">
                      RotaKarton — 81 İl Etkileşimli Harita Çalışma Masası
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Auth Card */}
            <div
              id="giris-panel"
              className="lg:col-span-5 flex flex-col justify-center"
            >
              <div className="bg-white border border-[#E5E0D8] rounded-2xl p-5 sm:p-8 space-y-6">
                <div className="space-y-1.5">
                  <h2 className="font-editorial text-2xl font-semibold text-[#18181B] tracking-tight">
                    {!cloudAvailable
                      ? 'Tarayıcı İçi Çalışma Masası'
                      : authTab === 'login'
                        ? 'Kişisel Rota Masana Giriş Yap'
                        : 'Ücretsiz Hesap Oluştur'}
                  </h2>
                  <p className="text-xs text-[#57534E] leading-relaxed">
                    {cloudAvailable
                      ? 'Eski rotalarını, gezi tarihlerini ve bavul listelerini yalnızca kendi hesabına özel olarak güvenle sakla.'
                      : 'Bu kurulumda bulut kimlik doğrulama değişkenleri tanımlanmamış; tüm rota ve bavul özellikleri yerel olarak tarayıcında tam kapasite çalışır.'}
                  </p>
                </div>

                {!cloudAvailable ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E5E0D8] text-xs text-[#57534E] leading-relaxed space-y-2">
                      <p className="font-semibold text-[#18181B]">
                        Sıfır Kayıt · Yerel Gizlilik Modu Aktif
                      </p>
                      <p>
                        Planların tarayıcı belleğinde saklanır, tek tıkla sunucusuz{' '}
                        <code className="font-mono-tabular font-semibold">#plan</code>{' '}
                        linkiyle paylaşılabilir veya A4 PDF olarak yazdırılabilir.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onEnterGuestDemo}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#1E4D3B] hover:bg-[#163A2C] rounded-xl transition-colors cursor-pointer"
                    >
                      <span>Çalışma Masasını Başlat</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div
                      role="tablist"
                      aria-label="Üyelik işlemi seçimi"
                      className="grid grid-cols-2 gap-1 p-1 bg-[#FAF8F5] border border-[#E5E0D8] rounded-xl"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={authTab === 'login'}
                        onClick={() => {
                          setAuthTab('login');
                          setAuthError(null);
                        }}
                        className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                          authTab === 'login'
                            ? 'bg-white text-[#1E4D3B] shadow-xs'
                            : 'text-[#57534E] hover:text-[#18181B]'
                        }`}
                      >
                        Giriş Yap
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={authTab === 'signup'}
                        onClick={() => {
                          setAuthTab('signup');
                          setAuthError(null);
                        }}
                        className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                          authTab === 'signup'
                            ? 'bg-white text-[#1E4D3B] shadow-xs'
                            : 'text-[#57534E] hover:text-[#18181B]'
                        }`}
                      >
                        Kayıt Ol
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={googleLoading || submitting}
                      onClick={() => void handleGoogleSignIn()}
                      data-testid="google-signin-btn"
                      className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-[#18181B] bg-[#FAF8F5] hover:bg-[#F3EFE8] border border-[#E5E0D8] rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {googleLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin text-[#1E4D3B]" />
                      ) : (
                        <svg
                          className="w-4 h-4 shrink-0"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path
                            fill="#4285F4"
                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                          />
                        </svg>
                      )}
                      <span>Google Hesabı ile Devam Et</span>
                    </button>

                    <div className="relative flex items-center py-1">
                      <div className="flex-1 border-t border-[#EFECE6]" />
                      <span className="px-3 text-[11px] font-medium text-[#78716C]">
                        veya e-posta ve şifre ile
                      </span>
                      <div className="flex-1 border-t border-[#EFECE6]" />
                    </div>

                    <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-4">
                      {authTab === 'signup' && (
                        <div className="space-y-1.5">
                          <label
                            htmlFor="auth-display-name"
                            className="block text-xs font-semibold text-[#18181B]"
                          >
                            Ad veya Takma Ad
                          </label>
                          <div className="relative">
                            <UserIcon className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="auth-display-name"
                              type="text"
                              autoComplete="name"
                              required
                              placeholder="Örn: Deniz"
                              value={displayName}
                              onChange={(e) => setDisplayName(e.target.value)}
                              className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#1E4D3B]"
                            />
                          </div>
                        </div>
                      )}

                      <div className="space-y-1.5">
                        <label
                          htmlFor="auth-email"
                          className="block text-xs font-semibold text-[#18181B]"
                        >
                          E-posta Adresi
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="auth-email"
                            type="email"
                            autoComplete="email"
                            required
                            placeholder="ornek@eposta.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#1E4D3B]"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="auth-password"
                          className="block text-xs font-semibold text-[#18181B]"
                        >
                          Şifre
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="auth-password"
                            type="password"
                            autoComplete={
                              authTab === 'signup'
                                ? 'new-password'
                                : 'current-password'
                            }
                            required
                            minLength={6}
                            placeholder="En az 6 karakter"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#1E4D3B]"
                          />
                        </div>
                      </div>

                      {authTab === 'signup' && (
                        <div className="space-y-1.5">
                          <label
                            htmlFor="auth-password-confirm"
                            className="block text-xs font-semibold text-[#18181B]"
                          >
                            Şifre Tekrar
                          </label>
                          <div className="relative">
                            <Lock className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="auth-password-confirm"
                              type="password"
                              autoComplete="new-password"
                              required
                              minLength={6}
                              placeholder="Şifreni tekrar yaz"
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#1E4D3B]"
                            />
                          </div>
                        </div>
                      )}

                      {authError && (
                        <div
                          role="alert"
                          className="p-3 rounded-lg bg-[#C2593F]/10 border border-[#C2593F]/30 text-xs font-medium text-[#9A3412] leading-relaxed"
                        >
                          {authError}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={submitting || googleLoading}
                        data-testid="email-auth-submit"
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1E4D3B] hover:bg-[#163A2C] rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        {submitting && (
                          <Loader2
                            className="w-4 h-4 animate-spin"
                            aria-hidden="true"
                          />
                        )}
                        {authTab === 'login'
                          ? 'E-posta ile Giriş Yap'
                          : 'Hesap Oluştur ve Başla'}
                      </button>
                    </form>
                  </>
                )}

                <p className="text-[11px] text-[#78716C] leading-relaxed flex items-start gap-2 pt-1 border-t border-[#F0ECE4]">
                  <ShieldCheck className="w-4 h-4 text-[#1E4D3B] shrink-0 mt-0.5" />
                  <span>
                    Her kullanıcının rotaları yalnızca kendi UID’si altında izole edilir; başka kullanıcılar veya üçüncü taraflar rotalarını göremez.
                  </span>
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Capabilities */}
        <section
          id="ozellikler"
          className="border-t border-[#E5E0D8] bg-white py-14 sm:py-16 lg:py-20"
        >
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 space-y-10">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-medium text-[#1E4D3B]">
                Çalışma Masası Mimarisi
              </p>
              <h2
                className="font-editorial text-2xl sm:text-3xl font-semibold text-[#18181B] tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Sohbet penceresi değil, doğrulanmış gerçek mekanlarla çalışan etkileşimli seyahat masası.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
                <article className="bg-[#FAF8F5] border border-[#E5E0D8] rounded-2xl p-5 sm:p-6 space-y-2.5">
                  <div className="text-xs font-semibold text-[#1E4D3B] font-mono-tabular">
                    01. Harita &amp; 81 İl
                  </div>
                  <h3 className="text-lg font-semibold text-[#18181B]">
                    Doğrulanmış OpenStreetMap Pinleri
                  </h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">
                    Türkiye’nin 81 ilinden seçim yap; her durak Nominatim ile gerçek koordinatlarına göre haritada doğrulanır, uydurma pin üretilmez.
                  </p>
                </article>

                <article className="bg-[#FAF8F5] border border-[#E5E0D8] rounded-2xl p-5 sm:p-6 space-y-2.5">
                  <div className="text-xs font-semibold text-[#1E4D3B] font-mono-tabular">
                    02. Sıfır Halüsinasyon
                  </div>
                  <h3 className="text-lg font-semibold text-[#18181B]">
                    Esnek Ama Denetimli Parametreler
                  </h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">
                    Ulaşım, tempo ve temaları hazır seçeneklerden seçebilir veya elle yazabilirsin. Alakasız girdiler akıllı denetimle engellenir.
                  </p>
                </article>

                <article className="bg-[#FAF8F5] border border-[#E5E0D8] rounded-2xl p-5 sm:p-6 space-y-2.5">
                  <div className="text-xs font-semibold text-[#1E4D3B] font-mono-tabular">
                    03. Kişisel Rota Arşivi
                  </div>
                  <h3 className="text-lg font-semibold text-[#18181B]">
                    Tarihleriyle Saklanan Özel Rotalar
                  </h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">
                    Geçmiş ve yaklaşan seyahatlerin gezi tarihleriyle birlikte hesabında saklanır; istediğin zaman açıp güncelleyebilirsin.
                  </p>
                </article>

                <article className="bg-[#FAF8F5] border border-[#E5E0D8] rounded-2xl p-5 sm:p-6 space-y-2.5">
                  <div className="text-xs font-semibold text-[#1E4D3B] font-mono-tabular">
                    04. Canlı Hava &amp; Bavul
                  </div>
                  <h3 className="text-lg font-semibold text-[#18181B]">
                    Hava Durumuna Uyarlanan Dinamik Bavul
                  </h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">
                    Open-Meteo tahminini tek tıkla bavul kurallarına aktar, gün sayısına göre deterministik hazırlık listeni oluştur.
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
                    Tek Tıkla 1 Sayfalık A4 Gezi Kartı &amp; PDF
                  </p>
                  <p className="text-xs text-[#57534E] leading-relaxed">
                    Rota, mahalle notları ve bavul kontrol listeni sade bir A4 çıktıya dönüştür veya gizli #plan bağlantısıyla arkadaşlarınla paylaş.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: How It Works & Privacy Guarantee */}
        <section
          id="nasil-calisir"
          className="border-t border-[#E5E0D8] bg-[#FAF8F5] py-14 sm:py-16"
        >
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <div className="lg:col-span-5 space-y-3" id="gizlilik">
              <p className="text-xs font-medium text-[#1E4D3B]">
                Gizlilik ve Doğrulama İlkesi
              </p>
              <h2
                className="font-editorial text-2xl font-semibold text-[#18181B] tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Kişisel verin sızmaz; hassas notlar yapay zekaya ulaşmadan yerel olarak maskelenir.
              </h2>
              <p className="text-sm text-[#57534E] leading-relaxed">
                TC Kimlik, telefon, IBAN veya PNR kodu yanlışlıkla notlarında kalırsa gönderim öncesi tarayıcında otomatik olarak temizlenir. Kayıtlı rotaların yalnızca doğrulanmış hesabınla erişilebilen güvenlik kurallarıyla korunur.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="bg-white border border-[#E5E0D8] rounded-xl p-5 space-y-2">
                <span className="text-xs font-semibold text-[#1E4D3B] font-mono-tabular">
                  Adım 01
                </span>
                <h3 className="text-sm font-semibold text-[#18181B]">
                  İlini, Tarihini ve Kısıtlarını Seç
                </h3>
                <p className="text-xs text-[#57534E] leading-relaxed">
                  81 il listesinden hedefini belirle, tarih aralığını gir, hazır veya özel ulaşım, tempo ve temalarını ekle.
                </p>
              </div>

              <div className="bg-white border border-[#E5E0D8] rounded-xl p-5 space-y-2">
                <span className="text-xs font-semibold text-[#1E4D3B] font-mono-tabular">
                  Adım 02
                </span>
                <h3 className="text-sm font-semibold text-[#18181B]">
                  Haritada Sürükle, Bırak ve Doğrula
                </h3>
                <p className="text-xs text-[#57534E] leading-relaxed">
                  Durakları günler arasında taşı, tek durağı alternatifle değiştir; uydu, topoğrafik veya OSM katmanında incele.
                </p>
              </div>

              <div className="bg-white border border-[#E5E0D8] rounded-xl p-5 space-y-2">
                <span className="text-xs font-semibold text-[#1E4D3B] font-mono-tabular">
                  Adım 03
                </span>
                <h3 className="text-sm font-semibold text-[#18181B]">
                  Hesabına Kaydet &amp; A4 Çıktı Al
                </h3>
                <p className="text-xs text-[#57534E] leading-relaxed">
                  Rotanı tarihleriyle bulut arşivine kaydet, hava tahminine göre bavulunu tamamla ve yola çık.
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
            <span>RotaKarton — 81 İl İçin Gizlilik Odaklı Seyahat Çalışma Masası</span>
          </div>
          <span>OpenStreetMap · Open-Meteo · Gizlilik Odaklı Bulut Arşivi</span>
        </div>
      </footer>
    </div>
  );
}
