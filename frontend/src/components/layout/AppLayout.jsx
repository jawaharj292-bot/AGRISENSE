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
  ScanLine,
  Settings2,
  Sprout,
  Stethoscope,
  Store,
  User,
  Wheat,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../ui/CommonUI';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/farms', label: 'Farms', icon: MapPin },
  { to: '/crops', label: 'Crops', icon: Wheat },
  { to: '/disease-detection', label: 'Disease Detection', icon: ScanLine },
  { to: '/weather', label: 'Weather', icon: CloudSun },
  { to: '/irrigation', label: 'Smart Irrigation', icon: Droplets },
  { to: '/market-prices', label: 'Market Prices', icon: Store },
  { to: '/assistant', label: 'AI Assistant', icon: Bot },
  { to: '/notifications', label: 'Notifications', icon: Bell, showBadge: true },
];

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { profile, user, role, isExpert, isAdmin, unreadCount, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
      isActive
        ? 'bg-emerald-600 text-white shadow-sm'
        : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-900'
    }`;

  const SidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-emerald-100 px-5 py-4">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <Sprout className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold tracking-tight text-slate-900">AGRISENSE</p>
            <p className="text-[10px] font-medium uppercase tracking-wider text-emerald-700">
              Smart Farming
            </p>
          </div>
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Workspace
        </p>
        {NAV_ITEMS.map(({ to, label, icon: Icon, showBadge }) => (
          <NavLink
            key={to}
            to={to}
            className={navLinkClass}
            onClick={() => setSidebarOpen(false)}
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-emerald-600'}`} />
                  {label}
                </span>
                {showBadge && unreadCount > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      isActive ? 'bg-white/25 text-white' : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {unreadCount}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}

        {(isExpert || isAdmin) && (
          <>
            <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Staff Panels
            </p>
            {isExpert && (
              <NavLink to="/expert" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
                {({ isActive }) => (
                  <span className="flex items-center gap-3">
                    <Stethoscope className={`h-4 w-4 ${isActive ? 'text-white' : 'text-emerald-600'}`} />
                    Expert Review
                  </span>
                )}
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
                {({ isActive }) => (
                  <span className="flex items-center gap-3">
                    <Settings2 className={`h-4 w-4 ${isActive ? 'text-white' : 'text-emerald-600'}`} />
                    Admin Panel
                  </span>
                )}
              </NavLink>
            )}
          </>
        )}

        <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Account
        </p>
        <NavLink to="/profile" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
          {({ isActive }) => (
            <span className="flex items-center gap-3">
              <User className={`h-4 w-4 ${isActive ? 'text-white' : 'text-emerald-600'}`} />
              Profile & Language
            </span>
          )}
        </NavLink>
      </nav>

      <div className="border-t border-emerald-100 p-3">
        <div className="mb-2 flex items-center gap-3 rounded-xl bg-emerald-50/70 px-3 py-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white uppercase">
            {(profile?.full_name || user?.email || 'U').slice(0, 2)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900">
              {profile?.full_name || 'Farmer'}
            </p>
            <p className="truncate text-xs capitalize text-slate-500">{role}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f4f9f6]">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Desktop Fixed Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-emerald-100 bg-white lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 border-r border-emerald-100 bg-white shadow-xl transition-transform lg:hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <SidebarContent />
      </aside>

      {/* Main Content */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-emerald-100 bg-white/90 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-emerald-50 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="hidden text-sm font-medium text-slate-500 sm:inline">
              {profile?.district ? `${profile.district}, ${profile.state || 'India'}` : 'AGRISENSE Full-Stack Command Center'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant={profile?.preferred_language === 'ta' ? 'sky' : 'emerald'}>
              {profile?.preferred_language === 'ta' ? 'தமிழ்' : 'English'}
            </Badge>
            <Badge variant="slate" className="capitalize">
              <span className="capitalize">{role}</span>
            </Badge>
            <Link
              to="/notifications"
              className="relative rounded-xl border border-emerald-100 bg-white p-2 text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-700"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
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
