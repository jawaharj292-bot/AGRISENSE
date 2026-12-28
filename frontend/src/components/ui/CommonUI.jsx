import { AlertCircle, CheckCircle2, Info, Loader2, X } from 'lucide-react';

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-3 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--foreground)] sm:text-3xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, hint, tone = 'emerald' }) {
  const toneStyles = {
    emerald: 'text-[var(--accent)] bg-[var(--accent-soft)]',
    sky: 'text-[var(--info)] bg-[var(--info-soft)]',
    amber: 'text-[var(--warning)] bg-[var(--warning-soft)]',
    rose: 'text-[var(--danger)] bg-[var(--danger-soft)]',
    slate: 'text-[var(--muted-foreground)] bg-[var(--card-2)]',
  };

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 transition hover:border-[var(--border-strong)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--muted-foreground)]">
            {label}
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[var(--foreground)] sm:text-3xl">
            {value}
          </p>
          {hint && (
            <p className="mt-1 truncate text-xs text-[var(--muted-foreground)]">{hint}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] ${
              toneStyles[tone] || toneStyles.emerald
            }`}
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
    </div>
  );
}

export function Badge({ children, variant = 'emerald' }) {
  const styles = {
    emerald: 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--border)]',
    amber: 'bg-[var(--warning-soft)] text-[var(--warning)] border-[var(--border)]',
    rose: 'bg-[var(--danger-soft)] text-[var(--danger)] border-[var(--border)]',
    sky: 'bg-[var(--info-soft)] text-[var(--info)] border-[var(--border)]',
    purple: 'bg-[var(--purple-soft)] text-[var(--purple)] border-[var(--border)]',
    slate: 'bg-[var(--card-2)] text-[var(--muted-foreground)] border-[var(--border)]',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
        styles[variant] || styles.slate
      }`}
    >
      {children}
    </span>
  );
}

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-[var(--muted-foreground)]">
      <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
      <p className="font-mono text-xs uppercase tracking-wider">{label}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--card)]/70 px-6 py-12 text-center">
      {Icon && (
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card-2)] text-[var(--accent)]">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="mt-4 text-sm font-semibold text-[var(--foreground)]">{title}</h3>
      {description && (
        <p className="mt-1 max-w-md text-xs leading-relaxed text-[var(--muted-foreground)]">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function AlertBanner({ type = 'info', title, children, onClose }) {
  const styles = {
    info: { box: 'bg-[var(--info-soft)] text-[var(--info)] border-[var(--border)]', Icon: Info },
    success: { box: 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--border)]', Icon: CheckCircle2 },
    warning: { box: 'bg-[var(--warning-soft)] text-[var(--warning)] border-[var(--border)]', Icon: AlertCircle },
    error: { box: 'bg-[var(--danger-soft)] text-[var(--danger)] border-[var(--border)]', Icon: AlertCircle },
  };
  const cfg = styles[type] || styles.info;
  const Icon = cfg.Icon;

  return (
    <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-xs sm:text-sm ${cfg.box}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? 'mt-0.5 text-[var(--foreground)]/90' : 'text-[var(--foreground)]/90'}>
          {children}
        </div>
      </div>
      {onClose && (
        <button onClick={onClose} className="rounded p-0.5 opacity-70 hover:opacity-100">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function Modal({ open, onClose, title, children, maxWidth = 'max-w-lg' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div
        className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--card)] shadow-2xl ${maxWidth}`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border)] bg-[var(--card)] px-6 py-4">
          <h2 className="text-base font-semibold text-[var(--foreground)]">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--muted-foreground)] transition hover:bg-[var(--card-2)] hover:text-[var(--foreground)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export const inputClass =
  'w-full rounded-xl border border-[var(--border-strong)] bg-[var(--card-2)] px-3.5 py-2.5 text-sm text-[var(--foreground)] outline-none transition placeholder:text-[var(--muted-foreground)]/70 focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]';

export const labelClass = 'mb-1.5 block text-[11px] font-mono uppercase tracking-wider text-[var(--muted-foreground)]';

export const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-foreground)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50';

export const btnSecondary =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--card-2)] px-4 py-2.5 text-sm font-medium text-[var(--foreground)] transition hover:bg-[var(--card-hover)] disabled:cursor-not-allowed disabled:opacity-50';
