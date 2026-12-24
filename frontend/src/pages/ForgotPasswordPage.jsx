import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, Send, Sprout } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AlertBanner, btnPrimary, inputClass, labelClass } from '../components/ui/CommonUI';

export default function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await requestPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      setError(err?.message || 'Unable to send reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-emerald-100/50 p-4">
      <div className="w-full max-w-md rounded-3xl border border-emerald-100 bg-white p-8 shadow-xl shadow-emerald-900/5">
        <Link to="/" className="mb-6 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <Sprout className="h-5 w-5" />
          </div>
          <div>
            <p className="text-lg font-bold text-slate-900">AGRISENSE</p>
            <p className="text-xs text-emerald-700">Account Recovery</p>
          </div>
        </Link>

        <h1 className="text-2xl font-bold text-slate-900">Reset your password</h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter your registered email and we will send a secure reset link pointing back to this app.
        </p>

        {error && (
          <div className="mt-4">
            <AlertBanner type="error" onClose={() => setError('')}>
              {error}
            </AlertBanner>
          </div>
        )}

        {sent ? (
          <div className="mt-6 space-y-4">
            <AlertBanner type="success" title="Reset link sent">
              Check your inbox (and spam folder) for <strong>{email}</strong>. Click the link inside to set a new password.
            </AlertBanner>
            <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline">
              <ArrowLeft className="h-4 w-4" /> Back to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="reset-email" className={labelClass}>
                Email address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="farmer@example.com"
                  className={`${inputClass} pl-10`}
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className={`${btnPrimary} w-full py-3`}>
              <Send className="h-4 w-4" />
              {submitting ? 'Sending link...' : 'Send Reset Link'}
            </button>

            <div className="pt-2 text-center">
              <Link to="/login" className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline">
                <ArrowLeft className="h-4 w-4" /> Back to Sign In
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
