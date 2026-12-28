import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail, Moon, RefreshCw, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { AlertBanner, btnPrimary, btnSecondary, inputClass, labelClass } from '../components/ui/CommonUI';

export default function LoginPage() {
  const { signIn, resendConfirmation } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setNeedsConfirmation(false);
    setSubmitting(true);
    try {
      await signIn({ email: email.trim(), password });
      navigate(from, { replace: true });
    } catch (err) {
      const msg = err?.message || 'Unable to sign in. Please verify your credentials.';
      setError(msg);
      if (/email not confirmed/i.test(msg)) setNeedsConfirmation(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) return;
    setResending(true);
    setError('');
    setInfo('');
    try {
      await resendConfirmation(email.trim());
      setInfo(`A fresh confirmation email was sent to ${email.trim()}.`);
    } catch (err) {
      setError(err?.message || 'Failed to resend confirmation email.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="ag-hero-bg relative flex min-h-screen items-center justify-center bg-[var(--background)] p-4">
      <div className="ag-grid-bg pointer-events-none absolute inset-0" />
      <button
        onClick={toggleTheme}
        className="absolute right-5 top-5 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
      >
        {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--card)] p-8 shadow-2xl shadow-black/25">
        <Link to="/" className="mb-6 flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-xs font-bold text-[var(--accent-foreground)]">A</span>
          <div>
            <p className="text-sm font-semibold tracking-tight text-[var(--foreground)]">AGRISENSE</p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">Workspace Sign In</p>
          </div>
        </Link>

        <h1 className="text-2xl font-semibold tracking-tight text-[var(--foreground)]">Welcome back</h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Sign in with your Farmer, Expert, or Admin account.
        </p>

        {error && (
          <div className="mt-4 space-y-2">
            <AlertBanner type="error" onClose={() => setError('')}>{error}</AlertBanner>
            {needsConfirmation && (
              <button type="button" onClick={handleResend} disabled={resending} className={`${btnSecondary} w-full py-2 text-xs`}>
                <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
                {resending ? 'Sending email...' : 'Resend Confirmation Email'}
              </button>
            )}
          </div>
        )}

        {info && <div className="mt-4"><AlertBanner type="success" onClose={() => setInfo('')}>{info}</AlertBanner></div>}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className={labelClass}>Email address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[var(--muted-foreground)]" />
              <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="farmer@example.com" className={`${inputClass} pl-10`} />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="password" className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted-foreground)]">Password</label>
              <Link to="/forgot-password" className="text-xs font-medium text-[var(--accent)] hover:underline">Forgot password?</Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[var(--muted-foreground)]" />
              <input id="password" type={showPw ? 'text' : 'password'} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" className={`${inputClass} pl-10 pr-10`} />
              <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute right-3 top-2.5 text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={submitting} className={`${btnPrimary} w-full py-3`}>
            {submitting ? 'Signing in...' : 'Sign In'}
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[var(--muted-foreground)]">
          New to AGRISENSE?{' '}
          <Link to="/register" className="font-semibold text-[var(--accent)] hover:underline">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
