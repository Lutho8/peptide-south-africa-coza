import { getDashboardHref, PASSWORD_RECOVERY_PATH } from '@/lib/authRedirect';

type AuthSessionResult = Promise<{
  data: { session: unknown | null };
  error: { message?: string } | null;
}>;
export type AuthCodeExchange = (code: string) => AuthSessionResult;
type LegacyAuthSession = (credentials: { access_token: string; refresh_token: string }) => AuthSessionResult;

export interface AuthCallbackOutcome {
  status: 'success' | 'error';
  message: string;
  redirectTo: string;
  reason:
    | 'signed_in'
    | 'password_recovery'
    | 'provider_error'
    | 'missing_code'
    | 'exchange_error'
    | 'missing_session'
    | 'unexpected_error';
}

/**
 * Keep callback detection in one place so BrowserRouter, HashRouter and legacy
 * root callbacks cannot drift into different sign-in behaviour.
 */
export function isAuthCallbackLocation(pathname: string, search: string, hash = ''): boolean {
  if (pathname === '/auth/callback' || pathname === '/auth/callback/') return true;
  if (pathname !== '/' && pathname !== '') return false;

  const params = new URLSearchParams(search);
  const fragment = new URLSearchParams(hash.replace(/^#/, ''));
  return params.has('code') || params.has('error') || params.has('error_description')
    || fragment.has('access_token') || fragment.has('error');
}

/**
 * Resolve every callback state without exposing provider or database internals
 * to the interface. This pure boundary is intentionally covered by the fast
 * authentication CI gate.
 */
export async function resolveAuthCallback(
  search: string,
  exchangeCodeForSession: AuthCodeExchange,
  legacy?: { hash: string; setSession: LegacyAuthSession },
): Promise<AuthCallbackOutcome> {
  const params = new URLSearchParams(search);
  const fragment = new URLSearchParams(legacy?.hash.replace(/^#/, '') ?? '');
  const providerError = params.get('error') || fragment.get('error');
  const accessToken = fragment.get('access_token');
  const refreshToken = fragment.get('refresh_token');
  const code = params.get('code');
  const isPasswordRecovery = params.get('flow') === 'password-recovery' || fragment.get('type') === 'recovery';

  if (providerError) {
    return {
      status: 'error',
      message: 'We could not complete sign-in. Please try again or use an email sign-in link.',
      redirectTo: '/',
      reason: 'provider_error',
    };
  }

  const completeSession = code
    ? () => exchangeCodeForSession(code)
    : legacy && accessToken && refreshToken
      ? () => legacy.setSession({ access_token: accessToken, refresh_token: refreshToken })
      : null;

  if (!completeSession) {
    return {
      status: 'error',
      message: 'This sign-in link is incomplete or has already been used. Please start again.',
      redirectTo: '/',
      reason: 'missing_code',
    };
  }

  try {
    const { data, error } = await completeSession();
    if (error) {
      return {
        status: 'error',
        message: 'We could not verify this link. Start again and open the new link in the browser where you requested it.',
        redirectTo: '/',
        reason: 'exchange_error',
      };
    }

    if (!data.session) {
      return {
        status: 'error',
        message: 'Authentication was not completed. Please start sign-in again.',
        redirectTo: '/',
        reason: 'missing_session',
      };
    }

    if (isPasswordRecovery) {
      return {
        status: 'success',
        message: 'Recovery verified. Opening password setup…',
        redirectTo: PASSWORD_RECOVERY_PATH,
        reason: 'password_recovery',
      };
    }

    return {
      status: 'success',
      message: 'Signed in successfully. Opening your dashboard…',
      redirectTo: getDashboardHref(),
      reason: 'signed_in',
    };
  } catch {
    return {
      status: 'error',
      message: 'Something went wrong. Please start sign-in again.',
      redirectTo: '/',
      reason: 'unexpected_error',
    };
  }
}
