import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, ShieldCheck, Sprout } from 'lucide-react';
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
  return { label: 'Strong', color: 'bg-emerald-600', width: 'w-full' };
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
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await updatePassword(password);
      setDone(true);
      window.setTimeout(() => navigate('/dashboard', { replace: true }), 1200);
    } catch (err) {
      setError(err?.message || 'Unable to update password. Please request a fresh reset link.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-emerald-100/50 p-4">
      <div className="w-full max-w-md rounded-3xl border border-emerald-100 bg-white p-8 shadow-xl shadow-emerald-900/5">
        <div className="mb-6 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <Sprout className="h-5 w-5" />
          </div>
          <div>
            <p className="text-lg font-bold text-slate-900">AGRISENSE</p>
            <p className="text-xs text-emerald-700">Set New Password</p>
          </div>
        </div>

        <h1 className="text-2xl font-bold text-slate-900">Choose a new password</h1>

        {!isAuthenticated && (
          <div className="mt-4">
            <AlertBanner type="warning" title="Recovery link required">
              Please open the reset link from your email, or{' '}
              <Link to="/forgot-password" className="font-semibold underline">
                request a new one
              </Link>
              .
            </AlertBanner>
          </div>
        )}

        {error && (
          <div className="mt-4">
            <AlertBanner type="error" onClose={() => setError('')}>
              {error}
            </AlertBanner>
          </div>
        )}

        {done ? (
          <div className="mt-4">
            <AlertBanner type="success" title="Password updated">
              Redirecting to your dashboard...
            </AlertBanner>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="new-pw" className={labelClass}>
                New Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="new-pw"
                  type={showPw ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  className={`${inputClass} pl-10 pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {password && (
                <div className="mt-2">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full transition-all ${strength.color} ${strength.width}`} />
                  </div>
                  <p className="mt-1 text-[11px] font-medium text-slate-500">
                    Strength: {strength.label}
                  </p>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="confirm-pw" className={labelClass}>
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="confirm-pw"
                  type={showPw ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className={`${inputClass} pl-10`}
                />
              </div>
            </div>

            <button type="submit" disabled={submitting || !isAuthenticated} className={`${btnPrimary} w-full py-3`}>
              <ShieldCheck className="h-4 w-4" />
              {submitting ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
