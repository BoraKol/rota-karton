import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { createEskisehirDemoTrip } from '../../domain/data/demoTrip';
import {
  deriveActivitiesFromTrip,
  normalizePackingTransport,
  type AuthUser,
  type ManualTripInput,
  type OrganizeTripInput,
  type PackingCategory,
  type PackingConfig,
  type SavedTripRecord,
  type StopDraft,
  type TripDay,
  type TripPlan,
  type TripStop,
  type WeatherCondition,
  type WorkspaceView,
} from '../../domain/entities/trip';
import { InvalidTravelInputError } from '../../domain/ports/itineraryAiPort';
import { generateDeterministicPackingList } from '../../domain/services/packingEngine';
import { PII_LABELS } from '../../domain/services/piiScrubber';
import {
  formatDistanceLabel,
  optimizeDayStopsOrder,
} from '../../domain/services/routeOptimizer';
import {
  buildShareUrl,
  decodeTripFromHash,
  SHARE_HASH_PREFIX,
} from '../../domain/services/shareLinkCodec';
import {
  computeIsoEndDate,
  isIsoDateString,
} from '../../domain/utils/dateUtils';
import { generateEntityId } from '../../domain/utils/textUtils';
import {
  clearLocalTrip,
  loadLocalTrip,
  saveLocalTripNow,
} from '../../infrastructure/persistence/localTripStorage';
import { getAppContainer } from '../container';

type InitialLoadSource = 'hash' | 'hash_invalid' | 'storage' | 'demo';

interface InitialTripResult {
  trip: TripPlan;
  source: InitialLoadSource;
}

const STORAGE_DEBOUNCE_MS = 300;

function loadInitialTrip(): InitialTripResult {
  if (
    typeof window !== 'undefined' &&
    window.location.hash.startsWith(SHARE_HASH_PREFIX)
  ) {
    const decoded = decodeTripFromHash(window.location.hash);
    if (decoded) {
      return { trip: decoded, source: 'hash' };
    }
    return { trip: createEskisehirDemoTrip(), source: 'hash_invalid' };
  }

  const localTrip = loadLocalTrip();
  if (localTrip) {
    return { trip: localTrip, source: 'storage' };
  }

  return { trip: createEskisehirDemoTrip(), source: 'demo' };
}

function clearWindowHash(): void {
  if (typeof window !== 'undefined' && window.location.hash) {
    window.history.replaceState(null, '', window.location.pathname);
  }
}

function findFirstVerifiedCoords(
  days: readonly TripDay[],
): { lat: number; lng: number } | undefined {
  for (const day of days) {
    for (const stop of day.stops) {
      if (
        stop.verificationStatus === 'verified' &&
        typeof stop.lat === 'number' &&
        typeof stop.lng === 'number'
      ) {
        return { lat: stop.lat, lng: stop.lng };
      }
    }
  }
  return undefined;
}

export interface UseTripWorkbenchParams {
  authUser: AuthUser | null;
  onAutoSaveCloud: (trip: TripPlan) => Promise<string | null>;
  onForceOpenWorkbench: () => void;
}

