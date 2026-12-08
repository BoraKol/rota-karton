import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, List, Map as MapIcon, Columns2 } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { useAuthSession } from './application/hooks/useAuthSession';
import { useSavedTrips } from './application/hooks/useSavedTrips';
import { useTripWorkbench } from './application/hooks/useTripWorkbench';
import type { StopCategory } from './domain/entities/trip';
import { DEFAULT_DAILY_BUDGET_TRY } from './domain/services/budgetEngine';
import { getPackingProgress } from './domain/services/packingEngine';
import { BudgetTrackerCard } from './presentation/components/budget/BudgetTrackerCard';
import { ScrollToTopButton } from './presentation/components/common/ScrollToTopButton';
import { ItineraryTimeline } from './presentation/components/itinerary/ItineraryTimeline';
import { LandingPage } from './presentation/components/landing/LandingPage';
import { EmailVerificationBanner } from './presentation/components/layout/EmailVerificationBanner';
import { TripSummaryBar } from './presentation/components/layout/TripSummaryBar';
import { WorkspaceHeader } from './presentation/components/layout/WorkspaceHeader';
import { WeatherSummaryCard } from './presentation/components/weather/WeatherSummaryCard';

// Code-split heavy views and interactive modals for minimal initial JS payload
const TripMap = lazy(() =>
  import('./presentation/components/map/TripMap').then((m) => ({
    default: m.TripMap,
  })),
);
const PackingPlanner = lazy(() =>
  import('./presentation/components/packing/PackingPlanner').then((m) => ({
    default: m.PackingPlanner,
  })),
);
const PrintableTripCard = lazy(() =>
  import('./presentation/components/card/PrintableTripCard').then((m) => ({
    default: m.PrintableTripCard,
  })),
);
const TripSetupModal = lazy(() =>
  import('./presentation/components/modals/TripSetupModal').then((m) => ({
    default: m.TripSetupModal,
  })),
);
const SavedTripsDrawer = lazy(() =>
  import('./presentation/components/modals/SavedTripsDrawer').then((m) => ({
    default: m.SavedTripsDrawer,
  })),
);
const AuthModal = lazy(() =>
  import('./presentation/components/modals/AuthModal').then((m) => ({
    default: m.AuthModal,
  })),
);

type MobileRoutePane = 'both' | 'list' | 'map';

