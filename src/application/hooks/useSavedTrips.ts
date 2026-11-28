import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import type {
  AuthUser,
  SavedTripRecord,
  TripPlan,
} from '../../domain/entities/trip';
import { getAppContainer } from '../container';

export function useSavedTrips(authReady: boolean, authUser: AuthUser | null) {
  const { tripRepository, blobStorage } = getAppContainer();
  const [recordsByUid, setRecordsByUid] = useState<{
    uid: string;
    records: SavedTripRecord[];
  } | null>(null);
  const [isSavingToCloud, setIsSavingToCloud] = useState(false);

  const activeUid =
    authReady && authUser && authUser.emailVerified && tripRepository.isConfigured
      ? authUser.uid
      : null;

  useEffect(() => {
    if (!activeUid) return;

    const unsubscribe = tripRepository.subscribeTrips(
      activeUid,
      (records) => {
        setRecordsByUid({ uid: activeUid, records });
      },
      (err) => {
        setRecordsByUid({ uid: activeUid, records: [] });
        toast.error(
          err.message ||
            'Kayıtlı rotalar yüklenirken bir yetki veya bağlantı hatası oluştu.',
        );
      },
    );

    return () => unsubscribe();
  }, [activeUid, tripRepository]);

  const savedTrips =
    activeUid && recordsByUid?.uid === activeUid ? recordsByUid.records : [];
  const savedTripsLoading =
    activeUid !== null && recordsByUid?.uid !== activeUid;

  const saveTripToCloud = useCallback(
    async (
      tripToSave: TripPlan,
      options?: { silent?: boolean; onRequireSignIn?: () => void },
    ): Promise<string | null> => {
      if (!authUser) {
        toast.info('Rotalarını tarihleriyle saklamak için önce giriş yapmalısın.');
        options?.onRequireSignIn?.();
        return null;
      }
      if (!authUser.emailVerified) {
        toast.warning(
          'Buluta kaydetmeden önce e-postana gönderilen doğrulama bağlantısını onaylamalısın.',
        );
        return null;
      }

      setIsSavingToCloud(true);
      try {
        const savedId = await tripRepository.saveTrip(authUser, tripToSave);

        if (blobStorage.isEnabled) {
          void blobStorage
            .uploadTripSnapshot(authUser, { ...tripToSave, id: savedId })
            .catch(() => {
              // Non-blocking secondary backup
            });
        }

        if (!options?.silent) {
          toast.success(
            `"${tripToSave.title}" kişisel rota arşivine güvenle kaydedildi.`,
          );
        }
        return savedId;
      } catch (err) {
        toast.error(
          err instanceof Error
            ? err.message
            : 'Rota buluta kaydedilemedi. Bağlantını veya e-posta doğrulamanı kontrol et.',
        );
        return null;
      } finally {
        setIsSavingToCloud(false);
      }
    },
    [authUser, blobStorage, tripRepository],
  );

  const deleteSavedTrip = useCallback(
    async (record: SavedTripRecord): Promise<void> => {
      if (!authUser) return;
      try {
        await tripRepository.deleteTrip(authUser.uid, record.id);
        if (blobStorage.isEnabled) {
          void blobStorage
            .deleteTripSnapshot(authUser.uid, record.id)
            .catch(() => {
              // Best-effort secondary cleanup
            });
        }
        toast.success(`"${record.trip.title}" arşivinden kalıcı olarak silindi.`);
      } catch (err) {
        toast.error(
          err instanceof Error
            ? err.message
            : 'Kayıtlı rota silinirken bir hata oluştu.',
        );
      }
    },
    [authUser, blobStorage, tripRepository],
  );

  return {
    savedTrips,
    savedTripsLoading,
    isSavingToCloud,
    saveTripToCloud,
    deleteSavedTrip,
  };
}
