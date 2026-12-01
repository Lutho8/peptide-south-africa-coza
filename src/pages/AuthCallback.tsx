import { useEffect, useRef, useState } from 'react';
import { Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { resolveAuthCallback } from '@/lib/authCallback';
import { track } from '@/lib/analytics';

export default function AuthCallback() {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Processing authentication...');

  const callback = useRef({ search: window.location.search, hash: window.location.hash });
  const exchange = useRef<ReturnType<typeof resolveAuthCallback> | null>(null);

  useEffect(() => {
    let current = true;
    let timer: number | undefined;
    const handleCallback = async () => {
      if (!exchange.current) {
        window.history.replaceState(window.history.state, '', window.location.pathname);
        exchange.current = resolveAuthCallback(
          callback.current.search,
          (code) => supabase.auth.exchangeCodeForSession(code),
          { hash: callback.current.hash, setSession: (credentials) => supabase.auth.setSession(credentials) },
        );
        callback.current = { search: '', hash: '' };
      }
      const outcome = await exchange.current;
      if (!current) return;
      setStatus(outcome.status);
      setMessage(outcome.message);
      track(outcome.status === 'success' ? 'sign_in_completed' : 'auth_callback_failed', {
        method: 'oauth_or_email_link',
        reason: outcome.reason,
      });
      if (outcome.status === 'success') {
        timer = window.setTimeout(() => window.location.replace(outcome.redirectTo), 1200);
      }
    };

    void handleCallback();
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="text-center space-y-4 max-w-sm">
        {status === 'loading' && (
          <>
            <Loader2 className="w-10 h-10 animate-spin text-primary mx-auto" />
            <h1 className="text-xl font-semibold text-foreground">Completing sign-in...</h1>
          </>
        )}
        {status === 'success' && (
          <>
            <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto" />
            <h1 className="text-xl font-semibold text-foreground">Welcome back!</h1>
          </>
        )}
        {status === 'error' && (
          <>
            <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
            <h1 className="text-xl font-semibold text-foreground">Sign-in failed</h1>
          </>
        )}
        <p className="text-muted-foreground text-sm">{message}</p>
        {status === 'error' && <a href="/" className="inline-block rounded-lg border px-4 py-2 text-sm font-medium">Back to sign-in</a>}
      </div>
    </div>
  );
}
