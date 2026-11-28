import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { AuthUser } from '../../domain/entities/trip';
import { getAppContainer } from '../container';

export function useAuthSession() {
  const { auth, tripRepository } = getAppContainer();
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [checkingVerify, setCheckingVerify] = useState(false);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (user && user.emailVerified) {
        void tripRepository.ensureUserProfile(user).catch(() => {
          // Profile sync failures are surfaced when cloud saves are attempted
        });
      }
    });
    return () => unsubscribe();
  }, [auth, tripRepository]);

  const signOut = useCallback(async (): Promise<boolean> => {
    try {
      await auth.signOut();
      toast.success('Hesabından güvenli şekilde çıkış yapıldı.');
      return true;
    } catch {
      toast.error('Çıkış yapılırken bir sorun oluştu.');
      return false;
    }
  }, [auth]);

  const refreshEmailVerification = useCallback(async (): Promise<void> => {
    if (!authUser) return;
    setCheckingVerify(true);
    try {
      const updated = await auth.reloadCurrentUser();
      if (updated?.emailVerified) {
        setAuthUser(updated);
        await tripRepository.ensureUserProfile(updated);
        toast.success('E-postan doğrulandı! Kişisel bulut rota arşivin aktif.');
      } else {
        toast.info(
          'E-posta henüz doğrulanmamış görünüyor. Gelen kutunu kontrol et.',
        );
      }
    } catch {
      toast.error('Doğrulama durumu kontrol edilemedi.');
    } finally {
      setCheckingVerify(false);
    }
  }, [auth, authUser, tripRepository]);

  const resendVerificationEmail = useCallback(async (): Promise<void> => {
    if (!authUser) return;
    try {
      await auth.resendVerificationEmail();
      toast.success('Doğrulama bağlantısı e-posta adresine tekrar gönderildi.');
    } catch {
      toast.error(
        'Doğrulama e-postası şu an gönderilemedi. Biraz sonra tekrar dene.',
      );
    }
  }, [auth, authUser]);

  return {
    authPort: auth,
    isCloudAuthConfigured: auth.isConfigured,
    authReady,
    authUser,
    checkingVerify,
    signOut,
    refreshEmailVerification,
    resendVerificationEmail,
  };
}
