import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { btnPrimary, btnSecondary } from '../components/ui/CommonUI';

export default function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('verifying');
  const [message, setMessage] = useState('Verifying your email link securely...');

  useEffect(() => {
    let active = true;
    let redirectTimer;

    async function handleCallback() {
      if (!supabase) {
        if (active) { setStatus('error'); setMessage('Supabase client is not configured.'); }
        return;
      }

      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const errorDesc = searchParams.get('error_description') || hashParams.get('error_description') || searchParams.get('error') || hashParams.get('error');
      if (errorDesc) {
        if (active) { setStatus('error'); setMessage(decodeURIComponent(errorDesc.replace(/\+/g, ' '))); }
        return;
      }

      const rawNext = searchParams.get('next') || '/dashboard';
      const safeNext = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/dashboard';
      const type = searchParams.get('type') || hashParams.get('type');
      const code = searchParams.get('code');
      const tokenHash = searchParams.get('token_hash');

      try {
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else if (tokenHash && type) {
          const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
          if (error) throw error;
        } else {
          const { data: { session } } = await supabase.auth.getSession();
          if (!session) throw new Error('This verification link is invalid or has expired.');
        }

        const destination = type === 'recovery' ? '/reset-password' : safeNext;
        if (active) {
          setStatus('success');
          setMessage(destination === '/reset-password' ? 'Redirecting to set your new password...' : 'Email verified! Opening your dashboard...');
          redirectTimer = window.setTimeout(() => navigate(destination, { replace: true }), 900);
        }
      } catch (err) {
        if (active) { setStatus('error'); setMessage(err?.message || 'Unable to verify this link.'); }
      }
    }

    handleCallback();
    return () => { active = false; if (redirectTimer) window.clearTimeout(redirectTimer); };
  }, [searchParams, navigate]);

  return (
    <div className="ag-hero-bg relative flex min-h-screen items-center justify-center bg-[var(--background)] p-4">
      <div className="ag-grid-bg pointer-events-none absolute inset-0" />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--card)] p-8 text-center shadow-2xl">
        <div className="mx-auto mb-5 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)] text-sm font-bold text-[var(--accent-foreground)]">A</div>
        {status === 'verifying' && (<><Loader2 className="mx-auto h-8 w-8 animate-spin text-[var(--accent)]" /><h1 className="mt-4 text-lg font-semibold text-[var(--foreground)]">Verifying Account</h1><p className="mt-2 text-xs text-[var(--muted-foreground)]">{message}</p></>)}
        {status === 'success' && (<><CheckCircle2 className="mx-auto h-9 w-9 text-[var(--accent)]" /><h1 className="mt-4 text-lg font-semibold text-[var(--foreground)]">Verified</h1><p className="mt-2 text-xs text-[var(--muted-foreground)]">{message}</p></>)}
        {status === 'error' && (<><AlertCircle className="mx-auto h-9 w-9 text-[var(--danger)]" /><h1 className="mt-4 text-lg font-semibold text-[var(--foreground)]">Verification Failed</h1><p className="mt-2 text-xs text-[var(--muted-foreground)]">{message}</p><div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center"><Link to="/login" className={btnPrimary}>Sign In</Link><Link to="/register" className={btnSecondary}>Create Account</Link></div></>)}
      </div>
    </div>
  );
}
