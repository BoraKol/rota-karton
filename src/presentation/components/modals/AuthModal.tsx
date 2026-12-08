import { useEffect, useState } from 'react';
import {
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import type { AuthUser } from '../../../domain/entities/trip';
import type { IAuthPort } from '../../../domain/ports/authPort';

export type AuthModalTab = 'login' | 'signup';

interface AuthModalProps {
  isOpen: boolean;
  initialTab: AuthModalTab;
  authPort: IAuthPort;
  onClose: () => void;
  onAuthSuccess: (user: AuthUser) => void;
}

export function AuthModal({
  isOpen,
  initialTab,
  authPort,
  onClose,
  onAuthSuccess,
}: AuthModalProps) {
  const [authTab, setAuthTab] = useState<AuthModalTab>(initialTab);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting && !googleLoading) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, submitting, googleLoading, onClose]);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setGoogleLoading(true);
    try {
      const user = await authPort.signInWithGoogle();
      toast.success(
        `Hoş geldin${user.displayName ? `, ${user.displayName}` : ''}! Kişisel rota arşivin hazır.`,
      );
      onAuthSuccess(user);
      onClose();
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

    if (password.length < 8) {
      const msg = 'Şifren en az 8 karakter uzunluğunda olmalıdır.';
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
            'Hesabın oluşturuldu! Rotalarını kaydetmek için e-postana gönderilen doğrulama bağlantısına tıkla.',
            { duration: 6000 },
          );
        } else {
          toast.success('Hesabın oluşturuldu ve giriş yapıldı.');
        }
        onAuthSuccess(user);
        onClose();
      } else {
        const user = await authPort.signInWithEmail(cleanEmail, password);
        toast.success(
          `Tekrar hoş geldin${user.displayName ? `, ${user.displayName}` : ''}!`,
        );
        onAuthSuccess(user);
        onClose();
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
    <div
      className="rk-fade-in fixed inset-0 z-[1100] flex items-end sm:items-center justify-center bg-[#18181B]/45 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting && !googleLoading) {
          onClose();
        }
      }}
    >
      <div className="rk-dialog-in w-full sm:max-w-md max-h-[92dvh] bg-white border border-[#E5E0D8] rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-y-auto">
        <div className="p-5 sm:p-7 space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <h2
                id="auth-modal-title"
                className="font-editorial text-2xl font-semibold text-[#18181B] tracking-tight"
              >
                {authTab === 'login' ? 'Tekrar Hoş Geldin' : 'Ücretsiz Hesap Oluştur'}
              </h2>
              <p className="text-xs text-[#57534E] leading-relaxed">
                Rotalarını, seyahat tarihlerini ve bavul listelerini hesabında güvenle sakla.
              </p>
            </div>
            <button
              type="button"
              disabled={submitting || googleLoading}
              aria-label="Giriş penceresini kapat"
              onClick={onClose}
              className="p-1.5 -mr-1 text-[#57534E] hover:text-[#18181B] rounded-lg hover:bg-[#E5E0D8]/50 disabled:opacity-40 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Auth Mode Switcher */}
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

          {/* Google Sign-In */}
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
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
            <span>Google ile Devam Et</span>
          </button>

          <div className="relative flex items-center py-0.5">
            <div className="flex-1 border-t border-[#EFECE6]" />
            <span className="px-3 text-[11px] font-medium text-[#78716C]">
              veya e-posta ile
            </span>
            <div className="flex-1 border-t border-[#EFECE6]" />
          </div>

          <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3.5">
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
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-[#18181B]"
                >
                  Şifre
                </label>
                {authTab === 'signup' && password.length > 0 && (
                  <span
                    className={`text-[11px] font-mono-tabular font-medium ${
                      password.length >= 8 ? 'text-[#1E4D3B]' : 'text-[#78716C]'
                    }`}
                  >
                    {password.length}/8+ karakter
                  </span>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={
                    authTab === 'signup' ? 'new-password' : 'current-password'
                  }
                  required
                  minLength={8}
                  placeholder="En az 8 karakter"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-10 py-2.5 text-sm bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#1E4D3B]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#78716C] hover:text-[#18181B] rounded-md transition-colors cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {authTab === 'signup' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="auth-password-confirm"
                    className="block text-xs font-semibold text-[#18181B]"
                  >
                    Şifre Tekrar
                  </label>
                  {confirmPassword.length > 0 && (
                    <span
                      className={`text-[11px] font-medium ${
                        password === confirmPassword
                          ? 'text-[#1E4D3B]'
                          : 'text-[#C2593F]'
                      }`}
                    >
                      {password === confirmPassword
                        ? 'Şifreler eşleşiyor'
                        : 'Şifreler eşleşmiyor'}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-password-confirm"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    placeholder="Şifreni tekrar yaz"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-9 pr-10 py-2.5 text-sm bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#1E4D3B]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword
                        ? 'Şifre tekrarını gizle'
                        : 'Şifre tekrarını göster'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#78716C] hover:text-[#18181B] rounded-md transition-colors cursor-pointer"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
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
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              )}
              {authTab === 'login' ? 'Giriş Yap' : 'Hesap Oluştur'}
            </button>
          </form>

          <p className="text-[11px] text-[#78716C] leading-relaxed flex items-start gap-2 pt-2 border-t border-[#F0ECE4]">
            <ShieldCheck className="w-4 h-4 text-[#1E4D3B] shrink-0 mt-0.5" />
            <span>
              Rotaların ve seyahat tarihlerin yalnızca senin hesabına özel olarak saklanır; başkaları tarafından görüntülenemez.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
