import { useCallback, useEffect, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Cpu, Droplets, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import {
  AlertBanner,
  Badge,
  btnPrimary,
  btnSecondary,
  EmptyState,
  inputClass,
  labelClass,
  LoadingSpinner,
  Modal,
  PageHeader,
} from '../components/ui/CommonUI';

export default function IrrigationPage() {
  const { user } = useAuth();
  const [farms, setFarms] = useState([]);
  const [devices, setDevices] = useState([]);
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    farm_id: '',
    name: '',
    device_uid: '',
    device_type: 'soil_moisture',
    is_simulated: true,
  });

  const loadAll = useCallback(async () => {
    if (!supabase || !user) return;
    setLoading(true);
    const [fRes, dRes, rRes] = await Promise.all([
      supabase.from('farms').select('id, name').eq('farmer_id', user.id).order('name'),
      supabase.from('sensor_devices').select('*, farms(name)').eq('farmer_id', user.id).order('created_at', { ascending: false }),
      supabase.from('sensor_readings').select('*, sensor_devices(name, is_simulated)').eq('farmer_id', user.id).order('recorded_at', { ascending: false }).limit(30),
    ]);

    setFarms(fRes.data || []);
    setDevices(dRes.data || []);
    setReadings(rRes.data || []);
    setForm((prev) => ({ ...prev, farm_id: prev.farm_id || fRes.data?.[0]?.id || '' }));
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAddDevice = async (e) => {
    e.preventDefault();
    setError('');
    const uid = form.device_uid.trim() || `${form.is_simulated ? 'SIM' : 'ESP32'}-${Date.now().toString(36).toUpperCase()}`;
    const { error: err } = await supabase.from('sensor_devices').insert({
      farmer_id: user.id,
      farm_id: form.farm_id,
      name: form.name.trim(),
      device_uid: uid,
      device_type: form.device_type,
      is_simulated: form.is_simulated,
    });
    if (err) setError(err.message);
    else {
      setNotice('Sensor device registered.');
      setModalOpen(false);
      setForm((p) => ({ ...p, name: '', device_uid: '' }));
      await loadAll();
    }
  };

  const logSimulatedReading = async (device) => {
    setError('');
    const moisture = Number((30 + Math.random() * 45).toFixed(1));
    const soilTemp = Number((22 + Math.random() * 9).toFixed(1));
    const ph = Number((6.0 + Math.random() * 1.4).toFixed(2));
    const { error: err } = await supabase.from('sensor_readings').insert({
      device_id: device.id,
      farm_id: device.farm_id,
      farmer_id: user.id,
      soil_moisture_pct: moisture,
      soil_temperature_c: soilTemp,
      soil_ph: ph,
      battery_pct: Number((70 + Math.random() * 30).toFixed(0)),
      is_simulated: true,
    });
    if (err) setError(err.message);
    else {
      setNotice(`Recorded SIMULATED reading: ${moisture}% moisture for ${device.name}.`);
      await loadAll();
    }
  };

  const deleteDevice = async (deviceId) => {
    if (!window.confirm('Remove this sensor device and its readings?')) return;
    await supabase.from('sensor_devices').delete().eq('id', deviceId).eq('farmer_id', user.id);
    await loadAll();
  };

  const chartData = [...readings].reverse().map((r) => ({
    time: new Date(r.recorded_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    moisture: Number(r.soil_moisture_pct ?? 0),
    temp: Number(r.soil_temperature_c ?? 0),
  }));

  const latest = readings[0];
  const irrigationAdvice = latest
    ? Number(latest.soil_moisture_pct) < 35
      ? { type: 'warning', title: 'Irrigation Recommended', text: `Latest moisture is ${latest.soil_moisture_pct}% (${latest.is_simulated ? 'Simulated' : 'ESP32'}). Schedule drip irrigation soon unless heavy rain is forecast.` }
      : Number(latest.soil_moisture_pct) > 75
        ? { type: 'info', title: 'Pause Irrigation', text: `Soil moisture is high (${latest.soil_moisture_pct}%). Hold irrigation to avoid root rot and nutrient leaching.` }
        : { type: 'success', title: 'Optimal Moisture Band', text: `Current reading is ${latest.soil_moisture_pct}%. Moisture is balanced for most crops.` }
    : null;

  return (
    <div>
      <PageHeader
        title="Smart Irrigation"
        subtitle="Soil moisture tracking designed for both simulated testing and future ESP32 hardware integration."
        actions={
          <button onClick={() => setModalOpen(true)} disabled={farms.length === 0} className={btnPrimary}>
            <Plus className="h-4 w-4" /> Register Sensor
          </button>
        }
      />

      <div className="mb-5">
        <AlertBanner type="info" title="Simulated vs Physical Hardware Distinction">
          Every device and reading is strictly tagged with <code>is_simulated</code>. Simulated test readings are visibly labeled so they are never mistaken for live ESP32 field telemetry.
        </AlertBanner>
      </div>

      {error && <div className="mb-4"><AlertBanner type="error" onClose={() => setError('')}>{error}</AlertBanner></div>}
      {notice && <div className="mb-4"><AlertBanner type="success" onClose={() => setNotice('')}>{notice}</AlertBanner></div>}
      {irrigationAdvice && (
        <div className="mb-6">
          <AlertBanner type={irrigationAdvice.type} title={irrigationAdvice.title}>
            {irrigationAdvice.text}
          </AlertBanner>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading sensors & telemetry..." />
      ) : devices.length === 0 ? (
        <EmptyState
          icon={Cpu}
          title="No sensor devices registered"
          description="Register a simulated soil moisture sensor now, or provision an ESP32 device UID when your hardware is ready."
          action={farms.length > 0 && <button onClick={() => setModalOpen(true)} className={btnPrimary}><Plus className="h-4 w-4" /> Register First Sensor</button>}
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {devices.map((device) => (
              <div key={device.id} className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-none">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-[var(--foreground)]">{device.name}</h3>
                    <p className="text-xs text-[var(--muted-foreground)]">{device.farms?.name} · UID: {device.device_uid}</p>
                  </div>
                  <Badge variant={device.is_simulated ? 'amber' : 'emerald'}>
                    {device.is_simulated ? 'Simulated' : 'ESP32 Hardware'}
                  </Badge>
                </div>
                <div className="mt-4 flex gap-2">
                  {device.is_simulated && (
                    <button onClick={() => logSimulatedReading(device)} className={`${btnSecondary} flex-1 py-2 text-xs`}>
                      <Activity className="h-3.5 w-3.5" /> Log Simulated Reading
                    </button>
                  )}
                  <button onClick={() => deleteDevice(device.id)} className="rounded-xl border border-[var(--danger)]/35 px-3 py-2 text-[var(--danger)] hover:bg-[var(--danger-soft)]">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {chartData.length > 0 && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-none">
              <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-[var(--foreground)]">
                <Droplets className="h-5 w-5 text-[var(--accent)]" /> Soil Moisture & Temperature History
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="time" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                    <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                    <Tooltip contentStyle={{ backgroundColor: "var(--card)", borderColor: "var(--border-strong)", borderRadius: "12px", color: "var(--foreground)", fontSize: "12px" }} />
                    <Line type="monotone" dataKey="moisture" name="Moisture (%)" stroke="#059669" strokeWidth={2.5} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="temp" name="Soil Temp (°C)" stroke="#d97706" strokeWidth={2} dot={{ r: 2 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Register Sensor Device">
        <form onSubmit={handleAddDevice} className="space-y-4">
          <div>
            <label className={labelClass}>Farm *</label>
            <select required className={inputClass} value={form.farm_id} onChange={(e) => setForm({ ...form, farm_id: e.target.value })}>
              {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelClass}>Device Name *</label>
            <input required className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g., North Plot Moisture Node" />
          </div>
          <div>
            <label className={labelClass}>Device UID (Optional for Simulated / MAC for ESP32)</label>
            <input className={inputClass} value={form.device_uid} onChange={(e) => setForm({ ...form, device_uid: e.target.value })} placeholder="e.g., ESP32-A1B2C3" />
          </div>
          <div>
            <label className={labelClass}>Sensor Type</label>
            <select className={inputClass} value={form.device_type} onChange={(e) => setForm({ ...form, device_type: e.target.value })}>
              <option value="soil_moisture">Soil Moisture</option>
              <option value="temperature_humidity">Temperature & Humidity</option>
              <option value="multi_sensor">Multi Sensor Node</option>
              <option value="weather_station">Mini Weather Station</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm text-[var(--foreground)]/90">
            <input type="checkbox" checked={form.is_simulated} onChange={(e) => setForm({ ...form, is_simulated: e.target.checked })} className="rounded border-[var(--border-strong)] text-[var(--accent)]" />
            Mark as simulated sensor (uncheck for physical ESP32 hardware)
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>Cancel</button>
            <button type="submit" className={btnPrimary}>Save Sensor</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
