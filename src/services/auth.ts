import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import type { AuthUserProfile } from '../types/savings';

// Strictly least-privilege scope for private Google Drive appDataFolder storage
export const DRIVE_APPDATA_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

function createGoogleProvider(forceAccountSelect = false): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.addScope(DRIVE_APPDATA_SCOPE);
  if (forceAccountSelect) {
    provider.setCustomParameters({ prompt: 'select_account' });
  }
  return provider;
}

// Flag to indicate an active popup sign-in flow
let isSigningIn = false;
// In-memory only OAuth access token cache — NEVER stored in localStorage/sessionStorage
let cachedAccessToken: string | null = null;

function mapUserProfile(user: User): AuthUserProfile {
  return {
    uid: user.uid,
    displayName: user.displayName || user.email?.split('@')[0] || 'Google User',
    email: user.email || '',
    photoURL: user.photoURL || null,
  };
}

export function initAuth(
  onAuthSuccess: (user: AuthUserProfile, token: string) => void,
  onAuthFailure: () => void
): () => void {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess(mapUserProfile(user), cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure();
    }
  });
}

export async function googleSignIn(
  forceAccountSelect = false
): Promise<{ user: AuthUserProfile; accessToken: string }> {
  try {
    isSigningIn = true;
    const provider = createGoogleProvider(forceAccountSelect);
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error(
        'Google Drive access permission was not granted. Please allow Google Drive app data access to continue.'
      );
    }
    cachedAccessToken = credential.accessToken;
    return {
      user: mapUserProfile(result.user),
      accessToken: cachedAccessToken,
    };
  } finally {
    isSigningIn = false;
  }
}

export async function refreshGoogleAccessToken(): Promise<{
  user: AuthUserProfile;
  accessToken: string;
}> {
  return googleSignIn(false);
}

export function getAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearCachedToken(): void {
  cachedAccessToken = null;
}

export async function googleSignOut(): Promise<void> {
  cachedAccessToken = null;
  await auth.signOut();
}
