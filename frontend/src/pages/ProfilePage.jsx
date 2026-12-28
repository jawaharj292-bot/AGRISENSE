import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import {
  AlertBanner,
  Badge,
  btnPrimary,
  inputClass,
  labelClass,
  PageHeader,
} from '../components/ui/CommonUI';

export default function ProfilePage() {
  const { user, profile, role, refreshProfile } = useAuth();
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    preferred_language: 'en',
    state: 'Tamil Nadu',
    district: '',
    village: '',
    specialization: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!profile) return;
    setForm({
      full_name: profile.full_name || '',
      phone: profile.phone || '',
      preferred_language: profile.preferred_language || 'en',
      state: profile.state || 'Tamil Nadu',
      district: profile.district || '',
      village: profile.village || '',
      specialization: profile.specialization || '',
    });
  }, [profile]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    const { error: err } = await supabase
      .from('profiles')
      .update({
        full_name: form.full_name.trim(),
        phone: form.phone.trim() || null,
        preferred_language: form.preferred_language,
        state: form.state.trim() || null,
        district: form.district.trim() || null,
        village: form.village.trim() || null,
        specialization: form.specialization.trim() || null,
      })
      .eq('id', user.id);

    setSaving(false);
    if (err) setError(err.message);
    else {
      await refreshProfile();
      setSuccess('Profile saved successfully.');
    }
  };

  return (
    <div className="max-w-2xl">
      <PageHeader
        title="Profile & Preferences"
        subtitle="Manage your personal details, farm region, and preferred language (English / Tamil)."
      />

      {error && <div className="mb-4"><AlertBanner type="error" onClose={() => setError('')}>{error}</AlertBanner></div>}
      {success && <div className="mb-4"><AlertBanner type="success" onClose={() => setSuccess('')}>{success}</AlertBanner></div>}

      <form onSubmit={handleSave} className="space-y-5 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-none">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
          <div>
            <p className="text-sm font-semibold text-[var(--foreground)]">{user?.email}</p>
            <p className="text-xs text-[var(--muted-foreground)]">Account ID: {user?.id?.slice(0, 8)}…</p>
          </div>
          <Badge variant="emerald">
            <span className="capitalize">{role}</span>
          </Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Full Name</label>
            <input required className={inputClass} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </div>
          <div>
            <label className={labelClass}>Phone Number</label>
            <input className={inputClass} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 ..." />
          </div>
          <div>
            <label className={labelClass}>Preferred Language</label>
            <select className={inputClass} value={form.preferred_language} onChange={(e) => setForm({ ...form, preferred_language: e.target.value })}>
              <option value="en">English</option>
              <option value="ta">தமிழ் (Tamil)</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>State</label>
            <input className={inputClass} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
          </div>
          <div>
            <label className={labelClass}>District</label>
            <input className={inputClass} value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} placeholder="e.g., Coimbatore" />
          </div>
          <div>
            <label className={labelClass}>Village</label>
            <input className={inputClass} value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} />
          </div>
          {(role === 'expert' || role === 'admin') && (
            <div className="sm:col-span-2">
              <label className={labelClass}>Agronomy Specialization</label>
              <input className={inputClass} value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} placeholder="e.g., Plant Pathology, Horticulture" />
            </div>
          )}
        </div>

        <button type="submit" disabled={saving} className={btnPrimary}>
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