function SectionFallback({ label }: { label: string }) {
  return (
    <div className="bg-white border border-[#E5E0D8] rounded-xl p-10 flex items-center justify-center gap-2.5 text-xs font-medium text-[#57534E]">
      <Loader2 className="w-4 h-4 animate-spin text-[#1E4D3B]" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export default function App() {
  const {
    authPort,
    isCloudAuthConfigured,
    authReady,
    authUser,
    checkingVerify,
    signOut,
    refreshEmailVerification,
    resendVerificationEmail,
  } = useAuthSession();

  const {
    savedTrips,
    savedTripsLoading,
    isSavingToCloud,
    saveTripToCloud,
    deleteSavedTrip,
  } = useSavedTrips(authReady, authUser);

  const [guestWorkbenchOpen, setGuestWorkbenchOpen] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.location.hash.startsWith('#plan='),
  );
  const [isSavedDrawerOpen, setIsSavedDrawerOpen] = useState(false);
  const [isWorkspaceAuthOpen, setIsWorkspaceAuthOpen] = useState(false);
  const [mobilePane, setMobilePane] = useState<MobileRoutePane>('both');
  const [categoryFilterState, setCategoryFilterState] = useState<{
    tripId: string;
    category: StopCategory;
  } | null>(null);

  const handleForceOpenWorkbench = useCallback(() => {
    setGuestWorkbenchOpen(true);
  }, []);

  const handleAutoSaveCloud = useCallback(
    (tripToSave: Parameters<typeof saveTripToCloud>[0]) =>
      saveTripToCloud(tripToSave, { silent: true }),
    [saveTripToCloud],
  );

  const workbench = useTripWorkbench({
    authUser,
    onAutoSaveCloud: handleAutoSaveCloud,
    onForceOpenWorkbench: handleForceOpenWorkbench,
  });

  const handleManualCloudSave = useCallback(async () => {
    const savedId = await saveTripToCloud(workbench.trip, {
      onRequireSignIn: () => setIsWorkspaceAuthOpen(true),
    });
    if (savedId) {
      workbench.syncTripId(workbench.trip.id, savedId);
    }
  }, [saveTripToCloud, workbench]);

  const handleSignOut = useCallback(async () => {
    const ok = await signOut();
    if (ok) {
      setIsSavedDrawerOpen(false);
      setGuestWorkbenchOpen(false);
    }
  }, [signOut]);

  const handleSelectStopFromTimeline = useCallback(
    (stopId: string) => {
      workbench.setSelectedStopId(stopId);
      setMobilePane((prev) => (prev === 'list' ? 'both' : prev));
    },
    [workbench],
  );

  const activeCategoryFilter =
    categoryFilterState?.tripId === workbench.trip.id
      ? categoryFilterState.category
      : null;

  const handleToggleCategoryFilter = useCallback(
    (category: StopCategory) => {
      const currentTripId = workbench.trip.id;
      setCategoryFilterState((prev) =>
        prev && prev.tripId === currentTripId && prev.category === category
          ? null
          : { tripId: currentTripId, category },
      );
    },
    [workbench.trip.id],
  );

  const packingProgressPct = useMemo(
    () => getPackingProgress(workbench.trip.packingItems).percentage,
    [workbench.trip.packingItems],
  );

  // Lightweight keyboard shortcuts when no modal/drawer or input is active
  const isWorkbenchVisible = Boolean(authUser || guestWorkbenchOpen);
  const anyOverlayOpen =
    workbench.isSetupOpen || isSavedDrawerOpen || isWorkspaceAuthOpen;

  useEffect(() => {
    if (!isWorkbenchVisible || anyOverlayOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === '1') {
        workbench.setActiveView('route');
      } else if (e.key === '2') {
        workbench.setActiveView('packing');
      } else if (e.key === '3') {
        workbench.setActiveView('card');
      } else if (e.key === 'Escape') {
        workbench.setSelectedStopId(null);
        setCategoryFilterState(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isWorkbenchVisible, anyOverlayOpen, workbench]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center text-[#57534E]">
        <Toaster position="bottom-right" richColors />
        <div className="flex items-center gap-2.5 text-sm font-medium">
          <Loader2 className="w-4 h-4 animate-spin text-[#1E4D3B]" />
          <span>RotaKarton hazırlanıyor...</span>
        </div>
      </div>
    );
  }

  if (!authUser && !guestWorkbenchOpen) {
    return (
      <>
        <Toaster position="bottom-right" richColors />
        <LandingPage
          authPort={authPort}
          onEnterGuestDemo={() => {
            setGuestWorkbenchOpen(true);
            toast.info(
              'Çalışma masası açıldı. Rotanı düzenleyebilir, bağlantıyla paylaşabilir veya istediğin zaman giriş yapabilirsin.',
            );
          }}
          onAuthSuccess={() => setGuestWorkbenchOpen(true)}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#18181B]">
      <Toaster position="bottom-right" richColors />

      <WorkspaceHeader
        activeView={workbench.activeView}
        authUser={authUser}
        isCloudAuthConfigured={isCloudAuthConfigured}
        savedTripsCount={savedTrips.length}
        packingProgressPct={packingProgressPct}
        isSavingToCloud={isSavingToCloud}
        onChangeView={workbench.setActiveView}
        onOpenSavedDrawer={() => setIsSavedDrawerOpen(true)}
        onSaveToCloud={() => void handleManualCloudSave()}
        onOpenAuthModal={() => setIsWorkspaceAuthOpen(true)}
        onBackToLanding={() => setGuestWorkbenchOpen(false)}
        onCopyShareLink={() => void workbench.copyShareLink()}
        onOpenSetupModal={() => {
          workbench.setSetupExternalError(null);
          workbench.setIsSetupOpen(true);
        }}
        onSignOut={() => void handleSignOut()}
      />

      {authUser && !authUser.emailVerified && (
        <EmailVerificationBanner
          email={authUser.email}
          checkingVerify={checkingVerify}
          onRefreshVerification={() => void refreshEmailVerification()}
          onResendVerification={() => void resendVerificationEmail()}
        />
      )}

      <TripSummaryBar
        key={workbench.trip.id}
        trip={workbench.trip}
        totalStops={workbench.totalStops}
        onUpdateMeta={workbench.updateTripMeta}
        onLoadDemo={workbench.loadDemoTrip}
        onWipeBrowserData={workbench.wipeBrowserData}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 py-4 sm:py-6">
        {workbench.activeView === 'route' && (
          <div>
            <WeatherSummaryCard
              city={workbench.trip.city}
              daysCount={workbench.trip.days.length}
              referenceCoords={workbench.referenceCoords}
              onSyncPackingWeather={workbench.syncPackingWeather}
            />

            <BudgetTrackerCard
              days={workbench.trip.days}
              dailyBudgetTry={
                workbench.trip.dailyBudgetTry ?? DEFAULT_DAILY_BUDGET_TRY
              }
              activeDayFilter={workbench.activeDayFilter}
              onChangeDailyBudget={workbench.updateDailyBudget}
              onSelectDayFilter={workbench.setActiveDayFilter}
            />

            {/* Mobile Ergonomic Pane Switcher (prevents map touch-scroll trapping) */}
            <div className="no-print lg:hidden mb-4 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#57534E]">
                Görünüm Düzeni
              </span>
              <div
                role="group"
                aria-label="Mobil harita ve liste görünümü"
                className="inline-flex items-center p-0.5 bg-white border border-[#E5E0D8] rounded-lg"
              >
                {(
                  [
                    { id: 'both', label: 'İkisi', Icon: Columns2 },
                    { id: 'list', label: 'Liste', Icon: List },
                    { id: 'map', label: 'Harita', Icon: MapIcon },
                  ] as const
                ).map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={mobilePane === id}
                    onClick={() => setMobilePane(id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      mobilePane === id
                        ? 'bg-[#1E4D3B] text-white'
                        : 'text-[#57534E]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
              <div
                className={`lg:col-span-6 order-2 lg:order-1 ${
                  mobilePane === 'map' ? 'hidden lg:block' : ''
                }`}
              >
                <ItineraryTimeline
                  key={workbench.trip.id}
                  city={workbench.trip.city}
                  days={workbench.trip.days}
                  transportMode={workbench.trip.transportMode}
                  selectedStopId={workbench.selectedStopId}
                  swappingStopId={workbench.swappingStopId}
                  activeDayFilter={workbench.activeDayFilter}
                  activeCategoryFilter={activeCategoryFilter}
                  onClearDayFilter={() => workbench.setActiveDayFilter('all')}
                  onClearCategoryFilter={() => setCategoryFilterState(null)}
                  onUpdateDayTitle={workbench.updateDayTitle}
                  onAddDay={workbench.addDay}
                  onRemoveDay={workbench.removeDay}
                  onSelectStop={handleSelectStopFromTimeline}
                  onMoveStop={workbench.moveStop}
                  onOptimizeDayRoute={workbench.optimizeDayRoute}
                  onSwapStop={(dayNum, stop) =>
                    void workbench.swapStop(dayNum, stop)
                  }
                  onRetryStopLocation={workbench.retryStopLocation}
                  onUpdateStop={workbench.updateStop}
                  onDeleteStop={workbench.deleteStop}
                  onAddManualStop={workbench.addManualStop}
                />
              </div>

              <div
                className={`lg:col-span-6 order-1 lg:order-2 lg:sticky lg:top-20 ${
                  mobilePane === 'list' ? 'hidden lg:block' : ''
                }`}
              >
                <Suspense fallback={<SectionFallback label="Harita yükleniyor..." />}>
                  <TripMap
                    city={workbench.trip.city}
                    days={workbench.trip.days}
                    activeDayFilter={workbench.activeDayFilter}
                    activeCategoryFilter={activeCategoryFilter}
                    onChangeDayFilter={workbench.setActiveDayFilter}
                    onToggleCategoryFilter={handleToggleCategoryFilter}
                    selectedStopId={workbench.selectedStopId}
                    onSelectStop={workbench.setSelectedStopId}
                    verifyingProgress={workbench.verifyingProgress}
                  />
                </Suspense>
              </div>
            </div>
          </div>
        )}

        {workbench.activeView === 'packing' && (
          <Suspense
            fallback={<SectionFallback label="Bavul planlayıcı yükleniyor..." />}
          >
            <PackingPlanner
              config={workbench.trip.packingConfig}
              items={workbench.trip.packingItems}
              onUpdateConfig={workbench.updatePackingConfig}
              onToggleItem={workbench.togglePackingItem}
              onToggleCategory={workbench.togglePackingCategory}
              onChangeQuantity={workbench.changePackingQuantity}
              onAddCustomItem={workbench.addCustomPackingItem}
              onDeleteItem={workbench.deletePackingItem}
              onResetPacking={workbench.resetPacking}
            />
          </Suspense>
        )}

        {workbench.activeView === 'card' && (
          <Suspense
            fallback={<SectionFallback label="A4 gezi kartı hazırlanıyor..." />}
          >
            <PrintableTripCard
              trip={workbench.trip}
              onCopyShareLink={() => void workbench.copyShareLink()}
            />
          </Suspense>
        )}
      </main>

      <ScrollToTopButton />

      <footer className="no-print border-t border-[#E5E0D8] bg-[#FAF8F5] py-4 px-4 sm:px-6 mt-8">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-[#78716C]">
          <span>
            RotaKarton ·{' '}
            {authUser
              ? `Oturum açık: ${authUser.displayName || authUser.email}`
              : 'Misafir modu'}
          </span>
          <span>Türkiye’nin 81 İli · Seyahat Planlayıcı</span>
        </div>
      </footer>

      {isWorkspaceAuthOpen && (
        <Suspense fallback={null}>
          <AuthModal
            isOpen={isWorkspaceAuthOpen}
            initialTab="login"
            authPort={authPort}
            onClose={() => setIsWorkspaceAuthOpen(false)}
            onAuthSuccess={() => setIsWorkspaceAuthOpen(false)}
          />
        </Suspense>
      )}

      {workbench.isSetupOpen && (
        <Suspense fallback={null}>
          <TripSetupModal
            isOpen={workbench.isSetupOpen}
            isSubmitting={workbench.isGenerating}
            externalError={workbench.setupExternalError}
            onClearExternalError={() => workbench.setSetupExternalError(null)}
            onClose={() => {
              workbench.setIsSetupOpen(false);
              workbench.setSetupExternalError(null);
            }}
            onSubmitAi={workbench.organizeWithAi}
            onCreateBlankManual={workbench.createBlankManualTrip}
          />
        </Suspense>
      )}

      {isSavedDrawerOpen && (
        <Suspense fallback={null}>
          <SavedTripsDrawer
            isOpen={isSavedDrawerOpen}
            isLoading={savedTripsLoading}
            isSavingCurrent={isSavingToCloud}
            emailVerified={Boolean(authUser?.emailVerified)}
            currentTripId={workbench.trip.id}
            records={savedTrips}
            onClose={() => setIsSavedDrawerOpen(false)}
            onSaveCurrentTrip={handleManualCloudSave}
            onSelectTrip={workbench.selectSavedTrip}
            onDeleteTrip={deleteSavedTrip}
            onCreateNewTrip={() => {
              workbench.setSetupExternalError(null);
              workbench.setIsSetupOpen(true);
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
