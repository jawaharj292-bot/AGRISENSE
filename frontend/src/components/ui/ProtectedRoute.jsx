import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { LoadingSpinner } from './CommonUI';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, loading, role } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--background)]">
        <LoadingSpinner label="Verifying session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--danger-soft)] text-[var(--danger)]">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-xl font-semibold text-[var(--foreground)]">Access Restricted</h2>
        <p className="mt-2 max-w-md text-sm text-[var(--muted-foreground)]">
          This page requires <strong className="text-[var(--foreground)]">{allowedRoles.join(' or ')}</strong> permissions. Your current role is{' '}
          <strong className="capitalize text-[var(--foreground)]">{role}</strong>.
        </p>
      </div>
    );
  }

  return children;
}
