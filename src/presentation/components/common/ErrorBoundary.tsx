import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

function sanitizeUiErrorMessage(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'Beklenmeyen bir uygulama hatası oluştu.';
  // Guard against leaking raw serialized JSON payloads into UI
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    return 'Veri erişimi sırasında beklenmeyen bir hata oluştu.';
  }
  return trimmed.slice(0, 200);
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: sanitizeUiErrorMessage(error.message),
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('RotaKarton ErrorBoundary:', error, info.componentStack);
    }
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-4 sm:p-6 text-[#18181B]">
          <div className="max-w-md w-full bg-white border border-[#E5E0D8] rounded-2xl p-6 space-y-4 shadow-xs">
            <h1 className="text-xl font-semibold text-[#18181B]">
              Bir şeyler ters gitti
            </h1>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Oturum veya veri erişimi sırasında beklenmeyen bir hata oluştu. Sayfayı yenileyebilir veya çalışma masasına dönebilirsin.
            </p>
            <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#EFECE6] text-xs font-mono-tabular text-[#57534E] break-words">
              {this.state.errorMessage}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1E4D3B] hover:bg-[#163A2C] rounded-lg cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                Tekrar Dene
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 text-xs font-medium text-[#57534E] hover:text-[#18181B] border border-[#E5E0D8] rounded-lg cursor-pointer"
              >
                Sayfayı Yenile
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
