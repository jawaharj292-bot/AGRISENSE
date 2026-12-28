import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AlertBanner, btnPrimary, inputClass, labelClass } from '../components/ui/CommonUI';

function getStrength(pw) {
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

export default function ResetPasswordPage() {
  const { updatePassword, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const strength = getStrength(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) return setError('Password must be at least 8 characters.');
    if (password !== confirmPassword) return setError('Passwords do not match.');
    setSubmitting(true);
    try {
      await updatePassword(password);
      setDone(true);
      window.setTimeout(() => navigate('/dashboard', { replace: true }), 1200);
    } catch (err) {
      setError(err?.message || 'Unable to update password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ag-hero-bg relative flex min-h-screen items-center justify-center bg-[var(--background)] p-4">
      <div className="ag-grid-bg pointer-events-none absolute inset-0" />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--card)] p-8 shadow-2xl">
        <div className="mb-6 flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-xs font-bold text-[var(--accent-foreground)]">A</span>
          <span className="text-sm font-semibold text-[var(--foreground)]">AGRISENSE</span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--foreground)]">Choose a new password</h1>
        {!isAuthenticated && (
          <div className="mt-4">
            <AlertBanner type="warning" title="Recovery link required">
              Open the reset link from your email, or <Link to="/forgot-password" className="font-semibold underline">request a new one</Link>.
            </AlertBanner>
          </div>
        )}
        {error && <div className="mt-4"><AlertBanner type="error" onClose={() => setError('')}>{error}</AlertBanner></div>}
        {done ? (
          <div className="mt-4"><AlertBanner type="success" title="Password updated">Redirecting to dashboard...</AlertBanner></div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="new-pw" className={labelClass}>New Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[var(--muted-foreground)]" />
                <input id="new-pw" type={showPw ? 'text' : 'password'} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 8 characters" className={`${inputClass} pl-10 pr-10`} />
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
              <label htmlFor="confirm-pw" className={labelClass}>Confirm Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[var(--muted-foreground)]" />
                <input id="confirm-pw" type={showPw ? 'text' : 'password'} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter password" className={`${inputClass} pl-10`} />
              </div>
            </div>
            <button type="submit" disabled={submitting || !isAuthenticated} className={`${btnPrimary} w-full py-3`}><ShieldCheck className="h-4 w-4" />{submitting ? 'Updating...' : 'Update Password'}</button>
          </form>
        )}
      </div>
    </div>
  );
}
