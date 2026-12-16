import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const GMAIL_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
] as const;

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

let isSigningIn = false;
let authSource: 'firebase' | 'gis' | null = null;
// Strictly in-memory OAuth access token cache (never persisted to localStorage or sessionStorage)
let cachedGmailAccessToken: string | null = null;
let cachedGmailEmail = '';

export class GmailAuthError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'GmailAuthError';
    this.code = code;
  }
}

interface GisTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string; hint?: string }) => void;
}

interface GoogleAccountsWindow extends Window {
  google?: {
    accounts?: {
      oauth2?: {
        initTokenClient: (config: {
          client_id: string;
          scope: string;
          hint?: string;
          callback: (resp: GisTokenResponse) => void;
          error_callback?: (err: { type?: string; message?: string }) => void;
        }) => GisTokenClient;
      };
    };
  };
}

function createGmailProvider(loginHint?: string): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  for (const scope of GMAIL_SCOPES) {
    provider.addScope(scope);
  }
  provider.setCustomParameters({
    prompt: 'select_account consent',
    ...(loginHint ? { login_hint: loginHint } : {}),
  });
  return provider;
}

async function loadGisScript(): Promise<void> {
  if (typeof window === 'undefined') {
    throw new GmailAuthError('unsupported', 'Google sign-in requires a browser.');
  }
  const w = window as GoogleAccountsWindow;
  if (w.google?.accounts?.oauth2?.initTokenClient) return;

  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      if ((window as GoogleAccountsWindow).google?.accounts?.oauth2?.initTokenClient) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new GmailAuthError('network', 'Could not load Google Identity script.')),
        { once: true }
      );
      window.setTimeout(() => {
        if ((window as GoogleAccountsWindow).google?.accounts?.oauth2?.initTokenClient) {
          resolve();
        } else {
          reject(new GmailAuthError('network', 'Timed out loading Google Identity script.'));
        }
      }, 6000);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new GmailAuthError('network', 'Could not load Google Sign-In script.'));
    document.head.appendChild(script);
  });
}

async function fetchGmailProfileEmail(accessToken: string): Promise<string> {
  try {
    const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return '';
    const data = (await res.json()) as { emailAddress?: string };
    return (data.emailAddress || '').trim().toLowerCase();
  } catch {
    return '';
  }
}

async function signInWithGisFallback(
  loginHint?: string
): Promise<{ email: string; accessToken: string }> {
  const clientId = (firebaseConfig as { oAuthClientId?: string }).oAuthClientId || '';
  if (!clientId) {
    throw new GmailAuthError(
      'missing_client',
      'Google OAuth Client ID is missing in configuration.'
    );
  }

  await loadGisScript();
  const w = window as GoogleAccountsWindow;
  const initTokenClient = w.google?.accounts?.oauth2?.initTokenClient;
  if (!initTokenClient) {
    throw new GmailAuthError(
      'gis_unavailable',
      'Google Identity OAuth client could not initialize.'
    );
  }

  const accessToken = await new Promise<string>((resolve, reject) => {
    const client = initTokenClient({
      client_id: clientId,
      scope: GMAIL_SCOPES.join(' '),
      hint: loginHint,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          const errCode = resp.error === 'access_denied' ? 'cancelled' : 'oauth_error';
          reject(
            new GmailAuthError(
              errCode,
              resp.error_description ||
                'Google Gmail authorization was declined or cancelled.'
            )
          );
          return;
        }
        resolve(resp.access_token);
      },
      error_callback: (err) => {
        const type = err?.type || '';
        if (type === 'popup_failed_to_open') {
          reject(
            new GmailAuthError(
              'popup_blocked',
              'Your browser blocked the Google Sign-In popup inside this embedded preview.'
            )
          );
          return;
        }
        if (type === 'popup_closed') {
          reject(
            new GmailAuthError(
              'cancelled',
              'Google Sign-In popup was closed before completing authorization.'
            )
          );
          return;
        }
        reject(
          new GmailAuthError(
            'oauth_error',
            err?.message || 'Google Sign-In failed to complete.'
          )
        );
      },
    });

    client.requestAccessToken({
      prompt: 'consent',
      ...(loginHint ? { hint: loginHint } : {}),
    });
  });

  const email = (await fetchGmailProfileEmail(accessToken)) || (loginHint || '').toLowerCase();
  return { email, accessToken };
}

