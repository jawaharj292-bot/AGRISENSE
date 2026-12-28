import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  Bot,
  CloudSun,
  Droplets,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Moon,
  ScanLine,
  Settings2,
  Stethoscope,
  Store,
  Sun,
  User,
  Wheat,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Badge } from '../ui/CommonUI';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/farms', label: 'Farms & GPS', icon: MapPin },
  { to: '/crops', label: 'Crop Cycles', icon: Wheat },
  { to: '/disease-detection', label: 'Disease Lab', icon: ScanLine },
  { to: '/weather', label: 'Weather', icon: CloudSun },
  { to: '/irrigation', label: 'Irrigation', icon: Droplets },
  { to: '/market-prices', label: 'Mandi Prices', icon: Store },
  { to: '/assistant', label: 'AI Assistant', icon: Bot },
  { to: '/notifications', label: 'Alerts', icon: Bell, showBadge: true },
];

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { profile, user, role, isExpert, isAdmin, unreadCount, signOut } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition ${
      isActive
        ? 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--border)]'
        : 'text-[var(--muted-foreground)] border border-transparent hover:bg-[var(--card-2)] hover:text-[var(--foreground)]'
    }`;

  const SidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-4">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-xs font-bold text-[var(--accent-foreground)]">
            A
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-[var(--foreground)]">AGRISENSE</p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
              Workspace
            </p>
          </div>
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--card-2)] lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        <p className="px-3 pb-1 pt-2 font-mono text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]/70">
          Platform
        </p>
        {NAV_ITEMS.map(({ to, label, icon: Icon, showBadge }) => (
          <NavLink key={to} to={to} className={navLinkClass} onClick={() => setSidebarOpen(false)}>
            <span className="flex items-center gap-2.5">
              <Icon className="h-4 w-4" />
              {label}
            </span>
            {showBadge && unreadCount > 0 && (
              <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent)]">
                {unreadCount}
              </span>
            )}
          </NavLink>
        ))}

        {(isExpert || isAdmin) && (
          <>
            <p className="px-3 pb-1 pt-4 font-mono text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]/70">
              Operations
            </p>
            {isExpert && (
              <NavLink to="/expert" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
                <span className="flex items-center gap-2.5">
                  <Stethoscope className="h-4 w-4" />
                  Expert Review
                </span>
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
                <span className="flex items-center gap-2.5">
                  <Settings2 className="h-4 w-4" />
                  Admin Panel
                </span>
              </NavLink>
            )}
          </>
        )}

        <p className="px-3 pb-1 pt-4 font-mono text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]/70">
          Account
        </p>
        <NavLink to="/profile" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
          <span className="flex items-center gap-2.5">
            <User className="h-4 w-4" />
            Profile
          </span>
        </NavLink>
      </nav>

      <div className="border-t border-[var(--border)] p-3">
        <div className="mb-2 flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--card-2)] px-3 py-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] font-mono text-xs font-bold uppercase text-[var(--accent)]">
            {(profile?.full_name || user?.email || 'U').slice(0, 2)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[var(--foreground)]">
              {profile?.full_name || 'Farmer'}
            </p>
            <p className="truncate font-mono text-[10px] uppercase text-[var(--muted-foreground)]">
              {role}
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-xs font-medium text-[var(--muted-foreground)] transition hover:border-[var(--danger)]/40 hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r border-[var(--border)] bg-[var(--card)] lg:block">
        <SidebarContent />
      </aside>

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-[var(--border)] bg-[var(--card)] shadow-2xl transition-transform lg:hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <SidebarContent />
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[var(--border)] bg-[var(--background)]/85 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--card-2)] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="hidden font-mono text-[11px] text-[var(--muted-foreground)] sm:inline">
              {profile?.district ? `${profile.district}, ${profile.state || 'India'}` : 'AGRISENSE · Live Workspace'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              title={isDark ? 'Switch to Crisp Daylight' : 'Switch to Obsidian Dark'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] transition hover:border-[var(--border-strong)] hover:text-[var(--foreground)]"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Badge variant={profile?.preferred_language === 'ta' ? 'sky' : 'emerald'}>
              {profile?.preferred_language === 'ta' ? 'தமிழ்' : 'EN'}
            </Badge>
            <Link
              to="/notifications"
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] transition hover:border-[var(--border-strong)] hover:text-[var(--foreground)]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 font-mono text-[9px] font-bold text-[var(--accent-foreground)]">
                  {unreadCount}
                </span>
              )}
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
