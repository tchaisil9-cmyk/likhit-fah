import * as Sentry from '@sentry/react';

const dsn = (import.meta.env.VITE_SENTRY_DSN ?? '').trim();

export const isSentryEnabled = Boolean(dsn);

/**
 * Initialize Sentry error & performance monitoring before React renders.
 * Safe no-op when VITE_SENTRY_DSN is absent so local/offline builds still work.
 */
export function initSentry(): void {
  if (!isSentryEnabled) return;
  Sentry.init({
    dsn,
    environment: import.meta.env.PROD ? 'production' : 'development',
    release: 'likhit-fah@1.1.0',
    integrations: [Sentry.browserTracingIntegration()],
    // Lower sampling in production to preserve free quota while still tracking slow loads
    tracesSampleRate: import.meta.env.PROD ? 0.2 : 1.0,
    beforeSend(event) {
      // Drop noisy browser extension errors unrelated to game code
      const firstValue = event.exception?.values?.[0]?.value ?? '';
      if (firstValue.includes('ResizeObserver loop')) return null;
      return event;
    },
  });
}

export function setSentryUserId(userId: string | null): void {
  if (!isSentryEnabled) return;
  // Store opaque UUID only (no email/name) to respect our privacy policy
  Sentry.setUser(userId ? { id: userId } : null);
}

export function captureAppError(
  error: unknown,
  context?: Record<string, string | number | boolean>,
): void {
  if (!isSentryEnabled) return;
  Sentry.captureException(error, context ? { extra: context } : undefined);
}

export { Sentry };
