/**
 * Google Identity Services (GIS) helper for direct Google Sign-In
 * with Supabase `signInWithIdToken` + SHA-256 nonce verification.
 *
 * Why:
 * - Avoids redirecting users through `https://<project-ref>.supabase.co/auth/v1/callback`,
 *   so Google's sign-in dialog displays the game's origin/app name instead of a raw Supabase subdomain.
 * - Requires zero Supabase Dashboard changes when SHA-256 nonce verification is used.
 * - Gracefully falls back to standard `supabase.auth.signInWithOAuth` when `VITE_GOOGLE_CLIENT_ID`
 *   is not configured or when GIS cannot load (e.g. strict adblock / offline).
 */

export interface GoogleCredentialResponse {
  credential?: string;
  select_by?: string;
  clientId?: string;
}

export interface GoogleIdConfiguration {
  client_id: string;
  callback: (response: GoogleCredentialResponse) => void;
  nonce?: string;
  auto_select?: boolean;
  cancel_on_tap_outside?: boolean;
  context?: 'signin' | 'signup' | 'use';
  ux_mode?: 'popup' | 'redirect';
  itp_support?: boolean;
  use_fedcm_for_prompt?: boolean;
}

export interface GoogleRenderButtonOptions {
  type?: 'standard' | 'icon';
  theme?: 'outline' | 'filled_blue' | 'filled_black';
  size?: 'large' | 'medium' | 'small';
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
  shape?: 'rectangular' | 'pill' | 'circle' | 'square';
  logo_alignment?: 'left' | 'center';
  width?: number | string;
  locale?: string;
}

interface GoogleAccountsIdApi {
  initialize: (config: GoogleIdConfiguration) => void;
  renderButton: (parent: HTMLElement, options: GoogleRenderButtonOptions) => void;
  prompt: () => void;
  cancel: () => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsIdApi;
      };
    };
  }
}

export interface OAuthNoncePair {
  /** Raw unhashed nonce passed to `supabase.auth.signInWithIdToken({ nonce })`. */
  rawNonce: string;
  /** SHA-256 hex digest passed to Google Identity Services `initialize({ nonce })`. */
  hashedNonce: string;
}

const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client';
const GIS_SCRIPT_ID = 'google-identity-services-sdk';

let gisLoadPromise: Promise<boolean> | null = null;

/**
 * Returns the configured Google OAuth Client ID (`*.apps.googleusercontent.com`),
 * or an empty string when direct Google Sign-In is not configured yet.
 */
export function getGoogleClientId(override?: string): string {
  if (typeof override === 'string') return override.trim();
  return (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim();
}

export const isGoogleDirectSignInConfigured = Boolean(getGoogleClientId());

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Computes a lowercase SHA-256 hex digest using Web Crypto API.
 */
export async function sha256Hex(input: string): Promise<string> {
  if (typeof globalThis.crypto?.subtle?.digest !== 'function') {
    throw new Error('เบราว์เซอร์ไม่รองรับการเข้ารหัส SHA-256 สำหรับยืนยันตัวตน');
  }
  const encoded = new TextEncoder().encode(input);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
  return bytesToHex(new Uint8Array(digest));
}

/**
 * Generates a fresh cryptographic nonce pair for GIS + Supabase `signInWithIdToken`.
 * - Send `hashedNonce` to `google.accounts.id.initialize({ nonce: hashedNonce })`.
 * - Send `rawNonce` to `supabase.auth.signInWithIdToken({ provider: 'google', token, nonce: rawNonce })`.
 */
export async function createOAuthNoncePair(): Promise<OAuthNoncePair> {
  if (typeof globalThis.crypto?.getRandomValues !== 'function') {
    throw new Error('เบราว์เซอร์ไม่รองรับการสร้างรหัสสุ่มความปลอดภัย');
  }
  const randomBytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(randomBytes);
  const rawNonce = bytesToHex(randomBytes);
  const hashedNonce = await sha256Hex(rawNonce);
  return { rawNonce, hashedNonce };
}

/**
 * Lazily loads Google Identity Services (`https://accounts.google.com/gsi/client`) once.
 * Resolves to `true` when `window.google.accounts.id` is ready, or `false` on failure/timeout.
 */
export function loadGoogleIdentityScript(timeoutMs = 8000): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(false);
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve(true);
  }
  if (gisLoadPromise) {
    return gisLoadPromise;
  }

  gisLoadPromise = new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (!ok) {
        // Allow retry later if network recovers
        gisLoadPromise = null;
      }
      resolve(ok);
    };

    const timer = window.setTimeout(() => finish(Boolean(window.google?.accounts?.id)), timeoutMs);

    const existing = document.getElementById(GIS_SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => {
        window.clearTimeout(timer);
        finish(Boolean(window.google?.accounts?.id));
      });
      existing.addEventListener('error', () => {
        window.clearTimeout(timer);
        finish(false);
      });
      return;
    }

    const script = document.createElement('script');
    script.id = GIS_SCRIPT_ID;
    script.src = GIS_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      window.clearTimeout(timer);
      finish(Boolean(window.google?.accounts?.id));
    };
    script.onerror = () => {
      window.clearTimeout(timer);
      finish(false);
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

export interface RenderGoogleButtonParams {
  container: HTMLElement;
  clientId?: string;
  onCredential: (idToken: string, rawNonce: string) => void | Promise<void>;
  onError?: (message: string) => void;
  buttonOptions?: GoogleRenderButtonOptions;
}

/**
 * Initializes GIS with a fresh SHA-256 nonce and renders the official Google Sign-In button
 * into `container` (works reliably on both desktop and iOS Safari).
 *
 * Returns `true` if the button rendered successfully, or `false` so callers can show fallback UI.
 */
export async function renderGoogleSignInButton(
  params: RenderGoogleButtonParams,
): Promise<boolean> {
  const clientId = getGoogleClientId(params.clientId);
  if (!clientId) return false;

  const loaded = await loadGoogleIdentityScript();
  const idApi = typeof window !== 'undefined' ? window.google?.accounts?.id : undefined;
  if (!loaded || !idApi) return false;

  try {
    const { rawNonce, hashedNonce } = await createOAuthNoncePair();

    idApi.initialize({
      client_id: clientId,
      nonce: hashedNonce,
      context: 'signin',
      ux_mode: 'popup',
      itp_support: true,
      use_fedcm_for_prompt: true,
      callback: (response: GoogleCredentialResponse) => {
        const token = response?.credential?.trim();
        if (!token) {
          params.onError?.('ไม่ได้รับข้อมูลยืนยันตัวตนจาก Google กรุณาลองใหม่อีกครั้ง');
          return;
        }
        void params.onCredential(token, rawNonce);
      },
    });

    params.container.innerHTML = '';
    idApi.renderButton(params.container, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'signin_with',
      shape: 'rectangular',
      logo_alignment: 'left',
      locale: 'th',
      ...params.buttonOptions,
    });

    return true;
  } catch (err) {
    params.onError?.(
      err instanceof Error ? err.message : 'ไม่สามารถเตรียมปุ่มเข้าสู่ระบบ Google ได้',
    );
    return false;
  }
}
