import { useCallback, useEffect, useState } from 'react';
import { LocateFixed, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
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
    setModalOpen(true);
  };

  const openEdit = (farm) => {
    setEditing(farm);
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
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
      },
      () => setError('Unable to read GPS location. Enter coordinates manually if needed.')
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

    const payload = {
      farmer_id: user.id,
      name: form.name.trim(),
      location: form.location.trim(),
      district: form.district.trim() || null,
      state: form.state.trim() || 'Tamil Nadu',
      area_acres: area,
      soil_type: form.soil_type.trim() || null,
      irrigation_source: form.irrigation_source.trim() || null,
      latitude: form.latitude === '' ? null : Number.parseFloat(form.latitude),
      longitude: form.longitude === '' ? null : Number.parseFloat(form.longitude),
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

    setSuccess(editing ? 'Farm updated successfully.' : 'Farm registered successfully.');
    setModalOpen(false);
    await loadFarms();
  };

  const handleDelete = async (farm) => {
    if (!window.confirm(`Delete farm "${farm.name}" and all linked crop cycles?`)) return;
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
        title="Farm Management"
        subtitle="Register your farmland, soil profile, irrigation source, and GPS coordinates."
        actions={
          <button onClick={openCreate} className={btnPrimary}>
            <Plus className="h-4 w-4" /> Register Farm
          </button>
        }
      />

      {error && <div className="mb-4"><AlertBanner type="error" onClose={() => setError('')}>{error}</AlertBanner></div>}
      {success && <div className="mb-4"><AlertBanner type="success" onClose={() => setSuccess('')}>{success}</AlertBanner></div>}

      {loading ? (
        <LoadingSpinner label="Loading your farms..." />
      ) : farms.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No farms registered yet"
          description="Add your first farm with location and acreage to unlock crop tracking, live weather, and smart irrigation."
          action={<button onClick={openCreate} className={btnPrimary}><Plus className="h-4 w-4" /> Add Your First Farm</button>}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {farms.map((farm) => (
            <div key={farm.id} className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-none">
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
                    <dt className="text-[var(--muted-foreground)]">Soil Type</dt>
                    <dd className="mt-0.5 font-semibold text-[var(--foreground)]">{farm.soil_type || '—'}</dd>
                  </div>
                  <div className="rounded-xl bg-[var(--card-2)] p-2.5">
                    <dt className="text-[var(--muted-foreground)]">Irrigation</dt>
                    <dd className="mt-0.5 font-semibold text-[var(--foreground)]">{farm.irrigation_source || '—'}</dd>
                  </div>
                </dl>

                {farm.latitude != null && farm.longitude != null && (
                  <p className="mt-3 text-[11px] text-[var(--muted-foreground)]">
                    GPS: {Number(farm.latitude).toFixed(4)}, {Number(farm.longitude).toFixed(4)}
                  </p>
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Farm' : 'Register New Farm'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={labelClass}>Farm Name *</label>
              <input required className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g., Green Valley Plot A" />
            </div>
            <div>
              <label className={labelClass}>Village / Location *</label>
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
              <input type="number" step="0.000001" className={inputClass} value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} placeholder="11.0168" />
            </div>
            <div>
              <label className={labelClass}>Longitude</label>
              <input type="number" step="0.000001" className={inputClass} value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} placeholder="76.9558" />
            </div>
          </div>

          <button type="button" onClick={handleUseLocation} className={`${btnSecondary} w-full py-2 text-xs`}>
            <LocateFixed className="h-3.5 w-3.5" /> Use My Current GPS Location
          </button>

          <div>
            <label className={labelClass}>Notes</label>
            <textarea rows={2} className={inputClass} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional land notes..." />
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
