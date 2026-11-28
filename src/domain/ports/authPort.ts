import type { AuthUser } from '../entities/trip';

export type AuthUnsubscribe = () => void;

export interface IAuthPort {
  readonly isConfigured: boolean;
  onAuthStateChanged(listener: (user: AuthUser | null) => void): AuthUnsubscribe;
  signInWithGoogle(): Promise<AuthUser>;
  signInWithEmail(email: string, password: string): Promise<AuthUser>;
  signUpWithEmail(
    email: string,
    password: string,
    displayName: string,
  ): Promise<{ user: AuthUser; verificationEmailSent: boolean }>;
  reloadCurrentUser(): Promise<AuthUser | null>;
  resendVerificationEmail(): Promise<void>;
  signOut(): Promise<void>;
}
