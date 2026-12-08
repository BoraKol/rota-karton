import {
  Briefcase,
  Cloud,
  Compass,
  FileText,
  FolderOpen,
  Home,
  Loader2,
  LogIn,
  LogOut,
  Map as MapIcon,
  Plus,
  Share2,
} from 'lucide-react';
import type { AuthUser, WorkspaceView } from '../../../domain/entities/trip';

interface WorkspaceHeaderProps {
  activeView: WorkspaceView;
  authUser: AuthUser | null;
  isCloudAuthConfigured: boolean;
  savedTripsCount: number;
  packingProgressPct: number;
  isSavingToCloud: boolean;
  onChangeView: (view: WorkspaceView) => void;
  onOpenSavedDrawer: () => void;
  onSaveToCloud: () => void;
  onOpenAuthModal: () => void;
  onBackToLanding: () => void;
  onCopyShareLink: () => void;
  onOpenSetupModal: () => void;
  onSignOut: () => void;
}

const VIEW_TABS: ReadonlyArray<{
  id: WorkspaceView;
  desktopLabel: string;
  mobileLabel: string;
  Icon: typeof MapIcon;
}> = [
  {
    id: 'route',
    desktopLabel: 'Rota & Harita',
    mobileLabel: 'Rota & Harita',
    Icon: MapIcon,
  },
  {
    id: 'packing',
    desktopLabel: 'Dinamik Bavul',
    mobileLabel: 'Bavul',
    Icon: Briefcase,
  },
  {
    id: 'card',
    desktopLabel: 'Gezi Kartı (A4 PDF)',
    mobileLabel: 'Gezi Kartı',
    Icon: FileText,
  },
];

