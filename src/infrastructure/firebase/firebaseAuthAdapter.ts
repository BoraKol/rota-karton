import {
  createUserWithEmailAndPassword,
  onAuthStateChanged as firebaseOnAuthStateChanged,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import type { AuthUser } from '../../domain/entities/trip';
import type { AuthUnsubscribe, IAuthPort } from '../../domain/ports/authPort';
import type { FirebaseRuntime } from './firebaseClient';

function toDomainAuthUser(user: User): AuthUser {
  const isGoogle = user.providerData.some((p) => p.providerId === 'google.com');
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    emailVerified: user.emailVerified,
    provider: isGoogle ? 'google' : 'password',
  };
}

export function mapAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Geçerli bir e-posta adresi gir.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'E-posta veya şifre hatalı. Bilgilerini kontrol edip tekrar dene.';
    case 'auth/email-already-in-use':
      return 'Bu e-posta adresiyle zaten bir hesap var. "Giriş Yap" sekmesinden devam edebilirsin.';
    case 'auth/weak-password':
      return 'Şifren en az 6 karakter olmalı.';
    case 'auth/popup-closed-by-user':
      return 'Google giriş penceresi kapatıldı. Hazır olduğunda tekrar deneyebilirsin.';
    case 'auth/popup-blocked':
      return 'Tarayıcı açılır pencereyi engelledi. İzin verip tekrar dene.';
    case 'auth/too-many-requests':
      return 'Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.';
    case 'auth/operation-not-allowed':
      return 'E-posta/Şifre girişi şu an etkin değil. Google ile giriş yapabilir veya Firebase Authentication ayarlarından bu yöntemi etkinleştirebilirsin.';
    case 'auth/network-request-failed':
      return 'Kimlik doğrulama sunucusuna ulaşılamadı. İnternet bağlantını kontrol et.';
    default:
      return 'Giriş sırasında bir sorun oluştu. Lütfen tekrar dene.';
  }
}

export class FirebaseAuthAdapter implements IAuthPort {
  public readonly isConfigured = true;
  private readonly runtime: FirebaseRuntime;

  constructor(runtime: FirebaseRuntime) {
    this.runtime = runtime;
  }

  public onAuthStateChanged(
    listener: (user: AuthUser | null) => void,
  ): AuthUnsubscribe {
    return firebaseOnAuthStateChanged(this.runtime.auth, (user) => {
      listener(user ? toDomainAuthUser(user) : null);
    });
  }

  public async signInWithGoogle(): Promise<AuthUser> {
    try {
      const cred = await signInWithPopup(
        this.runtime.auth,
        this.runtime.googleProvider,
      );
      return toDomainAuthUser(cred.user);
    } catch (error) {
      throw new Error(mapAuthErrorMessage(error), { cause: error });
    }
  }

  public async signInWithEmail(email: string, password: string): Promise<AuthUser> {
    try {
      const cred = await signInWithEmailAndPassword(
        this.runtime.auth,
        email,
        password,
      );
      return toDomainAuthUser(cred.user);
    } catch (error) {
      throw new Error(mapAuthErrorMessage(error), { cause: error });
    }
  }

  public async signUpWithEmail(
    email: string,
    password: string,
    displayName: string,
  ): Promise<{ user: AuthUser; verificationEmailSent: boolean }> {
    try {
      const cred = await createUserWithEmailAndPassword(
        this.runtime.auth,
        email,
        password,
      );
      await updateProfile(cred.user, {
        displayName: displayName.trim().slice(0, 80),
      });

      let verificationEmailSent = false;
      try {
        await sendEmailVerification(cred.user);
        verificationEmailSent = true;
      } catch {
        verificationEmailSent = false;
      }

      return {
        user: {
          ...toDomainAuthUser(cred.user),
          displayName: displayName.trim().slice(0, 80),
        },
        verificationEmailSent,
      };
    } catch (error) {
      throw new Error(mapAuthErrorMessage(error), { cause: error });
    }
  }

  public async reloadCurrentUser(): Promise<AuthUser | null> {
    const current = this.runtime.auth.currentUser;
    if (!current) return null;
    await reload(current);
    return this.runtime.auth.currentUser
      ? toDomainAuthUser(this.runtime.auth.currentUser)
      : null;
  }

  public async resendVerificationEmail(): Promise<void> {
    const current = this.runtime.auth.currentUser;
    if (!current) {
      throw new Error('Aktif oturum bulunamadı.');
    }
    await sendEmailVerification(current);
  }

  public async signOut(): Promise<void> {
    await firebaseSignOut(this.runtime.auth);
  }
}

/**
 * Null Object adapter used when Firebase environment variables are omitted,
 * allowing local/guest workflows to run cleanly with zero runtime crashes.
 */
export class NullAuthAdapter implements IAuthPort {
  public readonly isConfigured = false;

  public onAuthStateChanged(
    listener: (user: AuthUser | null) => void,
  ): AuthUnsubscribe {
    listener(null);
    return () => {};
  }

  public async signInWithGoogle(): Promise<AuthUser> {
    throw new Error(
      'Bulut hesap servisi bu kurulumda yapılandırılmamış. Misafir çalışma masasını kullanabilirsin.',
    );
  }

  public async signInWithEmail(): Promise<AuthUser> {
    throw new Error(
      'Bulut hesap servisi bu kurulumda yapılandırılmamış. Misafir çalışma masasını kullanabilirsin.',
    );
  }

  public async signUpWithEmail(): Promise<{
    user: AuthUser;
    verificationEmailSent: boolean;
  }> {
    throw new Error(
      'Bulut hesap servisi bu kurulumda yapılandırılmamış. Misafir çalışma masasını kullanabilirsin.',
    );
  }

  public async reloadCurrentUser(): Promise<AuthUser | null> {
    return null;
  }

  public async resendVerificationEmail(): Promise<void> {
    return;
  }

  public async signOut(): Promise<void> {
    return;
  }
}
