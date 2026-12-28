import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2, Wheat } from 'lucide-react';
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

const STAGES = ['planning', 'germination', 'seedling', 'vegetative', 'flowering', 'fruiting', 'maturity', 'harvested', 'failed'];

export default function CropsPage() {
  const { user } = useAuth();
  const [farms, setFarms] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [cycles, setCycles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState('all');

  const [form, setForm] = useState({
    farm_id: '',
    crop_id: '',
    variety: '',
    planted_area_acres: '',
    planting_date: new Date().toISOString().slice(0, 10),
    expected_harvest_date: '',
    growth_stage: 'seedling',
    expected_yield_kg: '',
    notes: '',
  });

  const loadAll = useCallback(async () => {
    if (!supabase || !user) return;
    setLoading(true);
    const [fRes, cRes, cyRes] = await Promise.all([
      supabase.from('farms').select('id, name, area_acres').eq('farmer_id', user.id).order('name'),
      supabase.from('crops').select('*').order('name'),
      supabase
        .from('crop_cycles')
        .select('*, farms(name), crops(name, name_ta, optimal_moisture_min, optimal_moisture_max)')
        .eq('farmer_id', user.id)
        .order('planting_date', { ascending: false }),
    ]);

    if (fRes.error || cRes.error || cyRes.error) {
      setError(fRes.error?.message || cRes.error?.message || cyRes.error?.message);
    } else {
      setFarms(fRes.data || []);
      setCatalog(cRes.data || []);
      setCycles(cyRes.data || []);
      setForm((prev) => ({
        ...prev,
        farm_id: prev.farm_id || fRes.data?.[0]?.id || '',
        crop_id: prev.crop_id || cRes.data?.[0]?.id || '',
      }));
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    const { error: err } = await supabase.from('crop_cycles').insert({
      farmer_id: user.id,
      farm_id: form.farm_id,
      crop_id: form.crop_id,
      variety: form.variety.trim() || null,
      planted_area_acres: form.planted_area_acres === '' ? null : Number.parseFloat(form.planted_area_acres),
      planting_date: form.planting_date,
      expected_harvest_date: form.expected_harvest_date || null,
      growth_stage: form.growth_stage,
      status: form.growth_stage === 'harvested' ? 'harvested' : 'active',
      expected_yield_kg: form.expected_yield_kg === '' ? null : Number.parseFloat(form.expected_yield_kg),
      notes: form.notes.trim() || null,
    });

    setSaving(false);
    if (err) {
      setError(err.message);
      return;
    }
    setSuccess('Crop cycle registered.');
    setModalOpen(false);
    await loadAll();
  };

  const handleStageChange = async (cycleId, newStage) => {
    const status = newStage === 'harvested' ? 'harvested' : newStage === 'failed' ? 'cancelled' : 'active';
    const updates = { growth_stage: newStage, status };
    if (newStage === 'harvested') {
      updates.actual_harvest_date = new Date().toISOString().slice(0, 10);
    }
    const { error: err } = await supabase.from('crop_cycles').update(updates).eq('id', cycleId).eq('farmer_id', user.id);
    if (err) setError(err.message);
    else {
      setSuccess('Growth stage updated.');
      await loadAll();
    }
  };

  const handleDelete = async (cycleId) => {
    if (!window.confirm('Remove this crop cycle record?')) return;
    const { error: err } = await supabase.from('crop_cycles').delete().eq('id', cycleId).eq('farmer_id', user.id);
    if (err) setError(err.message);
    else await loadAll();
  };

  const filtered = filter === 'all' ? cycles : cycles.filter((c) => c.status === filter);

  return (
    <div>
      <PageHeader
        title="Crop Management"
        subtitle="Track planting dates, growth stages, expected harvests, and crop history."
        actions={
          <button onClick={() => setModalOpen(true)} disabled={farms.length === 0} className={btnPrimary}>
            <Plus className="h-4 w-4" /> Register Crop Cycle
          </button>
        }
      />

      {error && <div className="mb-4"><AlertBanner type="error" onClose={() => setError('')}>{error}</AlertBanner></div>}
      {success && <div className="mb-4"><AlertBanner type="success" onClose={() => setSuccess('')}>{success}</AlertBanner></div>}

      {farms.length === 0 && !loading && (
        <div className="mb-6">
          <AlertBanner type="info" title="Register a farm first">
            You need at least one farm before adding a crop cycle.{' '}
            <Link to="/farms" className="font-semibold underline">Go to Farm Management →</Link>
          </AlertBanner>
        </div>
      )}

      <div className="mb-4 flex gap-2">
        {['all', 'active', 'harvested', 'cancelled'].map((key) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
              filter === key
                ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                : 'border border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:bg-[var(--accent-soft)]'
            }`}
          >
            {key}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading crop cycles..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Wheat}
          title="No crop cycles found"
          description="Register a crop planting against one of your farms to track its full lifecycle."
          action={farms.length > 0 && <button onClick={() => setModalOpen(true)} className={btnPrimary}><Plus className="h-4 w-4" /> Add Crop Cycle</button>}
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-none">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-[var(--border)] bg-[var(--accent-soft)] text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
              <tr>
                <th className="px-5 py-3.5">Crop</th>
                <th className="px-5 py-3.5">Farm</th>
                <th className="px-5 py-3.5">Planted / Harvest</th>
                <th className="px-5 py-3.5">Growth Stage</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.map((cycle) => (
                <tr key={cycle.id} className="hover:bg-[var(--card-2)]/60">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-[var(--foreground)]">
                      {cycle.crops?.name} {cycle.crops?.name_ta && <span className="text-[var(--accent)]">({cycle.crops.name_ta})</span>}
                    </p>
                    <p className="text-xs text-[var(--muted-foreground)]">{cycle.variety || 'Standard variety'} {cycle.planted_area_acres ? `· ${cycle.planted_area_acres} ac` : ''}</p>
                  </td>
                  <td className="px-5 py-4 text-[var(--foreground)]/90">{cycle.farms?.name || '—'}</td>
                  <td className="px-5 py-4 text-xs text-[var(--muted-foreground)]">
                    <p>Planted: {cycle.planting_date}</p>
                    <p>Expected: {cycle.expected_harvest_date || '—'}</p>
                  </td>
                  <td className="px-5 py-4">
                    <select
                      value={cycle.growth_stage}
                      onChange={(e) => handleStageChange(cycle.id, e.target.value)}
                      className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-xs font-medium capitalize text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                    >
                      {STAGES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-5 py-4">
                    <Badge variant={cycle.status === 'active' ? 'emerald' : cycle.status === 'harvested' ? 'sky' : 'rose'}>
                      {cycle.status}
                    </Badge>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button onClick={() => handleDelete(cycle.id)} className="rounded-lg p-1.5 text-[var(--danger)] hover:bg-[var(--danger-soft)]">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Register Crop Cycle">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Farm *</label>
              <select required className={inputClass} value={form.farm_id} onChange={(e) => setForm({ ...form, farm_id: e.target.value })}>
                {farms.map((f) => <option key={f.id} value={f.id}>{f.name} ({f.area_acres} ac)</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Crop *</label>
              <select required className={inputClass} value={form.crop_id} onChange={(e) => setForm({ ...form, crop_id: e.target.value })}>
                {catalog.map((c) => <option key={c.id} value={c.id}>{c.name} {c.name_ta ? `(${c.name_ta})` : ''}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Variety</label>
              <input className={inputClass} value={form.variety} onChange={(e) => setForm({ ...form, variety: e.target.value })} placeholder="e.g., Ponni / Hybrid" />
            </div>
            <div>
              <label className={labelClass}>Planted Area (acres)</label>
              <input type="number" step="0.01" min="0.01" className={inputClass} value={form.planted_area_acres} onChange={(e) => setForm({ ...form, planted_area_acres: e.target.value })} />
            </div>
            <div>
              <label className={labelClass}>Planting Date *</label>
              <input required type="date" className={inputClass} value={form.planting_date} onChange={(e) => setForm({ ...form, planting_date: e.target.value })} />
            </div>
            <div>
              <label className={labelClass}>Expected Harvest Date</label>
              <input type="date" className={inputClass} value={form.expected_harvest_date} onChange={(e) => setForm({ ...form, expected_harvest_date: e.target.value })} />
            </div>
            <div>
              <label className={labelClass}>Growth Stage</label>
              <select className={inputClass} value={form.growth_stage} onChange={(e) => setForm({ ...form, growth_stage: e.target.value })}>
                {STAGES.filter((s) => s !== 'failed').map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Expected Yield (kg)</label>
              <input type="number" step="0.1" min="0" className={inputClass} value={form.expected_yield_kg} onChange={(e) => setForm({ ...form, expected_yield_kg: e.target.value })} />
            </div>
          </div>
          <div>
            <label className={labelClass}>Notes</label>
            <textarea rows={2} className={inputClass} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>Cancel</button>
            <button type="submit" disabled={saving} className={btnPrimary}>{saving ? 'Saving...' : 'Save Crop Cycle'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