export function WorkspaceHeader({
  activeView,
  authUser,
  isCloudAuthConfigured,
  savedTripsCount,
  packingProgressPct,
  isSavingToCloud,
  onChangeView,
  onOpenSavedDrawer,
  onSaveToCloud,
  onOpenAuthModal,
  onBackToLanding,
  onCopyShareLink,
  onOpenSetupModal,
  onSignOut,
}: WorkspaceHeaderProps) {
  return (
    <>
      <header className="no-print sticky top-0 z-50 bg-[#FAF8F5]/95 backdrop-blur-sm border-b border-[#E5E0D8]">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-15 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              if (!authUser) {
                onBackToLanding();
              } else {
                onChangeView('route');
              }
            }}
            title={!authUser ? 'Ana sayfaya dön' : 'Rota görünümüne dön'}
            className="flex items-center gap-2 text-left cursor-pointer shrink-0 min-w-0"
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#1E4D3B] text-white shrink-0">
              <Compass className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-editorial text-base sm:text-lg font-bold tracking-tight text-[#18181B] whitespace-nowrap">
              RotaKarton
            </span>
          </button>

          {/* Desktop Workspace View Switcher */}
          <nav
            aria-label="Çalışma Masası Görünümleri"
            className="hidden md:flex items-center gap-1 p-1 bg-[#EFECE6] rounded-lg shrink-0"
          >
            {VIEW_TABS.map(({ id, desktopLabel, Icon }) => (
              <button
                key={id}
                type="button"
                aria-current={activeView === id ? 'page' : undefined}
                onClick={() => onChangeView(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === id
                    ? 'bg-white text-[#1E4D3B] shadow-xs'
                    : 'text-[#57534E] hover:text-[#18181B]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {desktopLabel}
                {id === 'packing' && packingProgressPct > 0 && (
                  <span
                    className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] leading-none font-mono-tabular font-semibold ${
                      activeView === id
                        ? 'bg-[#1E4D3B]/10 text-[#1E4D3B]'
                        : 'bg-white/80 text-[#1E4D3B]'
                    }`}
                  >
                    {packingProgressPct === 100 ? '✓' : `%${packingProgressPct}`}
                  </span>
                )}
              </button>
            ))}
          </nav>

          {/* Action Buttons (Mobile & Desktop Ergonomic) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {authUser ? (
              <>
                <button
                  type="button"
                  onClick={onOpenSavedDrawer}
                  aria-label={`Kayıtlı rotalarım (${savedTripsCount})`}
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold text-[#18181B] bg-white border border-[#E5E0D8] hover:border-[#1E4D3B]/50 hover:text-[#1E4D3B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FolderOpen
                    className="w-3.5 h-3.5 text-[#1E4D3B]"
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">
                    Rotalarım ({savedTripsCount})
                  </span>
                  <span className="sm:hidden font-mono-tabular">
                    {savedTripsCount}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isSavingToCloud}
                  onClick={onSaveToCloud}
                  aria-label="Aktif rotayı bulut arşivine kaydet"
                  title="Aktif rotayı kişisel arşivine kaydet"
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold text-[#1E4D3B] bg-[#1E4D3B]/8 hover:bg-[#1E4D3B]/14 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
                >
                  {isSavingToCloud ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span className="hidden xl:inline">Kaydet</span>
                </button>
              </>
            ) : (
              isCloudAuthConfigured && (
                <button
                  type="button"
                  onClick={onOpenAuthModal}
                  aria-label="Hesabına giriş yap"
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold text-[#1E4D3B] bg-white border border-[#1E4D3B]/35 hover:border-[#1E4D3B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Giriş Yap</span>
                </button>
              )
            )}

            <button
              type="button"
              onClick={onCopyShareLink}
              aria-label="Paylaşım bağlantısını kopyala"
              title="Paylaşım bağlantısını kopyala"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold text-[#18181B] bg-white border border-[#E5E0D8] hover:border-[#1E4D3B]/50 hover:text-[#1E4D3B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Paylaş</span>
            </button>

            <button
              type="button"
              onClick={onOpenSetupModal}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs font-semibold text-white bg-[#1E4D3B] hover:bg-[#163A2C] hover:shadow-[0_4px_12px_-4px_rgba(30,77,59,0.45)] active:scale-[0.98] rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">Yeni Rota / Not Yapıştır</span>
              <span className="lg:hidden">Yeni Rota</span>
            </button>

            {authUser ? (
              <button
                type="button"
                onClick={onSignOut}
                title={`Çıkış yap (${authUser.email || ''})`}
                aria-label="Hesaptan çıkış yap"
                className="p-2 text-[#57534E] hover:text-[#C2593F] bg-white border border-[#E5E0D8] rounded-lg transition-colors shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onBackToLanding}
                title="Ana sayfaya dön"
                aria-label="Ana sayfaya dön"
                className="p-2 text-[#57534E] hover:text-[#1E4D3B] bg-white border border-[#E5E0D8] hover:border-[#1E4D3B]/45 rounded-lg transition-colors shrink-0 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile View Switcher */}
      <div className="no-print md:hidden sticky top-[60px] sm:top-16 z-40 border-b border-[#E5E0D8] bg-white/95 backdrop-blur-sm px-3 py-2">
        <div
          role="tablist"
          aria-label="Mobil görünüm seçici"
          className="grid grid-cols-3 gap-1 p-1 bg-[#FAF8F5] rounded-lg border border-[#E5E0D8]"
        >
          {VIEW_TABS.map(({ id, mobileLabel, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeView === id}
              onClick={() => onChangeView(id)}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                activeView === id
                  ? 'bg-[#1E4D3B] text-white'
                  : 'text-[#57534E]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{mobileLabel}</span>
              {id === 'packing' && packingProgressPct > 0 && (
                <span
                  className={`px-1 py-0.5 rounded-full text-[10px] leading-none font-mono-tabular font-semibold ${
                    activeView === id
                      ? 'bg-white/20 text-white'
                      : 'bg-[#1E4D3B]/10 text-[#1E4D3B]'
                  }`}
                >
                  {packingProgressPct === 100 ? '✓' : `%${packingProgressPct}`}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
