import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BookmarkPlus, CloudRain, CloudSun, Droplets, Thermometer, Wind } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import {
  AlertBanner,
  Badge,
  btnSecondary,
  inputClass,
  LoadingSpinner,
  PageHeader,
  StatCard,
} from '../components/ui/CommonUI';

const PRESETS = [
  { name: 'Coimbatore, Tamil Nadu', lat: 11.0168, lon: 76.9558 },
  { name: 'Thanjavur, Tamil Nadu', lat: 10.787, lon: 79.1378 },
  { name: 'Madurai, Tamil Nadu', lat: 9.9252, lon: 78.1198 },
  { name: 'Chennai, Tamil Nadu', lat: 13.0827, lon: 80.2707 },
  { name: 'Erode, Tamil Nadu', lat: 11.341, lon: 77.7172 },
  { name: 'Bengaluru, Karnataka', lat: 12.9716, lon: 77.5946 },
];

export default function WeatherPage() {
  const { user } = useAuth();
  const [farms, setFarms] = useState([]);
  const [selected, setSelected] = useState(PRESETS[0]);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!supabase || !user) return;
    supabase
      .from('farms')
      .select('id, name, district, latitude, longitude')
      .eq('farmer_id', user.id)
      .then(({ data }) => {
        const gpsFarms = (data || []).filter((f) => f.latitude != null && f.longitude != null);
        setFarms(gpsFarms);
      });
  }, [user]);

  const fetchWeather = useCallback(async (loc) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(
        `/api/weather?lat=${encodeURIComponent(loc.lat)}&lon=${encodeURIComponent(loc.lon)}&name=${encodeURIComponent(loc.name)}`
      );
      if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) {
        throw new Error('Weather endpoint unavailable locally. On Vercel, /api/weather serves live Open-Meteo data.');
      }
      const data = await res.json();
      setWeather(data);
    } catch (err) {
      setError(err.message);
      setWeather(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWeather(selected);
  }, [selected, fetchWeather]);

  const handleSaveRecord = async () => {
    if (!weather || !supabase || !user) return;
    setNotice('');
    setError('');
    const { error: err } = await supabase.from('weather_records').insert({
      farmer_id: user.id,
      farm_id: selected.farmId || null,
      location_name: weather.location.name,
      latitude: weather.location.latitude,
      longitude: weather.location.longitude,
      temperature_c: weather.current.temperatureC,
      feels_like_c: weather.current.feelsLikeC,
      humidity_pct: weather.current.humidityPct,
      rainfall_mm: weather.current.rainfallMm,
      wind_speed_kmh: weather.current.windSpeedKmh,
      weather_condition: weather.current.condition,
      forecast_json: weather.forecast,
      alerts_json: weather.alerts,
      provider: weather.provider,
    });
    if (err) setError(err.message);
    else setNotice('Weather snapshot saved to your farm records.');
  };

  return (
    <div>
      <PageHeader
        title="Weather Intelligence"
        subtitle="Live temperature, humidity, rainfall, 7-day forecast, and agronomic advisories powered by Open-Meteo."
        actions={
          weather && (
            <button onClick={handleSaveRecord} className={btnSecondary}>
              <BookmarkPlus className="h-4 w-4" /> Save Snapshot
            </button>
          )
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <select
          className={`${inputClass} max-w-sm`}
          value={`${selected.lat},${selected.lon}`}
          onChange={(e) => {
            const [lat, lon] = e.target.value.split(',').map(Number);
            const matchFarm = farms.find((f) => Number(f.latitude) === lat && Number(f.longitude) === lon);
            const matchPreset = PRESETS.find((p) => p.lat === lat && p.lon === lon);
            if (matchFarm) {
              setSelected({
                name: `${matchFarm.name}${matchFarm.district ? `, ${matchFarm.district}` : ''}`,
                lat,
                lon,
                farmId: matchFarm.id,
              });
            } else if (matchPreset) {
              setSelected(matchPreset);
            }
          }}
        >
          {farms.length > 0 && (
            <optgroup label="Your Registered Farms (GPS)">
              {farms.map((f) => (
                <option key={f.id} value={`${Number(f.latitude)},${Number(f.longitude)}`}>
                  {f.name} ({f.district || 'Farm'})
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label="Major Agricultural Hubs">
            {PRESETS.map((p) => (
              <option key={p.name} value={`${p.lat},${p.lon}`}>{p.name}</option>
            ))}
          </optgroup>
        </select>
        {weather?.live && <Badge variant="emerald">Live · {weather.provider}</Badge>}
      </div>

      {error && <div className="mb-4"><AlertBanner type="warning" onClose={() => setError('')}>{error}</AlertBanner></div>}
      {notice && <div className="mb-4"><AlertBanner type="success" onClose={() => setNotice('')}>{notice}</AlertBanner></div>}

      {loading ? (
        <LoadingSpinner label="Fetching live weather forecast..." />
      ) : weather?.current ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={Thermometer} label="Temperature" value={`${weather.current.temperatureC}°C`} hint={`Feels like ${weather.current.feelsLikeC}°C`} tone="amber" />
            <StatCard icon={Droplets} label="Humidity" value={`${weather.current.humidityPct}%`} hint={weather.current.condition} tone="sky" />
            <StatCard icon={CloudRain} label="Current Rainfall" value={`${weather.current.rainfallMm} mm`} hint="Real-time precipitation" tone="emerald" />
            <StatCard icon={Wind} label="Wind Speed" value={`${weather.current.windSpeedKmh} km/h`} hint={weather.location.name} tone="slate" />
          </div>

          <div className="space-y-3">
            <h2 className="text-base font-semibold text-[var(--foreground)]">Farming Weather Advisories</h2>
            {weather.alerts.map((alert, i) => (
              <AlertBanner
                key={i}
                type={alert.severity === 'critical' ? 'error' : alert.severity === 'warning' ? 'warning' : 'success'}
                title={alert.title}
              >
                {alert.message}
              </AlertBanner>
            ))}
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-none">
            <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-[var(--foreground)]">
              <CloudSun className="h-5 w-5 text-[var(--accent)]" />
              7-Day Temperature & Rainfall Forecast
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weather.forecast}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                  <Tooltip contentStyle={{ backgroundColor: "var(--card)", borderColor: "var(--border-strong)", borderRadius: "12px", color: "var(--foreground)", fontSize: "12px" }} />
                  <Legend />
                  <Bar dataKey="tempMax" name="Max Temp (°C)" fill="#059669" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="rainfallMm" name="Rainfall (mm)" fill="#0284c7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
