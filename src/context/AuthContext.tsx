import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  auth,
  authFetch,
  consumeGoogleRedirectResult,
  FIREBASE_PROJECT_ID,
  logOut,
  signInWithGoogle,
  signInWithGoogleRedirect,
} from '../lib/firebase.ts';
import type { UserProfile } from '../types/research.ts';

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  loading: boolean;
  authError: string | null;
  signIn: () => Promise<UserProfile | null>;
  signOutUser: () => Promise<void>;
  refreshProfile: () => Promise<UserProfile | null>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function buildFallbackProfile(fbUser: FirebaseUser): UserProfile {
  return {
    id: 0,
    uid: fbUser.uid,
    email: fbUser.email || '',
    fullName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Researcher',
    role: 'intern',
    isVerifiedResearcher: false,
    publicInternConsent: false,
    publicResearcherConsent: false,
    hallNominationStatus: 'None',
    hallNominationNote: null,
    affiliationNote: null,
    bio: null,
    domains: [],
    internDistinction: null,
    country: null,
    professionalTitle: null,
    researcherCategory: null,
    highestQualification: null,
    specialization: null,
    researchExperience: null,
    researchInterests: null,
    cvUrl: null,
    portfolioUrl: null,
    publicationsSummary: null,
    organizationName: null,
    organizationWebsite: null,
    department: null,
    professionalDesignation: null,
    affiliationProofUrl: null,
    researcherVerificationStatus: 'Not Applied',
    affiliationVerificationStatus: 'Not Required',
    verificationNotes: null,
    orcidUrl: null,
    zenodoUrl: null,
    researchGateUrl: null,
    academiaUrl: null,
    googleScholarUrl: null,
    githubUrl: null,
    linkedinUrl: null,
    emailVerified: fbUser.emailVerified,
    accountStatus: 'Active',
    createdAt: fbUser.metadata.creationTime || new Date().toISOString(),
  };
}

function formatFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const host =
    typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  if (code === 'auth/unauthorized-domain') {
    return `Domain "${host}" is not yet authorized in Firebase Auth. Add "${host}" under Firebase Console → Project "${FIREBASE_PROJECT_ID}" → Authentication → Settings → Authorized domains, then refresh and try again.`;
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Google sign-in popup was closed before completing login. Please try again.';
  }
  if (code === 'auth/cancelled-popup-request') {
    return 'Sign-in request was cancelled. Please click Continue with Google once.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Your browser blocked the Google sign-in popup. Redirecting to Google sign-in...';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while contacting Google Sign-In. Please check your connection and retry.';
  }
  return err instanceof Error
    ? err.message
    : 'Sign-in was interrupted or blocked by the browser.';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const syncProfile = useCallback(
    async (fbUserOverride?: FirebaseUser | null): Promise<UserProfile | null> => {
      const activeUser = fbUserOverride ?? auth.currentUser;
      try {
        const response = await authFetch('/api/auth/me');
        const contentType = response.headers.get('content-type') || '';

        // If backend API is not deployed (e.g. static Vercel preview returning 404/HTML),
        // keep the verified Firebase Google identity active instead of failing login.
        if (response.status === 404 || !contentType.includes('application/json')) {
          if (activeUser) {
            const fallback = buildFallbackProfile(activeUser);
            setProfile(fallback);
            setAuthError(null);
            return fallback;
          }
          return null;
        }

        if (!response.ok) {
          const body = await response.json().catch(() => ({}));
          throw new Error(
            body.error || 'Failed to verify session with server.',
          );
        }

        const data = await response.json();
        setProfile(data.user);
        setAuthError(null);
        return data.user as UserProfile;
      } catch (err) {
        if (activeUser && err instanceof TypeError) {
          const fallback = buildFallbackProfile(activeUser);
          setProfile(fallback);
          setAuthError(null);
          return fallback;
        }
        const msg =
          err instanceof Error ? err.message : 'Unable to synchronize account.';
        setAuthError(msg);
        return null;
      }
    },
    [],
  );

  useEffect(() => {
    consumeGoogleRedirectResult().catch((err) => {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code) {
        setAuthError(formatFirebaseAuthError(err));
      }
    });

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        await syncProfile(fbUser);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [syncProfile]);

  const signIn = useCallback(async (): Promise<UserProfile | null> => {
    setAuthError(null);
    try {
      const cred = await signInWithGoogle();
      return await syncProfile(cred.user);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-blocked') {
        setAuthError(formatFirebaseAuthError(err));
        await signInWithGoogleRedirect().catch((redirectErr) => {
          setAuthError(formatFirebaseAuthError(redirectErr));
        });
        return null;
      }
      setAuthError(formatFirebaseAuthError(err));
      return null;
    }
  }, [syncProfile]);

  const signOutUser = useCallback(async () => {
    await logOut();
    setProfile(null);
    setFirebaseUser(null);
    setAuthError(null);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        authError,
        signIn,
        signOutUser,
        refreshProfile: syncProfile,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
