import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Loader2, LocateFixed, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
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

const EMPTY_FORM = {
  name: '',
  location: '',
  district: '',
  state: 'Tamil Nadu',
  area_acres: '',
  soil_type: 'Loamy',
  irrigation_source: 'Drip',
  latitude: '',
  longitude: '',
  notes: '',
};

export default function FarmsPage() {
  const { user } = useAuth();
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [gpsStatus, setGpsStatus] = useState('');
  const [locating, setLocating] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadFarms = useCallback(async () => {
    if (!supabase || !user) return;
    setLoading(true);
    const { data, error: err } = await supabase
      .from('farms')
      .select('*')
      .eq('farmer_id', user.id)
      .order('created_at', { ascending: false });
    if (err) setError(err.message);
    else setFarms(data || []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadFarms();
  }, [loadFarms]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setGpsStatus('');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (farm) => {
    setEditing(farm);
    setGpsStatus('');
    setError('');
    setForm({
      name: farm.name || '',
      location: farm.location || '',
      district: farm.district || '',
      state: farm.state || 'Tamil Nadu',
      area_acres: farm.area_acres ?? '',
      soil_type: farm.soil_type || '',
      irrigation_source: farm.irrigation_source || '',
      latitude: farm.latitude ?? '',
      longitude: farm.longitude ?? '',
      notes: farm.notes || '',
    });
    setModalOpen(true);
  };

  const handleUseLocation = () => {
    setError('');
    setGpsStatus('');

    if (!window.isSecureContext) {
      setError('Location access requires HTTPS (or localhost). Open the live site over https:// to use GPS.');
      return;
    }

    if (!navigator.geolocation) {
      setError('Location access is not supported by this browser. Enter coordinates manually.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lon = pos.coords.longitude.toFixed(6);
        const accuracy = Math.round(pos.coords.accuracy || 0);

        setForm((prev) => ({ ...prev, latitude: lat, longitude: lon }));
        setGpsStatus(`Location captured (±${accuracy}m). Looking up place name...`);

        // Optional reverse-geocoding via OpenStreetMap Nominatim to prefill empty address fields
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=12`,
            { headers: { Accept: 'application/json' } }
          );
          if (res.ok) {
            const geo = await res.json();
            const addr = geo.address || {};
            const place = addr.village || addr.town || addr.suburb || addr.hamlet || addr.city || '';
            const dist = (addr.state_district || addr.county || addr.city || '').replace(/\s+district$/i, '');
            const st = addr.state || '';
            setForm((prev) => ({
              ...prev,
              location: prev.location.trim() ? prev.location : place,
              district: prev.district.trim() ? prev.district : dist,
              state: prev.state.trim() && prev.state !== 'Tamil Nadu' ? prev.state : st || prev.state,
            }));
            setGpsStatus(`GPS set: ${lat}, ${lon}${place ? ` · ${place}` : ''}${accuracy ? ` (±${accuracy}m)` : ''}`);
          } else {
            setGpsStatus(`GPS set: ${lat}, ${lon} (±${accuracy}m)`);
          }
        } catch {
          setGpsStatus(`GPS set: ${lat}, ${lon} (±${accuracy}m)`);
        } finally {
          setLocating(false);
        }
      },
      (geoErr) => {
        setLocating(false);
        if (geoErr.code === 1) {
          setError('Location permission denied. Allow location access in your browser address bar, or enter latitude/longitude manually.');
        } else if (geoErr.code === 2) {
          setError('GPS signal unavailable right now. Try moving outdoors or enter coordinates manually.');
        } else if (geoErr.code === 3) {
          setError('Location request timed out. Please try again or enter coordinates manually.');
        } else {
          setError('Could not read GPS location. Enter coordinates manually.');
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const area = Number.parseFloat(form.area_acres);
    if (!Number.isFinite(area) || area <= 0) {
      setError('Area (acres) must be greater than 0.');
      return;
    }

    let lat = null;
    let lon = null;
    if (form.latitude !== '') {
      lat = Number.parseFloat(form.latitude);
      if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
        setError('Latitude must be between -90 and 90.');
        return;
      }
    }
    if (form.longitude !== '') {
      lon = Number.parseFloat(form.longitude);
      if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
        setError('Longitude must be between -180 and 180.');
        return;
      }
    }
    if ((lat === null) !== (lon === null)) {
      setError('Enter both latitude and longitude, or leave both blank.');
      return;
    }

    const payload = {
      farmer_id: user.id,
      name: form.name.trim(),
      location: form.location.trim(),
      district: form.district.trim() || null,
      state: form.state.trim() || 'Tamil Nadu',
      area_acres: area,
      soil_type: form.soil_type.trim() || null,
      irrigation_source: form.irrigation_source.trim() || null,
      latitude: lat,
      longitude: lon,
      notes: form.notes.trim() || null,
    };

    setSaving(true);
    const { error: err } = editing
      ? await supabase.from('farms').update(payload).eq('id', editing.id).eq('farmer_id', user.id)
      : await supabase.from('farms').insert(payload);

    setSaving(false);
    if (err) {
      setError(err.message);
      return;
    }

    setSuccess(editing ? 'Farm updated.' : 'Farm added.');
    setModalOpen(false);
    await loadFarms();
  };

  const handleDelete = async (farm) => {
    if (!window.confirm(`Delete farm "${farm.name}" and its linked crop cycles?`)) return;
    setError('');
    const { error: err } = await supabase.from('farms').delete().eq('id', farm.id).eq('farmer_id', user.id);
    if (err) setError(err.message);
    else {
      setSuccess('Farm deleted.');
      await loadFarms();
    }
  };

  return (
    <div>
      <PageHeader
        title="Farms"
        subtitle="Manage your plots, soil types, irrigation sources, and locations."
        actions={
          <button onClick={openCreate} className={btnPrimary}>
            <Plus className="h-4 w-4" /> Add Farm
          </button>
        }
      />

      {error && !modalOpen && <div className="mb-4"><AlertBanner type="error" onClose={() => setError('')}>{error}</AlertBanner></div>}
      {success && <div className="mb-4"><AlertBanner type="success" onClose={() => setSuccess('')}>{success}</AlertBanner></div>}

      {loading ? (
        <LoadingSpinner label="Loading farms..." />
      ) : farms.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No farms added yet"
          description="Add your first plot to track crop cycles, local weather, and soil moisture."
          action={<button onClick={openCreate} className={btnPrimary}><Plus className="h-4 w-4" /> Add First Farm</button>}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {farms.map((farm) => (
            <div key={farm.id} className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-semibold text-[var(--foreground)]">{farm.name}</h3>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      {farm.location}{farm.district ? `, ${farm.district}` : ''} · {farm.state}
                    </p>
                  </div>
                  <Badge variant="emerald">{farm.area_acres} ac</Badge>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-[var(--card-2)] p-2.5">
                    <dt className="text-[var(--muted-foreground)]">Soil</dt>
                    <dd className="mt-0.5 font-semibold text-[var(--foreground)]">{farm.soil_type || '—'}</dd>
                  </div>
                  <div className="rounded-xl bg-[var(--card-2)] p-2.5">
                    <dt className="text-[var(--muted-foreground)]">Irrigation</dt>
                    <dd className="mt-0.5 font-semibold text-[var(--foreground)]">{farm.irrigation_source || '—'}</dd>
                  </div>
                </dl>

                {farm.latitude != null && farm.longitude != null && (
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${Number(farm.latitude)}&mlon=${Number(farm.longitude)}#map=15/${Number(farm.latitude)}/${Number(farm.longitude)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--accent)] hover:underline"
                  >
                    <MapPin className="h-3 w-3" />
                    {Number(farm.latitude).toFixed(4)}, {Number(farm.longitude).toFixed(4)}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              <div className="mt-5 flex items-center gap-2 border-t border-[var(--border)] pt-3">
                <button onClick={() => openEdit(farm)} className={`${btnSecondary} flex-1 py-2 text-xs`}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  onClick={() => handleDelete(farm)}
                  className="inline-flex items-center justify-center rounded-xl border border-[var(--danger)]/35 bg-[var(--card)] px-3 py-2 text-xs font-semibold text-[var(--danger)] transition hover:bg-[var(--danger-soft)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Farm' : 'Add Farm'}>
        <form onSubmit={handleSave} className="space-y-4">
          {error && <AlertBanner type="error" onClose={() => setError('')}>{error}</AlertBanner>}
          {gpsStatus && <AlertBanner type="success">{gpsStatus}</AlertBanner>}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={labelClass}>Farm Name *</label>
              <input required className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g., North Plot A" />
            </div>
            <div>
              <label className={labelClass}>Village / Town *</label>
              <input required className={inputClass} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g., Pollachi" />
            </div>
            <div>
              <label className={labelClass}>District</label>
              <input className={inputClass} value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} placeholder="e.g., Coimbatore" />
            </div>
            <div>
              <label className={labelClass}>State</label>
              <input className={inputClass} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
            </div>
            <div>
              <label className={labelClass}>Area (Acres) *</label>
              <input required type="number" step="0.01" min="0.01" className={inputClass} value={form.area_acres} onChange={(e) => setForm({ ...form, area_acres: e.target.value })} />
            </div>
            <div>
              <label className={labelClass}>Soil Type</label>
              <select className={inputClass} value={form.soil_type} onChange={(e) => setForm({ ...form, soil_type: e.target.value })}>
                <option>Loamy</option>
                <option>Clay</option>
                <option>Sandy Loam</option>
                <option>Black Cotton</option>
                <option>Red Soil</option>
                <option>Alluvial</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Irrigation Source</label>
              <select className={inputClass} value={form.irrigation_source} onChange={(e) => setForm({ ...form, irrigation_source: e.target.value })}>
                <option>Drip</option>
                <option>Sprinkler</option>
                <option>Borewell</option>
                <option>Canal</option>
                <option>Rainfed</option>
                <option>Well</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Latitude</label>
              <input type="number" step="0.000001" min="-90" max="90" className={inputClass} value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} placeholder="11.0168" />
            </div>
            <div>
              <label className={labelClass}>Longitude</label>
              <input type="number" step="0.000001" min="-180" max="180" className={inputClass} value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} placeholder="76.9558" />
            </div>
          </div>

          <button type="button" onClick={handleUseLocation} disabled={locating} className={`${btnSecondary} w-full py-2 text-xs`}>
            {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LocateFixed className="h-3.5 w-3.5" />}
            {locating ? 'Getting GPS location...' : 'Use Current GPS Location'}
          </button>

          <div>
            <label className={labelClass}>Notes</label>
            <textarea rows={2} className={inputClass} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional notes..." />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>Cancel</button>
            <button type="submit" disabled={saving} className={btnPrimary}>
              {saving ? 'Saving...' : editing ? 'Update Farm' : 'Save Farm'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
