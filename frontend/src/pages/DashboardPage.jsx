import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bell,
  CloudSun,
  Droplets,
  MapPin,
  Plus,
  ScanLine,
  Thermometer,
  Wheat,
  Wind,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import {
  Badge,
  btnPrimary,
  btnSecondary,
  EmptyState,
  LoadingSpinner,
  PageHeader,
  StatCard,
} from '../components/ui/CommonUI';

export default function DashboardPage() {
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ farms: 0, activeCrops: 0, scans: 0, unread: 0 });
  const [recentScans, setRecentScans] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [readings, setReadings] = useState([]);
  const [weather, setWeather] = useState(null);

  useEffect(() => {
    if (!supabase || !user) return;
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      const [farmsRes, cyclesRes, scansRes, notifRes, recRes, readRes] = await Promise.all([
        supabase.from('farms').select('id, name, district, latitude, longitude').eq('farmer_id', user.id),
        supabase.from('crop_cycles').select('id', { count: 'exact', head: true }).eq('farmer_id', user.id).eq('status', 'active'),
        supabase.from('disease_scans').select('id, status, predicted_label, confidence_score, created_at, crops(name)').eq('farmer_id', user.id).order('created_at', { ascending: false }).limit(5),
        supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('is_read', false),
        supabase.from('recommendations').select('id, title, content, category, priority, source_type, created_at').eq('farmer_id', user.id).eq('is_dismissed', false).order('created_at', { ascending: false }).limit(4),
        supabase.from('sensor_readings').select('soil_moisture_pct, recorded_at, is_simulated').eq('farmer_id', user.id).order('recorded_at', { ascending: false }).limit(12),
      ]);

      if (!active) return;

      const farms = farmsRes.data || [];
      setStats({
        farms: farms.length,
        activeCrops: cyclesRes.count || 0,
        scans: (scansRes.data || []).length,
        unread: notifRes.count || 0,
      });
      setRecentScans(scansRes.data || []);
      setRecommendations(recRes.data || []);
      setReadings(
        (readRes.data || [])
          .reverse()
          .map((r) => ({
            time: new Date(r.recorded_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
            moisture: Number(r.soil_moisture_pct ?? 0),
            simulated: r.is_simulated,
          }))
      );

      // Load live weather for the farmer's first farm coordinates (or Coimbatore fallback)
      const firstFarm = farms.find((f) => f.latitude != null && f.longitude != null);
      const lat = firstFarm?.latitude ?? 11.0168;
      const lon = firstFarm?.longitude ?? 76.9558;
      const label = firstFarm ? `${firstFarm.name}${firstFarm.district ? `, ${firstFarm.district}` : ''}` : 'Coimbatore, Tamil Nadu';

      try {
        const wRes = await fetch(`/api/weather?lat=${lat}&lon=${lon}&name=${encodeURIComponent(label)}`);
        if (wRes.ok && wRes.headers.get('content-type')?.includes('application/json')) {
          const wData = await wRes.json();
          if (active) setWeather(wData);
        }
      } catch {
        // Optional when running pure Vite dev server without `vercel dev`
      }

      if (active) setLoading(false);
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, [user]);

  if (loading) {
    return <LoadingSpinner label="Loading your farm dashboard..." />;
  }

  const latestMoisture = readings.length > 0 ? readings[readings.length - 1] : null;

  return (
    <div>
      <PageHeader
        title={`Welcome, ${profile?.full_name || 'Farmer'}`}
        subtitle="Overview of your farms, active crop cycles, disease scans, weather, and alerts."
        actions={
          <>
            <Link to="/farms" className={btnSecondary}>
              <Plus className="h-4 w-4" /> Add Farm
            </Link>
            <Link to="/disease-detection" className={btnPrimary}>
              <ScanLine className="h-4 w-4" /> Scan Leaf
            </Link>
          </>
        }
      />

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={MapPin} label="Registered Farms" value={stats.farms} hint="Stored in Supabase" tone="emerald" />
        <StatCard icon={Wheat} label="Active Crop Cycles" value={stats.activeCrops} hint="Currently growing" tone="sky" />
        <StatCard icon={ScanLine} label="Recent Disease Scans" value={stats.scans} hint="Latest 5 shown below" tone="amber" />
        <StatCard icon={Bell} label="Unread Alerts" value={stats.unread} hint="Weather, irrigation & expert" tone={stats.unread > 0 ? 'rose' : 'slate'} />
      </div>

      {/* Weather + Soil Moisture */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-none lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--foreground)]">Weather Summary</h2>
            <Link to="/weather" className="text-xs font-semibold text-[var(--accent)] hover:underline">
              7-day forecast →
            </Link>
          </div>
          {weather?.current ? (
            <div className="mt-4">
              <div className="flex items-center justify-between rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 p-5 text-white">
                <div>
                  <p className="text-xs font-medium text-emerald-100">{weather.location?.name}</p>
                  <p className="mt-1 text-4xl font-bold">{weather.current.temperatureC}°C</p>
                  <p className="mt-1 text-sm text-emerald-50">{weather.current.condition}</p>
                </div>
                <CloudSun className="h-12 w-12 text-emerald-100" />
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-[var(--card-2)] p-3">
                  <Droplets className="mx-auto h-4 w-4 text-[var(--info)]" />
                  <p className="mt-1 text-sm font-bold">{weather.current.humidityPct}%</p>
                  <p className="text-[11px] text-[var(--muted-foreground)]">Humidity</p>
                </div>
                <div className="rounded-xl bg-[var(--card-2)] p-3">
                  <Thermometer className="mx-auto h-4 w-4 text-[var(--warning)]" />
                  <p className="mt-1 text-sm font-bold">{weather.current.rainfallMm} mm</p>
                  <p className="text-[11px] text-[var(--muted-foreground)]">Rainfall</p>
                </div>
                <div className="rounded-xl bg-[var(--card-2)] p-3">
                  <Wind className="mx-auto h-4 w-4 text-[var(--accent)]" />
                  <p className="mt-1 text-sm font-bold">{weather.current.windSpeedKmh} km/h</p>
                  <p className="text-[11px] text-[var(--muted-foreground)]">Wind</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState
                icon={CloudSun}
                title="Live weather ready on Vercel"
                description="Live Open-Meteo weather loads via the /api/weather Vercel serverless endpoint. Visit the Weather page or run via `vercel dev`."
                action={<Link to="/weather" className={btnSecondary}>Open Weather</Link>}
              />
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-none lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[var(--foreground)]">Soil Moisture Trend</h2>
              <p className="text-xs text-[var(--muted-foreground)]">
                {latestMoisture
                  ? `Latest: ${latestMoisture.moisture}% (${latestMoisture.simulated ? 'Simulated' : 'ESP32 Hardware'})`
                  : 'No sensor readings recorded yet'}
              </p>
            </div>
            <Link to="/irrigation" className="text-xs font-semibold text-[var(--accent)] hover:underline">
              Manage sensors →
            </Link>
          </div>

          {readings.length > 0 ? (
            <div className="mt-4 h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={readings}>
                  <defs>
                    <linearGradient id="moistureGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#059669" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="time" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                  <Tooltip contentStyle={{ backgroundColor: "var(--card)", borderColor: "var(--border-strong)", borderRadius: "12px", color: "var(--foreground)", fontSize: "12px" }} formatter={(v) => [`${v}%`, 'Soil Moisture']} />
                  <Area type="monotone" dataKey="moisture" stroke="#059669" strokeWidth={2.5} fill="url(#moistureGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState
                icon={Droplets}
                title="No moisture readings yet"
                description="Register a simulated sensor (or future ESP32 device) in Smart Irrigation to see trends and watering advice."
                action={<Link to="/irrigation" className={btnSecondary}>Setup Irrigation</Link>}
              />
            </div>
          )}
        </div>
      </div>

      {/* Recent Scans & Recommendations */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-none">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--foreground)]">Recent Disease Scans</h2>
            <Link to="/disease-detection" className="text-xs font-semibold text-[var(--accent)] hover:underline">
              View all →
            </Link>
          </div>
          {recentScans.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={ScanLine}
                title="No scans uploaded"
                description="Upload a crop leaf image to store it securely and request expert review."
              />
            </div>
          ) : (
            <div className="mt-4 divide-y divide-[var(--border)]">
              {recentScans.map((scan) => (
                <div key={scan.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-medium text-[var(--foreground)]">
                      {scan.predicted_label || 'Awaiting Analysis'}
                    </p>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      {scan.crops?.name || 'Unspecified crop'} · {new Date(scan.created_at).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                  <Badge variant={scan.status === 'reviewed' || scan.status === 'analyzed' ? 'emerald' : scan.status === 'uncertain' ? 'amber' : 'slate'}>
                    {scan.status.replaceAll('_', ' ')}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-none">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--foreground)]">Farming Recommendations</h2>
            <Link to="/assistant" className="text-xs font-semibold text-[var(--accent)] hover:underline">
              Ask AI Assistant →
            </Link>
          </div>
          {recommendations.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={Wheat}
                title="No recommendations yet"
                description="Recommendations from smart irrigation, weather alerts, and agricultural experts will appear here."
              />
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {recommendations.map((rec) => (
                <div key={rec.id} className="rounded-xl border border-[var(--border)] bg-[var(--accent-soft)] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[var(--foreground)]">{rec.title}</p>
                    <Badge variant={rec.priority === 'urgent' || rec.priority === 'high' ? 'rose' : 'emerald'}>
                      {rec.priority}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">{rec.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