export function useTripWorkbench({
  authUser,
  onAutoSaveCloud,
  onForceOpenWorkbench,
}: UseTripWorkbenchParams) {
  const { geocoder, weather, itineraryAi } = getAppContainer();

  const [initialLoad] = useState<InitialTripResult>(() => loadInitialTrip());

  const [trip, setTrip] = useState<TripPlan>(initialLoad.trip);
  const [activeView, setActiveView] = useState<WorkspaceView>('route');
  const [activeDayFilter, setActiveDayFilter] = useState<number | 'all'>('all');
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);
  const [isSetupOpen, setIsSetupOpen] = useState(false);
  const [setupExternalError, setSetupExternalError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [swappingStopId, setSwappingStopId] = useState<string | null>(null);
  const [verifyingProgress, setVerifyingProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);

  const verificationControllerRef = useRef<AbortController | null>(null);
  const skipNextStorageSaveRef = useRef(false);
  const latestTripRef = useRef(trip);

  useEffect(() => {
    latestTripRef.current = trip;
  }, [trip]);

  const cancelVerification = useCallback(() => {
    verificationControllerRef.current?.abort();
    verificationControllerRef.current = null;
    setVerifyingProgress(null);
  }, []);

  // Announce hash hydration once on mount
  useEffect(() => {
    if (initialLoad.source === 'hash') {
      toast.success('Paylaşılan rota başarıyla yüklendi.');
    } else if (initialLoad.source === 'hash_invalid') {
      toast.error(
        'Paylaşım bağlantısı bozuk veya eksik görünüyor; örnek Eskişehir rotası açıldı.',
      );
    }
  }, [initialLoad.source]);

  // Listen for manual hash navigation (#plan=...)
  useEffect(() => {
    const onHashChange = () => {
      if (!window.location.hash.startsWith(SHARE_HASH_PREFIX)) return;
      const decoded = decodeTripFromHash(window.location.hash);
      if (decoded) {
        cancelVerification();
        setTrip(decoded);
        onForceOpenWorkbench();
        setActiveDayFilter('all');
        setSelectedStopId(null);
        toast.success('Bağlantıdaki rota açıldı.');
      } else {
        toast.error('Paylaşım bağlantısı okunamadı.');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [cancelVerification, onForceOpenWorkbench]);

  // Debounced localStorage persistence + guaranteed flush on tab hide/close
  useEffect(() => {
    if (skipNextStorageSaveRef.current) {
      skipNextStorageSaveRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      saveLocalTripNow(trip);
    }, STORAGE_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [trip]);

  useEffect(() => {
    const flush = () => {
      if (!skipNextStorageSaveRef.current) {
        saveLocalTripNow(latestTripRef.current);
      }
    };
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      verificationControllerRef.current?.abort();
    };
  }, []);

  // Abortable sequential OSM stop verification batch
  const verifyStopsBatch = useCallback(
    async (
      stopsToVerify: ReadonlyArray<{ dayNumber: number; stop: TripStop }>,
      city: string,
    ) => {
      if (stopsToVerify.length === 0) return;

      verificationControllerRef.current?.abort();
      const controller = new AbortController();
      verificationControllerRef.current = controller;

      let verifiedCount = 0;
      let completedCount = 0;
      setVerifyingProgress({ current: 0, total: stopsToVerify.length });

      try {
        for (const entry of stopsToVerify) {
          if (controller.signal.aborted) return;

          const result = await geocoder.verifyStop(
            entry.stop,
            city,
            controller.signal,
          );
          if (controller.signal.aborted) return;

          completedCount += 1;
          if (result.verificationStatus === 'verified') {
            verifiedCount += 1;
          }

          setVerifyingProgress({
            current: completedCount,
            total: stopsToVerify.length,
          });

          setTrip((prev) => ({
            ...prev,
            days: prev.days.map((d) =>
              d.dayNumber !== entry.dayNumber
                ? d
                : {
                    ...d,
                    stops: d.stops.map((s) =>
                      s.id !== entry.stop.id
                        ? s
                        : {
                            ...s,
                            verificationStatus: result.verificationStatus,
                            lat: result.lat,
                            lng: result.lng,
                            osmDisplayName: result.osmDisplayName,
                          },
                    ),
                  },
            ),
          }));
        }

        if (!controller.signal.aborted) {
          setVerifyingProgress(null);
          if (verifiedCount === stopsToVerify.length) {
            toast.success(
              `Harita konumları doğrulandı (${verifiedCount}/${stopsToVerify.length} durak).`,
            );
          } else {
            toast.info(
              `Harita güncellemesi tamamlandı: ${verifiedCount}/${stopsToVerify.length} durak haritada işaretlendi.`,
            );
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        if (!controller.signal.aborted) {
          setVerifyingProgress(null);
        }
      }
    },
    [geocoder],
  );

  const selectSavedTrip = useCallback(
    (record: SavedTripRecord) => {
      cancelVerification();
      setTrip(record.trip);
      setActiveDayFilter('all');
      setSelectedStopId(null);
      setActiveView('route');
      toast.success(`"${record.trip.title}" arşivinden yüklendi.`);
    },
    [cancelVerification],
  );

  const loadDemoTrip = useCallback(() => {
    cancelVerification();
    setTrip(createEskisehirDemoTrip());
    setActiveDayFilter('all');
    setSelectedStopId(null);
    setActiveView('route');
    clearWindowHash();
    toast.success('Örnek 3 Günlük Eskişehir rotası yüklendi.');
  }, [cancelVerification]);

  const copyShareLink = useCallback(async () => {
    const shareUrl = buildShareUrl(latestTripRef.current, window.location.href);
    const hashOnly = shareUrl.slice(shareUrl.indexOf(SHARE_HASH_PREFIX));
    window.history.replaceState(null, '', hashOnly);

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        toast.success('Paylaşım bağlantısı kopyalandı.');
      } else {
        toast.success(
          'Paylaşım bağlantısı adres çubuğuna eklendi — kopyalayıp paylaşabilirsin.',
        );
      }
    } catch {
      toast.success(
        'Paylaşım bağlantısı adres çubuğuna eklendi — doğrudan kopyalayabilirsin.',
      );
    }
  }, []);

  const wipeBrowserData = useCallback(() => {
    cancelVerification();
    skipNextStorageSaveRef.current = true;
    clearLocalTrip();
    geocoder.clearCache();
    weather.clearCache();
    clearWindowHash();
    setTrip(createEskisehirDemoTrip());
    setActiveDayFilter('all');
    setSelectedStopId(null);
    toast.success('Mevcut plan sıfırlandı.');
  }, [cancelVerification, geocoder, weather]);

  const organizeWithAi = useCallback(
    async (input: OrganizeTripInput) => {
      setIsGenerating(true);
      setSetupExternalError(null);
      try {
        const organized = await itineraryAi.organizeTrip(input);

        if (organized.piiReport.redactionCount > 0) {
          const labels = organized.piiReport.detectedTypes
            .map((t) => PII_LABELS[t])
            .join(', ');
          toast.warning(
            `Gizlilik Koruması: Notlarındaki ${organized.piiReport.redactionCount} hassas bilgi (${labels}) otomatik olarak gizlendi.`,
          );
        }

        const packingConfig: PackingConfig = {
          days: organized.days.length,
          season: input.season,
          weatherConditions: input.weatherConditions,
          transportMode: normalizePackingTransport(input.transportMode),
          activities: deriveActivitiesFromTrip(
            String(input.transportMode),
            input.themes.map(String),
          ),
        };

        const nextTrip: TripPlan = {
          version: 1,
          id: generateEntityId('trip'),
          title: organized.tripTitle,
          city: input.city,
          startDate: input.startDate,
          endDate: computeIsoEndDate(input.startDate, organized.days.length),
          daysCount: organized.days.length,
          transportMode: input.transportMode,
          pace: input.pace,
          themes: input.themes,
          createdAt: new Date().toISOString(),
          days: organized.days,
          packingConfig,
          packingItems: generateDeterministicPackingList(packingConfig),
        };

        setTrip(nextTrip);
        setActiveDayFilter('all');
        setSelectedStopId(null);
        setActiveView('route');
        setIsSetupOpen(false);
        clearWindowHash();

        toast.success(
          `${input.city} rotası hazırlandı! Duraklar haritada işaretleniyor...`,
        );

        if (authUser && authUser.emailVerified) {
          void onAutoSaveCloud(nextTrip).then((savedId) => {
            if (savedId) {
              if (savedId !== nextTrip.id) {
                setTrip((prev) =>
                  prev.id === nextTrip.id ? { ...prev, id: savedId } : prev,
                );
              }
              toast.info('Yeni rotan kişisel bulut arşivine de kaydedildi.');
            }
          });
        }

        const queue = organized.days.flatMap((d) =>
          d.stops.map((s) => ({ dayNumber: d.dayNumber, stop: s })),
        );
        void verifyStopsBatch(queue, input.city);
      } catch (error) {
        if (error instanceof InvalidTravelInputError) {
          setSetupExternalError(error.message);
          toast.warning(error.message, { duration: 6000 });
        } else {
          const message =
            error instanceof Error
              ? error.message
              : 'Rota düzenlenirken bir hata oluştu.';
          setSetupExternalError(message);
          toast.error(message);
        }
      } finally {
        setIsGenerating(false);
      }
    },
    [authUser, itineraryAi, onAutoSaveCloud, verifyStopsBatch],
  );

  const createBlankManualTrip = useCallback(
    (input: ManualTripInput) => {
      cancelVerification();

      const days: TripDay[] = Array.from({ length: input.days }, (_, idx) => ({
        dayNumber: idx + 1,
        title: `${idx + 1}. Gün Planı`,
        stops: [],
      }));

      const normalizedTransport = normalizePackingTransport(
        String(input.transportMode),
      );
      const packingConfig: PackingConfig = {
        days: input.days,
        season: input.season,
        weatherConditions: input.weatherConditions,
        transportMode: normalizedTransport,
        activities:
          normalizedTransport === 'Araçsız / Yürüyüş'
            ? ['Şehir & Kahve', 'Uzun Yürüyüş']
            : ['Şehir & Kahve'],
      };

      const nextTrip: TripPlan = {
        version: 1,
        id: generateEntityId('manual'),
        title: `${input.days} Gün ${input.city} — Manuel Rota`,
        city: input.city,
        startDate: input.startDate,
        endDate: computeIsoEndDate(input.startDate, input.days),
        daysCount: input.days,
        transportMode: input.transportMode,
        pace: input.pace,
        themes: input.themes,
        createdAt: new Date().toISOString(),
        days,
        packingConfig,
        packingItems: generateDeterministicPackingList(packingConfig),
      };

      setTrip(nextTrip);
      setActiveDayFilter('all');
      setSelectedStopId(null);
      setActiveView('route');
      setIsSetupOpen(false);
      setSetupExternalError(null);
      clearWindowHash();

      toast.success(
        `${input.city} için manuel rota açıldı. Günlerin altından "+ Durak Ekle" ile mekan ekleyebilirsin.`,
      );

      if (authUser && authUser.emailVerified) {
        void onAutoSaveCloud(nextTrip);
      }
    },
    [authUser, cancelVerification, onAutoSaveCloud],
  );

  const moveStop = useCallback(
    (
      sourceDayNumber: number,
      stopId: string,
      targetDayNumber: number,
      targetIndex: number,
    ) => {
      const current = latestTripRef.current;
      const currentSource = current.days.find(
        (d) => d.dayNumber === sourceDayNumber,
      );
      const currentTarget = current.days.find(
        (d) => d.dayNumber === targetDayNumber,
      );
      if (!currentSource || !currentTarget) return;

      const currentSourceIdx = currentSource.stops.findIndex(
        (s) => s.id === stopId,
      );
      if (currentSourceIdx === -1) return;

      const targetLengthAfterRemoval =
        sourceDayNumber === targetDayNumber
          ? currentTarget.stops.length - 1
          : currentTarget.stops.length;
      const effectiveTargetIdx = Math.max(
        0,
        Math.min(targetIndex, targetLengthAfterRemoval),
      );

      if (
        sourceDayNumber === targetDayNumber &&
        effectiveTargetIdx === currentSourceIdx
      ) {
        return;
      }

      setTrip((prev) => {
        const sourceDay = prev.days.find((d) => d.dayNumber === sourceDayNumber);
        if (!sourceDay) return prev;
        const sourceIdx = sourceDay.stops.findIndex((s) => s.id === stopId);
        if (sourceIdx === -1) return prev;
        const movingStop = sourceDay.stops[sourceIdx];

        const nextDays = prev.days.map((d) => ({ ...d, stops: [...d.stops] }));
        const nextSource = nextDays.find((d) => d.dayNumber === sourceDayNumber);
        const nextTarget = nextDays.find((d) => d.dayNumber === targetDayNumber);
        if (!nextSource || !nextTarget) return prev;

        nextSource.stops.splice(sourceIdx, 1);
        const clampedIndex = Math.max(
          0,
          Math.min(targetIndex, nextTarget.stops.length),
        );
        nextTarget.stops.splice(clampedIndex, 0, movingStop);

        return { ...prev, days: nextDays };
      });

      if (sourceDayNumber !== targetDayNumber) {
        toast.success(`Durak ${targetDayNumber}. güne taşındı.`);
      } else {
        toast.info('Durak sırası güncellendi.');
      }
    },
    [],
  );

  const optimizeDayRoute = useCallback((dayNumber: number) => {
    const current = latestTripRef.current;
    const targetDay = current.days.find((d) => d.dayNumber === dayNumber);
    if (!targetDay) return;

    const result = optimizeDayStopsOrder(targetDay.stops, current.transportMode);
    if (result.verifiedCount < 2) {
      toast.info(
        `${dayNumber}. günde en iyi rota için haritada bulunan en az 2 durak gerekli.`,
      );
      return;
    }

    if (result.reordered) {
      setTrip((prev) => ({
        ...prev,
        days: prev.days.map((d) =>
          d.dayNumber !== dayNumber
            ? d
            : { ...d, stops: result.optimizedStops },
        ),
      }));
    }

    if (result.reordered && result.savedDistanceKm > 0) {
      toast.success(
        `${dayNumber}. gün en verimli rotaya göre sıralandı (${formatDistanceLabel(result.savedDistanceKm)} daha az yol · ~${result.totalWalkMinutes} dk yürüyüş / ~${result.totalDriveMinutes} dk araç).`,
      );
    } else if (result.reordered) {
      toast.success(
        `${dayNumber}. gün koordinatlara göre yeniden sıralandı (~${result.totalWalkMinutes} dk yürüyüş / ~${result.totalDriveMinutes} dk araç).`,
      );
    } else {
      toast.success(
        `${dayNumber}. gün zaten en mantıklı sırada — duraklar arası tahmini süreler (~${result.totalWalkMinutes} dk yürüyüş / ~${result.totalDriveMinutes} dk araç) açıldı.`,
      );
    }
  }, []);

  const swapStop = useCallback(
    async (dayNumber: number, stop: TripStop) => {
      const current = latestTripRef.current;
      setSwappingStopId(stop.id);
      try {
        const excludePlaces = current.days.flatMap((d) =>
          d.stops.map((s) => s.placeName),
        );
        const replacement = await itineraryAi.swapSingleStop({
          city: current.city,
          currentStop: stop,
          excludePlaces,
          transportMode: String(current.transportMode),
        });

        setTrip((prev) => ({
          ...prev,
          days: prev.days.map((d) =>
            d.dayNumber !== dayNumber
              ? d
              : {
                  ...d,
                  stops: d.stops.map((s) => (s.id === stop.id ? replacement : s)),
                },
          ),
        }));

        setSelectedStopId(replacement.id);
        toast.success(
          `Durak "${replacement.placeName}" ile değiştirildi. Haritada doğrulanıyor...`,
        );
        void verifyStopsBatch([{ dayNumber, stop: replacement }], current.city);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : 'Alternatif durak alınamadı.',
        );
      } finally {
        setSwappingStopId(null);
      }
    },
    [itineraryAi, verifyStopsBatch],
  );

  const updateStop = useCallback(
    (dayNumber: number, stopId: string, updates: Partial<StopDraft>) => {
      const current = latestTripRef.current;
      const existingStop = current.days
        .find((d) => d.dayNumber === dayNumber)
        ?.stops.find((s) => s.id === stopId);

      const nameChanged =
        existingStop !== undefined &&
        updates.placeName !== undefined &&
        updates.placeName !== existingStop.placeName;

      const updatedStopForVerify: TripStop | null =
        nameChanged && existingStop
          ? {
              ...existingStop,
              ...updates,
              osmSearchQuery: `${updates.placeName}, ${current.city}`,
              verificationStatus: 'pending',
              lat: undefined,
              lng: undefined,
            }
          : null;

      setTrip((prev) => ({
        ...prev,
        days: prev.days.map((d) => {
          if (d.dayNumber !== dayNumber) return d;
          return {
            ...d,
            stops: d.stops.map((s) => {
              if (s.id !== stopId) return s;
              const renamed =
                updates.placeName !== undefined &&
                updates.placeName !== s.placeName;
              return {
                ...s,
                ...updates,
                ...(renamed
                  ? {
                      osmSearchQuery: `${updates.placeName}, ${prev.city}`,
                      verificationStatus: 'pending' as const,
                      lat: undefined,
                      lng: undefined,
                    }
                  : {}),
              };
            }),
          };
        }),
      }));

      if (updatedStopForVerify) {
        toast.info('Durak güncellendi, yeni konum haritada aranıyor...');
        void verifyStopsBatch(
          [{ dayNumber, stop: updatedStopForVerify }],
          current.city,
        );
      } else {
        toast.success('Durak bilgileri güncellendi.');
      }
    },
    [verifyStopsBatch],
  );

  const deleteStop = useCallback((dayNumber: number, stopId: string) => {
    const current = latestTripRef.current;
    const targetDay = current.days.find((d) => d.dayNumber === dayNumber);
    const removedIndex =
      targetDay?.stops.findIndex((s) => s.id === stopId) ?? -1;
    const removedStop =
      removedIndex >= 0 && targetDay ? targetDay.stops[removedIndex] : null;
    if (!removedStop) return;

    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((d) =>
        d.dayNumber !== dayNumber
          ? d
          : { ...d, stops: d.stops.filter((s) => s.id !== stopId) },
      ),
    }));
    setSelectedStopId((prev) => (prev === stopId ? null : prev));
    toast.success(`"${removedStop.placeName}" rotadan kaldırıldı.`, {
      action: {
        label: 'Geri Al',
        onClick: () => {
          setTrip((prev) => ({
            ...prev,
            days: prev.days.map((d) => {
              if (d.dayNumber !== dayNumber) return d;
              if (d.stops.some((s) => s.id === removedStop.id)) return d;
              const restored = [...d.stops];
              const insertAt = Math.min(removedIndex, restored.length);
              restored.splice(insertAt, 0, removedStop);
              return { ...d, stops: restored };
            }),
          }));
          toast.info(`"${removedStop.placeName}" geri yüklendi.`);
        },
      },
    });
  }, []);

  const addManualStop = useCallback(
    (dayNumber: number, draft: StopDraft) => {
      const city = latestTripRef.current.city;
      const newStop: TripStop = {
        id: generateEntityId('manual-stop'),
        timeBlock: draft.timeBlock,
        placeName: draft.placeName,
        neighborhood: draft.neighborhood,
        category: draft.category,
        estimatedDurationMin: draft.estimatedDurationMin,
        shortTip: draft.shortTip,
        osmSearchQuery: `${draft.placeName}, ${city}`,
        verificationStatus: 'pending',
      };

      setTrip((prev) => ({
        ...prev,
        days: prev.days.map((d) =>
          d.dayNumber !== dayNumber
            ? d
            : { ...d, stops: [...d.stops, newStop] },
        ),
      }));

      setSelectedStopId(newStop.id);
      toast.info(`"${draft.placeName}" eklendi, haritada aranıyor...`);
      void verifyStopsBatch([{ dayNumber, stop: newStop }], city);
    },
    [verifyStopsBatch],
  );

  const retryStopLocation = useCallback(
    (dayNumber: number, stop: TripStop) => {
      const city = latestTripRef.current.city;
      const pendingStop: TripStop = {
        ...stop,
        osmSearchQuery: `${stop.placeName}, ${city}`,
        verificationStatus: 'pending',
      };
      setTrip((prev) => ({
        ...prev,
        days: prev.days.map((d) =>
          d.dayNumber !== dayNumber
            ? d
            : {
                ...d,
                stops: d.stops.map((s) =>
                  s.id === stop.id ? pendingStop : s,
                ),
              },
        ),
      }));
      toast.info(`"${stop.placeName}" haritada tekrar aranıyor...`);
      void verifyStopsBatch([{ dayNumber, stop: pendingStop }], city);
    },
    [verifyStopsBatch],
  );

  const updateDailyBudget = useCallback((nextBudgetTry: number) => {
    setTrip((prev) => ({ ...prev, dailyBudgetTry: nextBudgetTry }));
  }, []);

  const updatePackingConfig = useCallback((nextConfig: PackingConfig) => {
    setTrip((prev) => ({
      ...prev,
      packingConfig: nextConfig,
      packingItems: generateDeterministicPackingList(
        nextConfig,
        prev.packingItems,
      ),
    }));
    toast.info('Bavul listesi güncellendi.');
  }, []);

  const syncPackingWeather = useCallback((conditions: WeatherCondition[]) => {
    setTrip((prev) => {
      const nextConfig: PackingConfig = {
        ...prev.packingConfig,
        weatherConditions: conditions,
      };
      return {
        ...prev,
        packingConfig: nextConfig,
        packingItems: generateDeterministicPackingList(
          nextConfig,
          prev.packingItems,
        ),
      };
    });
    toast.success(
      `Dinamik bavul hava koşulları güncellendi: ${conditions.join(', ')}`,
    );
  }, []);

  const togglePackingItem = useCallback((itemId: string) => {
    setTrip((prev) => ({
      ...prev,
      packingItems: prev.packingItems.map((i) =>
        i.id === itemId ? { ...i, checked: !i.checked } : i,
      ),
    }));
  }, []);

  const changePackingQuantity = useCallback((itemId: string, delta: number) => {
    setTrip((prev) => ({
      ...prev,
      packingItems: prev.packingItems.map((i) =>
        i.id === itemId
          ? { ...i, quantity: Math.min(99, Math.max(1, i.quantity + delta)) }
          : i,
      ),
    }));
  }, []);

  const addCustomPackingItem = useCallback(
    (name: string, category: PackingCategory, quantity: number) => {
      const safeQty = Math.min(99, Math.max(1, Math.round(quantity) || 1));
      setTrip((prev) => ({
        ...prev,
        packingItems: [
          ...prev.packingItems,
          {
            id: generateEntityId('custom'),
            name,
            category,
            quantity: safeQty,
            checked: false,
            isCustom: true,
          },
        ],
      }));
      toast.success(`"${name}" bavul listesine eklendi.`);
    },
    [],
  );

  const deletePackingItem = useCallback((itemId: string) => {
    const current = latestTripRef.current;
    const removedIdx = current.packingItems.findIndex((i) => i.id === itemId);
    const removedItem =
      removedIdx >= 0 ? current.packingItems[removedIdx] : null;
    if (!removedItem) return;

    setTrip((prev) => ({
      ...prev,
      packingItems: prev.packingItems.filter((i) => i.id !== itemId),
    }));
    toast.info(`"${removedItem.name}" bavul listesinden kaldırıldı.`, {
      action: {
        label: 'Geri Al',
        onClick: () => {
          setTrip((prev) => {
            if (prev.packingItems.some((i) => i.id === removedItem.id)) {
              return prev;
            }
            const restored = [...prev.packingItems];
            restored.splice(Math.min(removedIdx, restored.length), 0, removedItem);
            return { ...prev, packingItems: restored };
          });
        },
      },
    });
  }, []);

  const updateTripMeta = useCallback(
    (updates: { title?: string; startDate?: string }) => {
      setTrip((prev) => {
        const nextTitle =
          updates.title !== undefined
            ? updates.title.trim().slice(0, 160) || prev.title
            : prev.title;

        let nextStartDate = prev.startDate;
        let nextEndDate = prev.endDate;
        if (updates.startDate !== undefined && isIsoDateString(updates.startDate)) {
          nextStartDate = updates.startDate;
          nextEndDate = computeIsoEndDate(
            updates.startDate,
            prev.days.length || prev.daysCount,
          );
        }

        return {
          ...prev,
          title: nextTitle,
          startDate: nextStartDate,
          endDate: nextEndDate,
        };
      });
      toast.success('Rota bilgileri güncellendi.');
    },
    [],
  );

  const updateDayTitle = useCallback((dayNumber: number, nextTitle: string) => {
    const cleaned = nextTitle.trim().slice(0, 100);
    if (!cleaned) return;
    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((d) =>
        d.dayNumber === dayNumber ? { ...d, title: cleaned } : d,
      ),
    }));
    toast.success(`${dayNumber}. gün başlığı güncellendi.`);
  }, []);

  const addDay = useCallback(() => {
    const current = latestTripRef.current;
    if (current.days.length >= 14) {
      toast.warning('Bir rotada en fazla 14 gün planlayabilirsin.');
      return;
    }
    const nextDayNumber = current.days.length + 1;
    setTrip((prev) => {
      if (prev.days.length >= 14) return prev;
      const num = prev.days.length + 1;
      const nextDays: TripDay[] = [
        ...prev.days,
        { dayNumber: num, title: `${num}. Gün Planı`, stops: [] },
      ];
      const nextPackingConfig: PackingConfig = {
        ...prev.packingConfig,
        days: nextDays.length,
      };
      return {
        ...prev,
        daysCount: nextDays.length,
        endDate: prev.startDate
          ? computeIsoEndDate(prev.startDate, nextDays.length)
          : prev.endDate,
        days: nextDays,
        packingConfig: nextPackingConfig,
        packingItems: generateDeterministicPackingList(
          nextPackingConfig,
          prev.packingItems,
        ),
      };
    });
    setActiveDayFilter('all');
    toast.success(`${nextDayNumber}. gün rotaya eklendi.`);
  }, []);

  const removeDay = useCallback((dayNumber: number) => {
    const current = latestTripRef.current;
    if (current.days.length <= 1) {
      toast.warning('Rotada en az 1 gün bulunmalıdır.');
      return;
    }
    const previousDays = current.days;
    const previousEndDate = current.endDate;
    const previousPackingConfig = current.packingConfig;
    const previousPackingItems = current.packingItems;

    setTrip((prev) => {
      if (prev.days.length <= 1) return prev;
      const remaining = prev.days
        .filter((d) => d.dayNumber !== dayNumber)
        .map((d, idx) => ({ ...d, dayNumber: idx + 1 }));
      const nextPackingConfig: PackingConfig = {
        ...prev.packingConfig,
        days: remaining.length,
      };
      return {
        ...prev,
        daysCount: remaining.length,
        endDate: prev.startDate
          ? computeIsoEndDate(prev.startDate, remaining.length)
          : prev.endDate,
        days: remaining,
        packingConfig: nextPackingConfig,
        packingItems: generateDeterministicPackingList(
          nextPackingConfig,
          prev.packingItems,
        ),
      };
    });
    setActiveDayFilter('all');
    toast.info(`${dayNumber}. gün rotadan kaldırıldı.`, {
      action: {
        label: 'Geri Al',
        onClick: () => {
          setTrip((prev) => ({
            ...prev,
            daysCount: previousDays.length,
            endDate: previousEndDate,
            days: previousDays,
            packingConfig: previousPackingConfig,
            packingItems: previousPackingItems,
          }));
          toast.success(`${dayNumber}. gün geri yüklendi.`);
        },
      },
    });
  }, []);

  const togglePackingCategory = useCallback(
    (category: PackingCategory, checked: boolean) => {
      setTrip((prev) => ({
        ...prev,
        packingItems: prev.packingItems.map((i) =>
          i.category === category ? { ...i, checked } : i,
        ),
      }));
    },
    [],
  );

  const resetPacking = useCallback(() => {
    setTrip((prev) => ({
      ...prev,
      packingItems: generateDeterministicPackingList(prev.packingConfig, []),
    }));
    toast.success('Bavul listesi sıfırlandı.');
  }, []);

  const syncTripId = useCallback((previousId: string, nextId: string) => {
    if (previousId === nextId) return;
    setTrip((prev) => (prev.id === previousId ? { ...prev, id: nextId } : prev));
  }, []);

  const tripDays = trip.days;

  const referenceCoords = useMemo(
    () => findFirstVerifiedCoords(tripDays),
    [tripDays],
  );

  const totalStops = useMemo(
    () => tripDays.reduce((sum, d) => sum + d.stops.length, 0),
    [tripDays],
  );

  return {
    initialSource: initialLoad.source,
    trip,
    totalStops,
    referenceCoords,
    activeView,
    setActiveView,
    activeDayFilter,
    setActiveDayFilter,
    selectedStopId,
    setSelectedStopId,
    isSetupOpen,
    setIsSetupOpen,
    setupExternalError,
    setSetupExternalError,
    isGenerating,
    swappingStopId,
    verifyingProgress,
    syncTripId,
    selectSavedTrip,
    loadDemoTrip,
    copyShareLink,
    wipeBrowserData,
    organizeWithAi,
    createBlankManualTrip,
    moveStop,
    optimizeDayRoute,
    swapStop,
    updateStop,
    deleteStop,
    addManualStop,
    retryStopLocation,
    updateTripMeta,
    updateDayTitle,
    addDay,
    removeDay,
    updateDailyBudget,
    updatePackingConfig,
    syncPackingWeather,
    togglePackingItem,
    togglePackingCategory,
    changePackingQuantity,
    addCustomPackingItem,
    deletePackingItem,
    resetPacking,
  };
}
