import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, Send } from 'lucide-react';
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
    <div className="ag-hero-bg relative flex min-h-screen items-center justify-center bg-[var(--background)] p-4">
      <div className="ag-grid-bg pointer-events-none absolute inset-0" />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--card)] p-8 shadow-2xl">
        <Link to="/" className="mb-6 flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-xs font-bold text-[var(--accent-foreground)]">A</span>
          <span className="text-sm font-semibold text-[var(--foreground)]">AGRISENSE</span>
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--foreground)]">Reset password</h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">Enter your registered email to receive a secure reset link.</p>
        {error && <div className="mt-4"><AlertBanner type="error" onClose={() => setError('')}>{error}</AlertBanner></div>}
        {sent ? (
          <div className="mt-6 space-y-4">
            <AlertBanner type="success" title="Reset link sent">Check your inbox for <strong>{email}</strong>.</AlertBanner>
            <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"><ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="reset-email" className={labelClass}>Email address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[var(--muted-foreground)]" />
                <input id="reset-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="farmer@example.com" className={`${inputClass} pl-10`} />
              </div>
            </div>
            <button type="submit" disabled={submitting} className={`${btnPrimary} w-full py-3`}><Send className="h-4 w-4" />{submitting ? 'Sending...' : 'Send Reset Link'}</button>
            <div className="pt-2 text-center"><Link to="/login" className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"><ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In</Link></div>
          </form>
        )}
      </div>
    </div>
  );
}