function mapFirebaseAuthError(err: unknown): GmailAuthError {
  const fbCode =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const rawMessage = err instanceof Error ? err.message : 'Google Sign-In failed.';

  if (fbCode === 'auth/popup-blocked') {
    return new GmailAuthError(
      'popup_blocked',
      'Browser blocked the Google Sign-In popup. Allow popups or open the dashboard in a standalone tab.'
    );
  }
  if (fbCode === 'auth/popup-closed-by-user' || fbCode === 'auth/cancelled-popup-request') {
    return new GmailAuthError(
      'cancelled',
      'Google Sign-In popup was closed before finishing. Please try again and allow Gmail permissions.'
    );
  }
  if (fbCode === 'auth/unauthorized-domain') {
    return new GmailAuthError(
      'unauthorized_domain',
      `Current host (${typeof window !== 'undefined' ? window.location.hostname : 'preview'}) is not yet added to Firebase Authorized Domains.`
    );
  }
  if (fbCode === 'auth/network-request-failed') {
    return new GmailAuthError(
      'network',
      'Network error while contacting Google Sign-In. Please check your connection and retry.'
    );
  }
  return new GmailAuthError(fbCode || 'unknown', rawMessage);
}

export function isEmbeddedPreview(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

export function initGmailAuth(
  onAuthSuccess?: (user: { email: string }, accessToken: string) => void,
  onAuthCleared?: (user: { email: string } | null) => void
): () => void {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (authSource === 'gis' && cachedGmailAccessToken) {
      onAuthSuccess?.(
        { email: cachedGmailEmail || user?.email || '' },
        cachedGmailAccessToken
      );
      return;
    }
    if (user && cachedGmailAccessToken) {
      cachedGmailEmail = (user.email || cachedGmailEmail || '').toLowerCase();
      onAuthSuccess?.({ email: cachedGmailEmail }, cachedGmailAccessToken);
      return;
    }
    if (!user && !isSigningIn) {
      cachedGmailAccessToken = null;
      cachedGmailEmail = '';
      authSource = null;
      onAuthCleared?.(null);
      return;
    }
    if (user && !cachedGmailAccessToken && !isSigningIn) {
      onAuthCleared?.({ email: (user.email || '').toLowerCase() });
    }
  });
}

export async function googleSignInForGmail(
  loginHint = 'ankurmishrastudent@gmail.com'
): Promise<{ email: string; accessToken: string }> {
  try {
    isSigningIn = true;
    const provider = createGmailProvider(loginHint);
    try {
      const result = await signInWithPopup(auth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        authSource = 'firebase';
        cachedGmailAccessToken = credential.accessToken;
        cachedGmailEmail = (result.user.email || loginHint).toLowerCase();
        return { email: cachedGmailEmail, accessToken: cachedGmailAccessToken };
      }
      // Firebase returned user without OAuth access token -> use GIS token client
      const gis = await signInWithGisFallback(result.user.email || loginHint);
      authSource = 'gis';
      cachedGmailAccessToken = gis.accessToken;
      cachedGmailEmail = gis.email;
      return gis;
    } catch (fbErr) {
      const mapped = mapFirebaseAuthError(fbErr);
      // If user explicitly cancelled or popup is blocked, surface directly unless domain/environment issue warrants GIS fallback
      if (
        mapped.code === 'unauthorized_domain' ||
        mapped.code === 'auth/operation-not-supported-in-this-environment' ||
        mapped.code === 'auth/internal-error'
      ) {
        const gis = await signInWithGisFallback(loginHint);
        authSource = 'gis';
        cachedGmailAccessToken = gis.accessToken;
        cachedGmailEmail = gis.email;
        return gis;
      }
      throw mapped;
    }
  } finally {
    isSigningIn = false;
  }
}

export function getGmailAccessToken(): string | null {
  return cachedGmailAccessToken;
}

export function getGmailUserEmail(): string {
  return cachedGmailEmail;
}

export function clearGmailAccessToken(): void {
  cachedGmailAccessToken = null;
  authSource = null;
}

export async function logoutGmailAuth(): Promise<void> {
  cachedGmailAccessToken = null;
  cachedGmailEmail = '';
  authSource = null;
  try {
    await auth.signOut();
  } catch {
    // Ignore Firebase signOut errors if signed in via GIS only
  }
}
