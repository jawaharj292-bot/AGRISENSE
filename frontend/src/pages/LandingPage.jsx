import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Moon, ShieldCheck, Sun } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { DynamicHero } from '../components/ui/dynamic-hero';

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [counts, setCounts] = useState({ crops: 0, diseases: 0, live: false });
  const [liveWeather, setLiveWeather] = useState(null);

  useEffect(() => {
    if (supabase) {
      Promise.all([
        supabase.from('crops').select('id', { count: 'exact', head: true }),
        supabase.from('diseases').select('id', { count: 'exact', head: true }),
      ]).then(([c, d]) => {
        setCounts({
          crops: c.count || 0,
          diseases: d.count || 0,
          live: !c.error && !d.error,
        });
      });
    }

    fetch('/api/weather?lat=11.0168&lon=76.9558&name=Coimbatore')
      .then((r) => (r.ok && r.headers.get('content-type')?.includes('application/json') ? r.json() : null))
      .then((d) => {
        if (d?.current) setLiveWeather(d);
      })
      .catch(() => {});
  }, []);

  const previewWindow = (
    <div>
      {/* Window Chrome */}
      <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3 text-xs text-[var(--muted-foreground)]">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-strong)]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-strong)]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-strong)]" />
        </div>
        <span className="font-mono text-[11px]">agrisense-up.vercel.app/dashboard</span>
        <span className="font-mono text-[11px] text-[var(--accent)]">
          ● {counts.live ? 'RLS ACTIVE' : 'SYNCING'}
        </span>
      </div>

      {/* Preview Body */}
      <div className="grid md:grid-cols-12">
        <div className="hidden flex-col justify-between border-r border-[var(--border)] p-4 text-xs md:col-span-3 md:flex">
          <div className="space-y-1">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--accent-soft)] px-3 py-2 font-medium text-[var(--accent)]">
              Dashboard
            </div>
            {['Farms & GPS', 'Crop Cycles', 'Disease Lab', 'Live Weather', 'Irrigation', 'Mandi Prices', 'AI Assistant'].map((label) => (
              <div key={label} className="rounded-lg px-3 py-2 text-[var(--muted-foreground)]">
                {label}
              </div>
            ))}
          </div>
          <div className="mt-4 border-t border-[var(--border)] pt-3 font-mono text-[10px] text-[var(--muted-foreground)]">
            Tamil Nadu · EN / தமிழ்
          </div>
        </div>

        <div className="space-y-5 p-5 sm:p-6 md:col-span-9">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--card-2)] p-3.5 text-left">
              <p className="text-[11px] text-[var(--muted-foreground)]">Weather (Live)</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--foreground)]">
                {liveWeather?.current?.temperatureC != null ? `${liveWeather.current.temperatureC}°C` : 'Live'}
              </p>
              <p className="text-[11px] text-[var(--accent)]">
                {liveWeather?.current?.humidityPct != null ? `${liveWeather.current.humidityPct}% Humidity` : 'Open-Meteo'}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--card-2)] p-3.5 text-left">
              <p className="text-[11px] text-[var(--muted-foreground)]">Reference Crops</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--foreground)]">
                {counts.crops || '—'}
              </p>
              <p className="text-[11px] text-[var(--muted-foreground)]">Supabase DB</p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--card-2)] p-3.5 text-left">
              <p className="text-[11px] text-[var(--muted-foreground)]">Disease Catalog</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--foreground)]">
                {counts.diseases || '—'}
              </p>
              <p className="text-[11px] text-[var(--muted-foreground)]">EN / TA guides</p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--card-2)] p-3.5 text-left">
              <p className="text-[11px] text-[var(--muted-foreground)]">Security Layer</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--foreground)]">13</p>
              <p className="text-[11px] text-[var(--accent)]">RLS Tables</p>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--card-2)] p-4 text-left">
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--foreground)]">Telemetry & Forecast Preview</span>
              <span className="font-mono text-[11px] text-[var(--muted-foreground)]">ESP32-Ready · Open-Meteo</span>
            </div>
            <svg viewBox="0 0 600 120" className="h-24 w-full overflow-visible">
              <defs>
                <linearGradient id="agHeroArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                </linearGradient>
              </defs>
              <line x1="0" y1="28" x2="600" y2="28" stroke="var(--border)" strokeDasharray="4 4" />
              <line x1="0" y1="68" x2="600" y2="68" stroke="var(--border)" strokeDasharray="4 4" />
              <line x1="0" y1="108" x2="600" y2="108" stroke="var(--border)" />
              <path
                d="M0,78 C85,68 125,40 205,52 C285,64 325,26 410,38 C495,50 530,22 600,30 L600,108 L0,108 Z"
                fill="url(#agHeroArea)"
              />
              <path
                d="M0,78 C85,68 125,40 205,52 C285,64 325,26 410,38 C495,50 530,22 600,30"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2.2"
              />
              <circle cx="410" cy="38" r="4" fill="var(--accent)" />
              <circle cx="600" cy="30" r="4" fill="var(--accent)" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <div className="ag-hero-bg relative overflow-x-clip">
        <div className="ag-grid-bg pointer-events-none absolute inset-0" />

        {/* Minimalist Top Navbar */}
        <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent)] text-xs font-bold text-[var(--accent-foreground)]">
              A
            </span>
            <span className="text-sm font-semibold tracking-tight">AGRISENSE</span>
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-medium text-[var(--muted-foreground)] sm:flex">
            <a href="#platform" className="transition hover:text-[var(--foreground)]">Platform</a>
            <Link to="/weather" className="transition hover:text-[var(--foreground)]">Weather</Link>
            <Link to="/market-prices" className="transition hover:text-[var(--foreground)]">Mandi Prices</Link>
            <Link to="/assistant" className="transition hover:text-[var(--foreground)]">AI Assistant</Link>
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              title={isDark ? 'Switch to Crisp Daylight' : 'Switch to Obsidian Dark'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] transition hover:border-[var(--border-strong)] hover:text-[var(--foreground)]"
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
            <Link
              to={isAuthenticated ? '/dashboard' : '/login'}
              className="rounded-full border border-[var(--border-strong)] bg-[var(--card)] px-3.5 py-1.5 text-xs font-medium text-[var(--foreground)] transition hover:bg-[var(--card-2)]"
            >
              {isAuthenticated ? 'Dashboard' : 'Sign In'}
            </Link>
          </div>
        </header>

        <DynamicHero
          badge={
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium text-[var(--accent)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
              Live · Supabase + Open-Meteo + Agmarknet
            </span>
          }
          heading="Precision intelligence for"
          headingAccent="every acre you farm."
          tagline="One crisp command center for crop cycles, live weather advisories, ESP32-ready soil irrigation, private leaf diagnostics, mandi prices, and bilingual English/Tamil AI guidance."
          buttonText={isAuthenticated ? 'Open Farmer Workspace' : 'Create Farmer Account'}
          onButtonClick={() => navigate(isAuthenticated ? '/dashboard' : '/register')}
          secondaryAction={
            <Link
              to={isAuthenticated ? '/weather' : '/login'}
              className="rounded-full border border-[var(--border-strong)] bg-[var(--card)] px-5 py-2.5 text-sm font-medium text-[var(--foreground)] transition hover:bg-[var(--card-2)]"
            >
              {isAuthenticated ? 'Live Weather' : 'Sign In'}
            </Link>
          }
          previewContent={previewWindow}
        />
      </div>

      {/* Hairline 3-Column Feature Strip */}
      <section id="platform" className="mx-auto max-w-5xl px-5 pb-20 sm:px-8">
        <div className="grid overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] sm:grid-cols-3">
          <div className="border-b border-[var(--border)] p-6 sm:border-b-0 sm:border-r">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
              01 / DIAGNOSTICS
            </p>
            <h3 className="mt-2.5 text-sm font-semibold text-[var(--foreground)]">
              Private Leaf Scans
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted-foreground)]">
              Signed Supabase Storage uploads with expert review queues and honest ML confidence
              tracking — zero fake predictions.
            </p>
          </div>
          <div className="border-b border-[var(--border)] p-6 sm:border-b-0 sm:border-r">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
              02 / TELEMETRY
            </p>
            <h3 className="mt-2.5 text-sm font-semibold text-[var(--foreground)]">
              ESP32-Ready Irrigation
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted-foreground)]">
              Simulated and physical hardware soil moisture streams are clearly separated with
              automatic irrigation guidance.
            </p>
          </div>
          <div className="p-6">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
              03 / MARKETS & AI
            </p>
            <h3 className="mt-2.5 text-sm font-semibold text-[var(--foreground)]">
              Agmarknet & Bilingual AI
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted-foreground)]">
              Live weather and Indian mandi price integrations paired with English & தமிழ் support
              proxied securely server-side.
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--border)] py-8">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-5 text-xs text-[var(--muted-foreground)] sm:flex-row sm:px-8">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
            <span>AGRISENSE · Secured by Supabase Row Level Security</span>
          </div>
          <span className="font-mono text-[11px]">Vercel Full-Stack · EN / தமிழ்</span>
        </div>
      </footer>
    </div>
  );
}
