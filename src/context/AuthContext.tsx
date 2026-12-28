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
  resetPasswordByEmail,
  signInWithEmail,
  signInWithGoogle,
  signInWithGoogleRedirect,
  signUpWithEmail,
} from '../lib/firebase.ts';
import {
  loadLocalProfilePatch,
  saveLocalProfilePatch,
} from '../lib/localProfileStore.ts';
import type { UserProfile } from '../types/research.ts';

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  loading: boolean;
  authError: string | null;
  signIn: () => Promise<UserProfile | null>;
  signInEmail: (email: string, password: string) => Promise<UserProfile | null>;
  signUpEmail: (
    fullName: string,
    email: string,
    password: string,
  ) => Promise<UserProfile | null>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  signOutUser: () => Promise<void>;
  refreshProfile: () => Promise<UserProfile | null>;
  updateLocalProfile: (patch: Partial<UserProfile>) => void;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function buildFallbackProfile(
  fbUser: FirebaseUser,
  preferredName?: string,
): UserProfile {
  const localPatch = loadLocalProfilePatch(fbUser.uid) ?? {};
  return {
    id: 0,
    uid: fbUser.uid,
    email: fbUser.email || '',
    fullName:
      preferredName?.trim() ||
      fbUser.displayName ||
      fbUser.email?.split('@')[0] ||
      'Researcher',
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
    ...localPatch,
  };
}

function formatFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const host =
    typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  switch (code) {
    case 'auth/unauthorized-domain':
      return `Domain "${host}" is not yet authorized in Firebase Auth. Add "${host}" under Firebase Console → Project "${FIREBASE_PROJECT_ID}" → Authentication → Settings → Authorized domains, then refresh and try again.`;
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing login. Please try again.';
    case 'auth/cancelled-popup-request':
      return 'Sign-in request was cancelled. Please click Continue with Google once.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Redirecting to Google sign-in...';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please switch to Sign In instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please check your details and try again.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment and try again.';
    case 'auth/operation-not-allowed':
      return `Email/Password sign-in is not yet enabled in Firebase Console → Project "${FIREBASE_PROJECT_ID}" → Authentication → Sign-in method → Email/Password.`;
    case 'auth/network-request-failed':
      return 'Network error while contacting authentication servers. Please check your connection and retry.';
    default:
      return err instanceof Error
        ? err.message
        : 'Sign-in was interrupted or blocked by the browser.';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const syncProfile = useCallback(
    async (
      fbUserOverride?: FirebaseUser | null,
      preferredName?: string,
    ): Promise<UserProfile | null> => {
      const activeUser = fbUserOverride ?? auth.currentUser;
      try {
        const response = await authFetch('/api/auth/me');
        const contentType = response.headers.get('content-type') || '';

        if (
          response.status === 404 ||
          !contentType.includes('application/json')
        ) {
          if (activeUser) {
            const fallback = buildFallbackProfile(activeUser, preferredName);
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
          const fallback = buildFallbackProfile(activeUser, preferredName);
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

  const signInEmail = useCallback(
    async (email: string, password: string): Promise<UserProfile | null> => {
      setAuthError(null);
      try {
        const cred = await signInWithEmail(email, password);
        return await syncProfile(cred.user);
      } catch (err) {
        setAuthError(formatFirebaseAuthError(err));
        return null;
      }
    },
    [syncProfile],
  );

  const signUpEmail = useCallback(
    async (
      fullName: string,
      email: string,
      password: string,
    ): Promise<UserProfile | null> => {
      setAuthError(null);
      try {
        const cred = await signUpWithEmail(fullName, email, password);
        return await syncProfile(cred.user, fullName);
      } catch (err) {
        setAuthError(formatFirebaseAuthError(err));
        return null;
      }
    },
    [syncProfile],
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    setAuthError(null);
    try {
      await resetPasswordByEmail(email);
      return true;
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
      return false;
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await logOut();
    setProfile(null);
    setFirebaseUser(null);
    setAuthError(null);
  }, []);

  const updateLocalProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      const uid = auth.currentUser?.uid || profile?.uid || '';
      if (uid) {
        saveLocalProfilePatch(uid, patch);
      }
      setProfile((prev) => (prev ? { ...prev, ...patch } : prev));
    },
    [profile?.uid],
  );

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        authError,
        signIn,
        signInEmail,
        signUpEmail,
        sendPasswordReset,
        signOutUser,
        refreshProfile: syncProfile,
        updateLocalProfile,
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
