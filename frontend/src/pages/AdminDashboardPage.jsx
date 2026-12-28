import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  AlertBanner,
  Badge,
  btnPrimary,
  inputClass,
  labelClass,
  LoadingSpinner,
  PageHeader,
} from '../components/ui/CommonUI';

export default function AdminDashboardPage() {
  const [tab, setTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [crops, setCrops] = useState([]);
  const [diseases, setDiseases] = useState([]);
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [newCrop, setNewCrop] = useState({ name: '', name_ta: '', category: 'vegetable', season: '', typical_duration_days: 90 });
  const [newDisease, setNewDisease] = useState({ name: '', name_ta: '', pathogen_type: 'fungal', severity_level: 'moderate', organic_treatment: '' });
  const [newPrice, setNewPrice] = useState({ commodity_name: '', state: 'Tamil Nadu', market_name: '', modal_price: '', price_date: new Date().toISOString().slice(0, 10), is_sample_data: true });

  const loadAll = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const [u, c, d, p] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('crops').select('*').order('name'),
      supabase.from('diseases').select('*').order('name'),
      supabase.from('market_prices').select('*').order('price_date', { ascending: false }).limit(30),
    ]);
    setUsers(u.data || []);
    setCrops(c.data || []);
    setDiseases(d.data || []);
    setPrices(p.data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const updateUserRole = async (id, role) => {
    setError('');
    const { error: err } = await supabase.from('profiles').update({ role }).eq('id', id);
    if (err) setError(err.message);
    else {
      setSuccess('User role updated.');
      await loadAll();
    }
  };

  const addCrop = async (e) => {
    e.preventDefault();
    const { error: err } = await supabase.from('crops').insert({
      ...newCrop,
      typical_duration_days: Number(newCrop.typical_duration_days) || null,
    });
    if (err) setError(err.message);
    else {
      setSuccess('Crop added.');
      setNewCrop({ name: '', name_ta: '', category: 'vegetable', season: '', typical_duration_days: 90 });
      await loadAll();
    }
  };

  const addDisease = async (e) => {
    e.preventDefault();
    const { error: err } = await supabase.from('diseases').insert(newDisease);
    if (err) setError(err.message);
    else {
      setSuccess('Disease entry added.');
      setNewDisease({ name: '', name_ta: '', pathogen_type: 'fungal', severity_level: 'moderate', organic_treatment: '' });
      await loadAll();
    }
  };

  const addPrice = async (e) => {
    e.preventDefault();
    const { error: err } = await supabase.from('market_prices').insert({
      ...newPrice,
      modal_price: Number(newPrice.modal_price),
      data_source: newPrice.is_sample_data ? 'sample_demo' : 'admin_verified',
    });
    if (err) setError(err.message);
    else {
      setSuccess('Market price entry added.');
      setNewPrice((p) => ({ ...p, commodity_name: '', market_name: '', modal_price: '' }));
      await loadAll();
    }
  };

  const deleteRow = async (table, id) => {
    if (!window.confirm('Delete this record?')) return;
    const { error: err } = await supabase.from(table).delete().eq('id', id);
    if (err) setError(err.message);
    else await loadAll();
  };

  return (
    <div>
      <PageHeader title="Admin Dashboard" subtitle="Manage users, roles, reference crop/disease catalogs, and market price entries." />

      {error && <div className="mb-4"><AlertBanner type="error" onClose={() => setError('')}>{error}</AlertBanner></div>}
      {success && <div className="mb-4"><AlertBanner type="success" onClose={() => setSuccess('')}>{success}</AlertBanner></div>}

      <div className="mb-6 flex flex-wrap gap-2">
        {[
          { key: 'users', label: `Users (${users.length})` },
          { key: 'crops', label: `Crops (${crops.length})` },
          { key: 'diseases', label: `Diseases (${diseases.length})` },
          { key: 'prices', label: `Market Prices (${prices.length})` },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === t.key ? 'bg-[var(--accent)] text-[var(--accent-foreground)]' : 'border border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:bg-[var(--accent-soft)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading platform data..." />
      ) : tab === 'users' ? (
        <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-none">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="border-b border-[var(--border)] bg-[var(--accent-soft)] text-xs uppercase text-[var(--muted-foreground)]">
              <tr>
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">District</th>
                <th className="px-5 py-3">Language</th>
                <th className="px-5 py-3">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3">
                    <p className="font-semibold text-[var(--foreground)]">{u.full_name || 'Unnamed'}</p>
                    <p className="text-xs text-[var(--muted-foreground)]">{u.email}</p>
                  </td>
                  <td className="px-5 py-3 text-[var(--muted-foreground)]">{u.district || '—'}</td>
                  <td className="px-5 py-3 uppercase text-xs">{u.preferred_language}</td>
                  <td className="px-5 py-3">
                    <select
                      value={u.role}
                      onChange={(e) => updateUserRole(u.id, e.target.value)}
                      className="rounded-lg border border-[var(--border)] px-2.5 py-1 text-xs font-semibold"
                    >
                      <option value="farmer">farmer</option>
                      <option value="expert">expert</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : tab === 'crops' ? (
        <div className="space-y-6">
          <form onSubmit={addCrop} className="grid gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-none sm:grid-cols-5">
            <input required className={inputClass} placeholder="Crop name" value={newCrop.name} onChange={(e) => setNewCrop({ ...newCrop, name: e.target.value })} />
            <input className={inputClass} placeholder="Tamil name" value={newCrop.name_ta} onChange={(e) => setNewCrop({ ...newCrop, name_ta: e.target.value })} />
            <input className={inputClass} placeholder="Season" value={newCrop.season} onChange={(e) => setNewCrop({ ...newCrop, season: e.target.value })} />
            <input type="number" className={inputClass} placeholder="Days" value={newCrop.typical_duration_days} onChange={(e) => setNewCrop({ ...newCrop, typical_duration_days: e.target.value })} />
            <button type="submit" className={btnPrimary}><Plus className="h-4 w-4" /> Add Crop</button>
          </form>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {crops.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
                <div>
                  <p className="font-semibold">{c.name}</p>
                  <p className="text-xs text-[var(--muted-foreground)]">{c.name_ta} · {c.category}</p>
                </div>
                <button onClick={() => deleteRow('crops', c.id)} className="text-[var(--danger)]"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
        </div>
      ) : tab === 'diseases' ? (
        <div className="space-y-6">
          <form onSubmit={addDisease} className="grid gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-none sm:grid-cols-4">
            <input required className={inputClass} placeholder="Disease name" value={newDisease.name} onChange={(e) => setNewDisease({ ...newDisease, name: e.target.value })} />
            <input className={inputClass} placeholder="Tamil name" value={newDisease.name_ta} onChange={(e) => setNewDisease({ ...newDisease, name_ta: e.target.value })} />
            <select className={inputClass} value={newDisease.severity_level} onChange={(e) => setNewDisease({ ...newDisease, severity_level: e.target.value })}>
              <option value="low">low</option><option value="moderate">moderate</option><option value="high">high</option><option value="critical">critical</option>
            </select>
            <button type="submit" className={btnPrimary}><Plus className="h-4 w-4" /> Add Disease</button>
          </form>
          <div className="grid gap-3 sm:grid-cols-2">
            {diseases.map((d) => (
              <div key={d.id} className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
                <div>
                  <p className="font-semibold">{d.name}</p>
                  <p className="text-xs text-[var(--muted-foreground)]">{d.name_ta} · {d.severity_level}</p>
                </div>
                <button onClick={() => deleteRow('diseases', d.id)} className="text-[var(--danger)]"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <form onSubmit={addPrice} className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-none">
            <div className="grid gap-3 sm:grid-cols-4">
              <div><label className={labelClass}>Commodity *</label><input required className={inputClass} value={newPrice.commodity_name} onChange={(e) => setNewPrice({ ...newPrice, commodity_name: e.target.value })} placeholder="Tomato" /></div>
              <div><label className={labelClass}>Market *</label><input required className={inputClass} value={newPrice.market_name} onChange={(e) => setNewPrice({ ...newPrice, market_name: e.target.value })} placeholder="Coimbatore" /></div>
              <div><label className={labelClass}>Modal Price (₹) *</label><input required type="number" className={inputClass} value={newPrice.modal_price} onChange={(e) => setNewPrice({ ...newPrice, modal_price: e.target.value })} /></div>
              <div><label className={labelClass}>Date *</label><input required type="date" className={inputClass} value={newPrice.price_date} onChange={(e) => setNewPrice({ ...newPrice, price_date: e.target.value })} /></div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-[var(--foreground)]/90">
                <input type="checkbox" checked={newPrice.is_sample_data} onChange={(e) => setNewPrice({ ...newPrice, is_sample_data: e.target.checked })} />
                Tag as Sample Data (required unless verified from official mandi feed)
              </label>
              <button type="submit" className={btnPrimary}><Plus className="h-4 w-4" /> Add Price Entry</button>
            </div>
          </form>
          <div className="space-y-2">
            {prices.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
                <div>
                  <p className="font-semibold">{p.commodity_name} — ₹{p.modal_price} / {p.unit}</p>
                  <p className="text-xs text-[var(--muted-foreground)]">{p.market_name}, {p.state} · {p.price_date}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={p.is_sample_data ? 'amber' : 'emerald'}>{p.is_sample_data ? 'Sample' : 'Verified'}</Badge>
                  <button onClick={() => deleteRow('market_prices', p.id)} className="text-[var(--danger)]"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
