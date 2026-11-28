import { MailCheck } from 'lucide-react';

interface EmailVerificationBannerProps {
  email: string | null;
  checkingVerify: boolean;
  onRefreshVerification: () => void;
  onResendVerification: () => void;
}

export function EmailVerificationBanner({
  email,
  checkingVerify,
  onRefreshVerification,
  onResendVerification,
}: EmailVerificationBannerProps) {
  return (
    <div className="no-print bg-[#C2593F]/8 border-b border-[#C2593F]/25 px-4 sm:px-6 py-2.5">
      <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-[#7C2D12]">
        <div className="flex items-center gap-2 min-w-0">
          <MailCheck className="w-4 h-4 text-[#C2593F] shrink-0" aria-hidden="true" />
          <span className="leading-snug">
            Bulut rota arşivini etkinleştirmek için{' '}
            <strong>{email}</strong> adresine gönderilen doğrulama bağlantısını onayla.
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={checkingVerify}
            onClick={onRefreshVerification}
            className="px-2.5 py-1.5 font-semibold text-white bg-[#1E4D3B] hover:bg-[#163A2C] rounded-md disabled:opacity-50 cursor-pointer"
          >
            {checkingVerify ? 'Kontrol Ediliyor...' : 'Doğrulamayı Kontrol Et'}
          </button>
          <button
            type="button"
            onClick={onResendVerification}
            className="px-2.5 py-1.5 font-medium text-[#7C2D12] underline underline-offset-2 cursor-pointer"
          >
            Tekrar Gönder
          </button>
        </div>
      </div>
    </div>
  );
}
