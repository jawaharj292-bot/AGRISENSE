import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  CloudSun,
  Database,
  Droplets,
  Leaf,
  MapPin,
  ScanLine,
  ShieldCheck,
  Sprout,
  Stethoscope,
  Store,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: MapPin,
    title: 'Farm & Crop Management',
    desc: 'Register farms with GPS coordinates, track planting dates, growth stages, and harvest history.',
  },
  {
    icon: ScanLine,
    title: 'Disease Scan & Storage',
    desc: 'Upload leaf images privately to Supabase Storage with real ML API hooks and expert review workflows.',
  },
  {
    icon: CloudSun,
    title: 'Live Weather Intelligence',
    desc: 'Real-time temperature, humidity, rainfall, 7-day forecast, and automatic field advisories.',
  },
  {
    icon: Droplets,
    title: 'Smart Irrigation (IoT-Ready)',
    desc: 'Track simulated or ESP32 soil moisture readings with crop-aware watering recommendations.',
  },
  {
    icon: Store,
    title: 'Market Price Intelligence',
    desc: 'Compare mandi prices across locations via Agmarknet / data.gov.in with transparent source labeling.',
  },
  {
    icon: Bot,
    title: 'English & Tamil AI Assistant',
    desc: 'Conversational farming support powered server-side via secure Vercel Serverless Functions.',
  },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [counts, setCounts] = useState({ crops: 0, diseases: 0, live: false });

  useEffect(() => {
    if (!supabase) return;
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
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 via-white to-emerald-50/40 text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-emerald-100/80 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <Sprout className="h-5 w-5" />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight text-slate-900">AGRISENSE</p>
              <p className="text-[11px] font-medium text-emerald-700">AI Smart Agriculture</p>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6 lg:pt-20">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-800">
              <Leaf className="h-3.5 w-3.5" />
              Built for Indian Farmers · English & தமிழ்
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Smarter decisions for every{' '}
              <span className="text-emerald-600">acre you cultivate</span>.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              AGRISENSE brings farm management, live weather intelligence, ESP32-ready soil moisture
              irrigation, crop disease workflows, market prices, and bilingual AI guidance into one
              secure full-stack platform powered by Vercel and Supabase.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700"
              >
                {isAuthenticated ? 'Go to Dashboard' : 'Create Farmer Account'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-6 py-3.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50"
              >
                Sign In to Workspace
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-xl shadow-emerald-900/5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                    Platform Status
                  </p>
                  <p className="text-lg font-bold text-slate-900">Full-Stack Live Check</p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    counts.live
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {counts.live ? 'Supabase Online' : 'Connecting...'}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-emerald-50/70 p-4">
                  <Database className="h-5 w-5 text-emerald-600" />
                  <p className="mt-2 text-2xl font-bold text-slate-900">{counts.crops || '—'}</p>
                  <p className="text-xs text-slate-600">Reference Crops</p>
                </div>
                <div className="rounded-2xl bg-emerald-50/70 p-4">
                  <Stethoscope className="h-5 w-5 text-emerald-600" />
                  <p className="mt-2 text-2xl font-bold text-slate-900">{counts.diseases || '—'}</p>
                  <p className="text-xs text-slate-600">Disease Profiles</p>
                </div>
                <div className="col-span-2 flex items-center gap-3 rounded-2xl border border-emerald-100 bg-white p-4">
                  <ShieldCheck className="h-6 w-6 shrink-0 text-emerald-600" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Row Level Security Active</p>
                    <p className="text-xs text-slate-500">
                      13 PostgreSQL tables secured with farmer, expert, and admin access rules.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">
            Everything Your Farm Needs in One Place
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Designed with honest data practices — live APIs where connected, clear status labels
            where external keys are awaited.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-emerald-100 bg-white py-8 text-center text-xs text-slate-500">
        <p className="font-medium text-slate-700">
          AGRISENSE — AI-Powered Smart Agriculture Assistant
        </p>
        <p className="mt-1">Hosted on Vercel · Powered by Supabase PostgreSQL, Auth, Storage & Serverless APIs</p>
      </footer>
    </div>
  );
}
