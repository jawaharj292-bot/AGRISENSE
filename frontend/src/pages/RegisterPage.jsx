import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Globe, Lock, Mail, Moon, RefreshCw, Sun, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getAuthRedirectUrl } from '../lib/supabase';
import { AlertBanner, btnPrimary, btnSecondary, inputClass, labelClass } from '../components/ui/CommonUI';

function getPasswordStrength(pw) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { label: 'Weak', color: 'bg-rose-500', width: 'w-1/4' };
  if (score === 2) return { label: 'Fair', color: 'bg-amber-500', width: 'w-2/4' };
  if (score === 3) return { label: 'Good', color: 'bg-sky-500', width: 'w-3/4' };
  return { label: 'Strong', color: 'bg-emerald-500', width: 'w-full' };
}

export default function RegisterPage() {
  const { signUp, resendConfirmation } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('en');
  const [showPw, setShowPw] = useState(false);

  const [error, setError] = useState('');
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResendMessage('');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (password !== confirmPassword) return setError('Passwords do not match.');

    setSubmitting(true);
    try {
      const cleanEmail = email.trim();
      const data = await signUp({ email: cleanEmail, password, fullName: fullName.trim(), preferredLanguage });
      if (data?.session) navigate('/dashboard', { replace: true });
      else {
        setRegisteredEmail(cleanEmail);
        setCooldown(45);
      }
    } catch (err) {
      setError(err?.message || 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!registeredEmail || cooldown > 0) return;
    setResending(true);
    setResendMessage('');
    setError('');
    try {
      await resendConfirmation(registeredEmail);
      setResendMessage('Confirmation email sent again! Check your inbox and spam folder.');
      setCooldown(60);
    } catch (err) {
      setError(err?.message || 'Unable to resend confirmation email.');
    } finally {
      setResending(false);
    }
  };

  const redirectTarget = getAuthRedirectUrl('/auth/callback');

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
            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">Create Account</p>
          </div>
        </Link>

        {registeredEmail ? (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--accent-soft)] text-[var(--accent)]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-semibold text-[var(--foreground)]">Verify your email</h1>
            <p className="text-sm text-[var(--muted-foreground)]">
              We sent a confirmation link to <strong className="text-[var(--foreground)]">{registeredEmail}</strong> returning to:
            </p>
            <p className="break-all rounded-xl border border-[var(--border)] bg-[var(--card-2)] px-3 py-2 font-mono text-xs text-[var(--accent)]">
              {redirectTarget}
            </p>
            {error && <AlertBanner type="error" onClose={() => setError('')}>{error}</AlertBanner>}
            {resendMessage && <AlertBanner type="success">{resendMessage}</AlertBanner>}
            <button type="button" onClick={handleResend} disabled={resending || cooldown > 0} className={`${btnSecondary} w-full py-2.5 text-sm`}>
              <RefreshCw className={`h-4 w-4 ${resending ? 'animate-spin' : ''}`} />
              {cooldown > 0 ? `Resend in ${cooldown}s` : resending ? 'Sending...' : 'Resend Verification Email'}
            </button>
            <Link to="/login" className={`${btnPrimary} w-full py-2.5 text-sm`}>Continue to Sign In</Link>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--foreground)]">Start smart farming</h1>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              New accounts start securely with the <strong className="text-[var(--foreground)]">Farmer</strong> role.
            </p>

            {error && <div className="mt-4"><AlertBanner type="error" onClose={() => setError('')}>{error}</AlertBanner></div>}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="fullName" className={labelClass}>Full Name</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 h-4 w-4 text-[var(--muted-foreground)]" />
                  <input id="fullName" type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g., Murugan S." className={`${inputClass} pl-10`} />
                </div>
              </div>
              <div>
                <label htmlFor="email" className={labelClass}>Email address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[var(--muted-foreground)]" />
                  <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="farmer@example.com" className={`${inputClass} pl-10`} />
                </div>
              </div>
              <div>
                <label htmlFor="password" className={labelClass}>Password (min 6 chars)</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[var(--muted-foreground)]" />
                  <input id="password" type={showPw ? 'text' : 'password'} required minLength={6} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Create a strong password" className={`${inputClass} pl-10 pr-10`} />
                  <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute right-3 top-2.5 text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {password && (
                  <div className="mt-2">
                    <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--card-2)]">
                      <div className={`h-full transition-all ${strength.color} ${strength.width}`} />
                    </div>
                    <p className="mt-1 font-mono text-[10px] uppercase text-[var(--muted-foreground)]">Strength: {strength.label}</p>
                  </div>
                )}
              </div>
              <div>
                <label htmlFor="confirmPassword" className={labelClass}>Confirm Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[var(--muted-foreground)]" />
                  <input id="confirmPassword" type={showPw ? 'text' : 'password'} required autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter your password" className={`${inputClass} pl-10`} />
                </div>
              </div>
              <div>
                <label htmlFor="lang" className={labelClass}>Preferred Language</label>
                <div className="relative">
                  <Globe className="absolute left-3.5 top-3 h-4 w-4 text-[var(--muted-foreground)]" />
                  <select id="lang" value={preferredLanguage} onChange={(e) => setPreferredLanguage(e.target.value)} className={`${inputClass} pl-10`}>
                    <option value="en">English</option>
                    <option value="ta">தமிழ் (Tamil)</option>
                  </select>
                </div>
              </div>
              <button type="submit" disabled={submitting} className={`${btnPrimary} w-full py-3`}>
                {submitting ? 'Creating account...' : 'Create Account'}
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-[var(--muted-foreground)]">
              Already registered?{' '}
              <Link to="/login" className="font-semibold text-[var(--accent)] hover:underline">Sign in</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
