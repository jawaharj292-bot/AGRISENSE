import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2, Sprout } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { btnPrimary, btnSecondary } from '../components/ui/CommonUI';

export default function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('verifying'); // verifying | success | error
  const [message, setMessage] = useState('Verifying your email link securely...');

  useEffect(() => {
    let active = true;
    let redirectTimer;

    async function handleCallback() {
      if (!supabase) {
        if (active) {
          setStatus('error');
          setMessage('Supabase client is not configured.');
        }
        return;
      }

      // Parse potential error params from query string or hash
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const errorDesc =
        searchParams.get('error_description') ||
        hashParams.get('error_description') ||
        searchParams.get('error') ||
        hashParams.get('error');

      if (errorDesc) {
        if (active) {
          setStatus('error');
          setMessage(decodeURIComponent(errorDesc.replace(/\+/g, ' ')));
        }
        return;
      }

      const rawNext = searchParams.get('next') || '/dashboard';
      // Ensure safe internal redirect only
      const safeNext = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/dashboard';
      const type = searchParams.get('type') || hashParams.get('type');
      const code = searchParams.get('code');
      const tokenHash = searchParams.get('token_hash');

      try {
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else if (tokenHash && type) {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type,
          });
          if (error) throw error;
        } else {
          // Wait briefly for implicit hash detection if present
          const { data: { session } } = await supabase.auth.getSession();
          if (!session) {
            throw new Error('This verification link is invalid or has expired. Please request a new email.');
          }
        }

        const destination = type === 'recovery' ? '/reset-password' : safeNext;
        if (active) {
          setStatus('success');
          setMessage(
            destination === '/reset-password'
              ? 'Verification complete. Redirecting to set your new password...'
              : 'Email verified! Redirecting to your AGRISENSE dashboard...'
          );
          redirectTimer = window.setTimeout(() => {
            navigate(destination, { replace: true });
          }, 900);
        }
      } catch (err) {
        if (active) {
          setStatus('error');
          setMessage(
            err?.message || 'Unable to verify this link. It may have expired or already been used.'
          );
        }
      }
    }

    handleCallback();
    return () => {
      active = false;
      if (redirectTimer) window.clearTimeout(redirectTimer);
    };
  }, [searchParams, navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-emerald-100/50 p-4">
      <div className="w-full max-w-md rounded-3xl border border-emerald-100 bg-white p-8 text-center shadow-xl shadow-emerald-900/5">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white">
          <Sprout className="h-6 w-6" />
        </div>

        {status === 'verifying' && (
          <>
            <Loader2 className="mx-auto h-9 w-9 animate-spin text-emerald-600" />
            <h1 className="mt-4 text-xl font-bold text-slate-900">Verifying Account</h1>
            <p className="mt-2 text-sm text-slate-600">{message}</p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <h1 className="mt-4 text-xl font-bold text-slate-900">Success!</h1>
            <p className="mt-2 text-sm text-slate-600">{message}</p>
          </>
        )}

        {status === 'error' && (
          <>
            <AlertCircle className="mx-auto h-10 w-10 text-rose-600" />
            <h1 className="mt-4 text-xl font-bold text-slate-900">Verification Failed</h1>
            <p className="mt-2 text-sm text-slate-600">{message}</p>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <Link to="/login" className={btnPrimary}>
                Go to Sign In
              </Link>
              <Link to="/register" className={btnSecondary}>
                Create Account
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
