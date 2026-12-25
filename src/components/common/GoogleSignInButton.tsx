import React, { useEffect, useRef, useState } from 'react';
import { LogIn } from 'lucide-react';
import {
  isGoogleDirectSignInConfigured,
  renderGoogleSignInButton,
  type GoogleRenderButtonOptions,
} from '../../utils/googleIdentity';

export interface GoogleSignInButtonProps {
  /** Called when Google Identity Services returns a valid ID token + raw nonce. */
  onDirectCredential?: (idToken: string, rawNonce: string) => void | Promise<void>;
  /** Fallback handler using standard Supabase OAuth redirect (`signInWithGoogle`). */
  onFallbackOAuth: () => void;
  /** Optional error callback for toast/banner display. */
  onError?: (message: string) => void;
  /** Visual variant matching existing TitleScreen / AccountCloudSection buttons. */
  variant?: 'hero' | 'compact';
  /** Optional GIS button theme override (`filled_black` for dark ink theme, `outline` for xuan). */
  gisTheme?: GoogleRenderButtonOptions['theme'];
  /** Thai label for the fallback button. */
  fallbackLabel?: string;
  disabled?: boolean;
}

/**
 * Reusable Google Sign-In button with progressive enhancement:
 * 1. When `VITE_GOOGLE_CLIENT_ID` is configured and `onDirectCredential` is provided,
 *    renders the official Google Identity Services button (direct popup/FedCM without `*.supabase.co` redirect).
 * 2. Automatically falls back to the classic `onFallbackOAuth` button if `VITE_GOOGLE_CLIENT_ID`
 *    is unset or if the GIS script is blocked/unavailable.
 */
export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  onDirectCredential,
  onFallbackOAuth,
  onError,
  variant = 'compact',
  gisTheme = 'outline',
  fallbackLabel = 'เข้าสู่ระบบด้วย Google',
  disabled = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canUseDirect = Boolean(isGoogleDirectSignInConfigured && onDirectCredential);
  const [directReady, setDirectReady] = useState(false);
  const [directFailed, setDirectFailed] = useState(false);

  useEffect(() => {
    if (!canUseDirect || !onDirectCredential || disabled) {
      setDirectReady(false);
      return;
    }

    let cancelled = false;
    const container = containerRef.current;
    if (!container) return;

    const width = Math.min(360, Math.max(220, Math.floor(container.clientWidth || 300)));

    void renderGoogleSignInButton({
      container,
      onCredential: onDirectCredential,
      onError,
      buttonOptions: {
        theme: gisTheme,
        size: 'large',
        shape: variant === 'hero' ? 'pill' : 'rectangular',
        width,
      },
    }).then((ok) => {
      if (cancelled) return;
      setDirectReady(ok);
      setDirectFailed(!ok);
    });

    return () => {
      cancelled = true;
    };
  }, [canUseDirect, disabled, gisTheme, onDirectCredential, onError, variant]);

  const fallbackClassName =
    variant === 'hero'
      ? 'tm-btn tm-btn-primary tm-btn-lg tm-btn-block tm-hero-cta'
      : 'tm-btn tm-btn-primary tm-btn-block';

  return (
    <div className="tm-stack" style={{ gap: '0.45rem', width: '100%' }}>
      {canUseDirect && !directFailed && (
        <div
          ref={containerRef}
          style={{
            display: directReady ? 'flex' : 'none',
            justifyContent: 'center',
            width: '100%',
            minHeight: 44,
          }}
        />
      )}

      {(!canUseDirect || !directReady || directFailed) && (
        <button
          type="button"
          className={fallbackClassName}
          onClick={onFallbackOAuth}
          disabled={disabled}
        >
          <LogIn size={variant === 'hero' ? 18 : 16} />
          <span>{fallbackLabel}</span>
        </button>
      )}
    </div>
  );
};
