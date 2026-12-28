import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Stethoscope } from 'lucide-react';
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

export default function ExpertDashboardPage() {
  const { user } = useAuth();
  const [scans, setScans] = useState([]);
  const [diseases, setDiseases] = useState([]);
  const [signedUrls, setSignedUrls] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeScan, setActiveScan] = useState(null);
  const [form, setForm] = useState({
    confirmed_disease_id: '',
    verdict: 'confirmed',
    notes: '',
    treatment_advice: '',
  });

  const loadQueue = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const [sRes, dRes] = await Promise.all([
      supabase
        .from('disease_scans')
        .select('*, profiles(full_name, district), crops(name), farms(name)')
        .order('created_at', { ascending: false })
        .limit(40),
      supabase.from('diseases').select('id, name, name_ta').order('name'),
    ]);

    if (sRes.error) setError(sRes.error.message);
    const rows = sRes.data || [];
    setScans(rows);
    setDiseases(dRes.data || []);

    const urls = {};
    await Promise.all(
      rows.slice(0, 15).map(async (scan) => {
        const { data } = await supabase.storage.from('disease-scans').createSignedUrl(scan.image_path, 3600);
        if (data?.signedUrl) urls[scan.id] = data.signedUrl;
      })
    );
    setSignedUrls(urls);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const submitReview = async (e) => {
    e.preventDefault();
    if (!activeScan) return;
    setError('');
    setSuccess('');

    const { error: revErr } = await supabase.from('expert_reviews').upsert(
      {
        disease_scan_id: activeScan.id,
        expert_id: user.id,
        confirmed_disease_id: form.confirmed_disease_id || null,
        verdict: form.verdict,
        notes: form.notes.trim(),
        treatment_advice: form.treatment_advice.trim() || null,
      },
      { onConflict: 'disease_scan_id,expert_id' }
    );

    if (revErr) {
      setError(revErr.message);
      return;
    }

    await supabase
      .from('disease_scans')
      .update({
        disease_id: form.confirmed_disease_id || null,
        status: 'reviewed',
      })
      .eq('id', activeScan.id);

    if (form.treatment_advice.trim()) {
      await supabase.from('recommendations').insert({
        farmer_id: activeScan.farmer_id,
        farm_id: activeScan.farm_id || null,
        disease_scan_id: activeScan.id,
        created_by: user.id,
        source_type: 'expert',
        category: 'disease',
        priority: 'high',
        title: `Expert Review: ${form.verdict}`,
        content: form.treatment_advice.trim(),
      });
    }

    await supabase.from('notifications').insert({
      user_id: activeScan.farmer_id,
      type: 'expert_review',
      severity: 'normal',
      title: 'Your leaf scan has been reviewed',
      message: `An agricultural expert completed review with verdict "${form.verdict}". Open Disease Detection to view guidance.`,
      link_path: '/disease-detection',
    });

    setSuccess('Expert review saved and farmer notified.');
    setActiveScan(null);
    setForm({ confirmed_disease_id: '', verdict: 'confirmed', notes: '', treatment_advice: '' });
    await loadQueue();
  };

  return (
    <div>
      <PageHeader
        title="Expert Review Dashboard"
        subtitle="Inspect farmer-submitted leaf scans, confirm diagnoses, and send treatment recommendations."
      />

      {error && <div className="mb-4"><AlertBanner type="error" onClose={() => setError('')}>{error}</AlertBanner></div>}
      {success && <div className="mb-4"><AlertBanner type="success" onClose={() => setSuccess('')}>{success}</AlertBanner></div>}

      {loading ? (
        <LoadingSpinner label="Loading submitted scans..." />
      ) : scans.length === 0 ? (
        <EmptyState icon={Stethoscope} title="No scans in the review queue" description="Submitted crop disease scans will appear here for expert evaluation." />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {scans.map((scan) => (
            <div key={scan.id} className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-none">
              <div className="h-44 bg-[var(--card-2)]">
                {signedUrls[scan.id] ? (
                  <img src={signedUrls[scan.id]} alt="Submitted leaf" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-[var(--muted-foreground)]/80">Signed image unavailable</div>
                )}
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[var(--foreground)]">{scan.crops?.name || 'Unspecified Crop'}</p>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      Farmer: {scan.profiles?.full_name || 'Farmer'} {scan.profiles?.district ? `(${scan.profiles.district})` : ''}
                    </p>
                  </div>
                  <Badge variant={scan.status === 'reviewed' ? 'emerald' : scan.status === 'needs_expert_review' ? 'purple' : 'amber'}>
                    {scan.status.replaceAll('_', ' ')}
                  </Badge>
                </div>
                {scan.symptoms_noted && <p className="mt-2 text-xs text-[var(--muted-foreground)]">{scan.symptoms_noted}</p>}
                <button
                  onClick={() => {
                    setActiveScan(scan);
                    setForm({ confirmed_disease_id: scan.disease_id || '', verdict: 'confirmed', notes: '', treatment_advice: '' });
                  }}
                  className={`${btnPrimary} mt-4 w-full py-2 text-xs`}
                >
                  <CheckCircle2 className="h-4 w-4" /> Review Scan
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(activeScan)} onClose={() => setActiveScan(null)} title="Submit Expert Review">
        <form onSubmit={submitReview} className="space-y-4">
          <div>
            <label className={labelClass}>Confirmed Disease (optional)</label>
            <select className={inputClass} value={form.confirmed_disease_id} onChange={(e) => setForm({ ...form, confirmed_disease_id: e.target.value })}>
              <option value="">None / Unconfirmed</option>
              {diseases.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelClass}>Verdict *</label>
            <select className={inputClass} value={form.verdict} onChange={(e) => setForm({ ...form, verdict: e.target.value })}>
              <option value="confirmed">Confirmed</option>
              <option value="reclassified">Reclassified</option>
              <option value="healthy">Healthy</option>
              <option value="inconclusive">Inconclusive</option>
              <option value="retake_image">Request Retake Image</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Diagnostic Notes *</label>
            <textarea required rows={3} className={inputClass} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Clinical observation..." />
          </div>
          <div>
            <label className={labelClass}>Treatment Advice (sent as recommendation)</label>
            <textarea rows={3} className={inputClass} value={form.treatment_advice} onChange={(e) => setForm({ ...form, treatment_advice: e.target.value })} placeholder="Recommended organic / chemical management steps..." />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setActiveScan(null)} className={btnSecondary}>Cancel</button>
            <button type="submit" className={btnPrimary}>Save & Notify Farmer</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
