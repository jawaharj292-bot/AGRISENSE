import { useCallback, useEffect, useState } from 'react';
import { ScanLine, Stethoscope, Trash2, UploadCloud } from 'lucide-react';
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
  PageHeader,
} from '../components/ui/CommonUI';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export default function DiseaseDetectionPage() {
  const { user } = useAuth();
  const [farms, setFarms] = useState([]);
  const [crops, setCrops] = useState([]);
  const [scans, setScans] = useState([]);
  const [signedUrls, setSignedUrls] = useState({});
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [farmId, setFarmId] = useState('');
  const [cropId, setCropId] = useState('');
  const [symptoms, setSymptoms] = useState('');

  const loadData = useCallback(async () => {
    if (!supabase || !user) return;
    setLoading(true);
    const [fRes, cRes, sRes] = await Promise.all([
      supabase.from('farms').select('id, name').eq('farmer_id', user.id).order('name'),
      supabase.from('crops').select('id, name').order('name'),
      supabase
        .from('disease_scans')
        .select('*, crops(name), farms(name), diseases(name, name_ta, symptoms, organic_treatment, chemical_treatment)')
        .eq('farmer_id', user.id)
        .order('created_at', { ascending: false }),
    ]);

    setFarms(fRes.data || []);
    setCrops(cRes.data || []);
    const scanRows = sRes.data || [];
    setScans(scanRows);

    const urlMap = {};
    await Promise.all(
      scanRows.slice(0, 12).map(async (scan) => {
        const { data } = await supabase.storage.from('disease-scans').createSignedUrl(scan.image_path, 3600);
        if (data?.signedUrl) urlMap[scan.id] = data.signedUrl;
      })
    );
    setSignedUrls(urlMap);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    if (!ALLOWED_TYPES.includes(selected.type)) {
      setError('Only JPEG, PNG, or WebP images are allowed.');
      return;
    }
    if (selected.size > MAX_BYTES) {
      setError('Image must be 5 MB or smaller.');
      return;
    }
    setError('');
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  };

  const handleUploadAndAnalyze = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a crop leaf image first.');
      return;
    }
    setError('');
    setNotice('');
    setUploading(true);

    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const storagePath = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from('disease-scans')
        .upload(storagePath, file, { contentType: file.type, upsert: false });

      if (uploadErr) throw uploadErr;

      // Signed URL for inference API (10 min expiry)
      const { data: signed } = await supabase.storage
        .from('disease-scans')
        .createSignedUrl(storagePath, 600);

      let scanStatus = 'awaiting_model_integration';
      let predictedLabel = null;
      let confidenceScore = null;
      let modelName = null;
      let rawResponse = null;

      try {
        const cropName = crops.find((c) => c.id === cropId)?.name || null;
        const apiRes = await fetch('/api/disease-detect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageUrl: signed?.signedUrl, cropName }),
        });

        if (apiRes.ok && apiRes.headers.get('content-type')?.includes('application/json')) {
          const data = await apiRes.json();
          if (data.configured && data.status !== 'failed') {
            scanStatus = data.status;
            predictedLabel = data.predictedLabel;
            confidenceScore = data.confidenceScore;
            modelName = data.modelName;
            rawResponse = data.raw;
            setNotice(`Analysis completed (${data.status}). Confidence: ${confidenceScore != null ? `${(confidenceScore * 100).toFixed(1)}%` : 'N/A'}`);
          } else {
            setNotice(data.message || 'Image uploaded safely. Automated ML model integration is awaiting API configuration.');
          }
        } else {
          setNotice('Image uploaded safely to Supabase Storage. Configure DISEASE_MODEL_API_URL on Vercel to enable real automated inference.');
        }
      } catch {
        setNotice('Image uploaded safely to Supabase Storage. Automated ML endpoint is not reachable in local Vite-only mode.');
      }

      const { error: insertErr } = await supabase.from('disease_scans').insert({
        farmer_id: user.id,
        farm_id: farmId || null,
        crop_id: cropId || null,
        disease_id: null, // Explicitly nullable until confirmed by real model or expert
        image_path: storagePath,
        predicted_label: predictedLabel,
        confidence_score: confidenceScore,
        model_name: modelName,
        status: scanStatus,
        symptoms_noted: symptoms.trim() || null,
        raw_inference_response: rawResponse,
      });

      if (insertErr) throw insertErr;

      setFile(null);
      setPreview('');
      setSymptoms('');
      await loadData();
    } catch (err) {
      setError(err?.message || 'Failed to upload leaf scan.');
    } finally {
      setUploading(false);
    }
  };

  const requestExpertReview = async (scanId) => {
    const { error: err } = await supabase
      .from('disease_scans')
      .update({ status: 'needs_expert_review' })
      .eq('id', scanId)
      .eq('farmer_id', user.id);
    if (err) setError(err.message);
    else {
      setNotice('Sent to Agricultural Expert Review queue.');
      await loadData();
    }
  };

  const deleteScan = async (scan) => {
    if (!window.confirm('Delete this leaf scan and its stored image?')) return;
    await supabase.storage.from('disease-scans').remove([scan.image_path]);
    const { error: err } = await supabase.from('disease_scans').delete().eq('id', scan.id).eq('farmer_id', user.id);
    if (err) setError(err.message);
    else await loadData();
  };

  return (
    <div>
      <PageHeader
        title="AI Crop Disease Detection"
        subtitle="Upload leaf photos to private Supabase Storage for real ML classification (when configured) or expert review."
      />

      <div className="mb-6">
        <AlertBanner type="info" title="AI-Assisted Screening Policy">
          Leaf scans are saved securely in private Supabase Storage and screened using your configured server-side AI model (Gemini Vision or custom ML endpoint). Results are screening guidance, not a lab diagnosis — low-confidence or severe cases should always be sent to an agricultural expert for confirmation.
        </AlertBanner>
      </div>

      {error && <div className="mb-4"><AlertBanner type="error" onClose={() => setError('')}>{error}</AlertBanner></div>}
      {notice && <div className="mb-4"><AlertBanner type="success" onClose={() => setNotice('')}>{notice}</AlertBanner></div>}

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleUploadAndAnalyze} className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-none lg:col-span-5">
          <h2 className="text-base font-semibold text-[var(--foreground)]">Upload Leaf Image</h2>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--accent-soft)] p-6 text-center transition hover:border-[var(--accent)]">
            {preview ? (
              <img src={preview} alt="Leaf preview" className="max-h-52 rounded-xl object-cover shadow-none" />
            ) : (
              <>
                <UploadCloud className="h-9 w-9 text-[var(--accent)]" />
                <p className="mt-2 text-sm font-medium text-[var(--foreground)]/90">Click to select leaf photo</p>
                <p className="text-xs text-[var(--muted-foreground)]">JPEG, PNG, or WebP · Max 5 MB</p>
              </>
            )}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onFileChange} />
          </label>

          <div>
            <label className={labelClass}>Crop</label>
            <select className={inputClass} value={cropId} onChange={(e) => setCropId(e.target.value)}>
              <option value="">Select crop (optional)</option>
              {crops.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <div>
            <label className={labelClass}>Farm</label>
            <select className={inputClass} value={farmId} onChange={(e) => setFarmId(e.target.value)}>
              <option value="">Select farm (optional)</option>
              {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>

          <div>
            <label className={labelClass}>Visible Symptoms</label>
            <textarea rows={2} className={inputClass} value={symptoms} onChange={(e) => setSymptoms(e.target.value)} placeholder="Describe spots, yellowing, curling, or wilting..." />
          </div>

          <button type="submit" disabled={uploading} className={`${btnPrimary} w-full py-3`}>
            <ScanLine className="h-4 w-4" />
            {uploading ? 'Uploading securely...' : 'Upload & Run Analysis'}
          </button>
        </form>

        <div className="space-y-4 lg:col-span-7">
          <h2 className="text-base font-semibold text-[var(--foreground)]">Your Scan History</h2>
          {loading ? (
            <LoadingSpinner label="Loading scan history..." />
          ) : scans.length === 0 ? (
            <EmptyState
              icon={ScanLine}
              title="No scans uploaded yet"
              description="Upload a clear close-up of a crop leaf to store it privately and request expert diagnosis."
            />
          ) : (
            <div className="space-y-4">
              {scans.map((scan) => (
                <div key={scan.id} className="flex flex-col gap-4 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-none sm:flex-row">
                  <div className="h-32 w-full shrink-0 overflow-hidden rounded-xl bg-[var(--card-2)] sm:w-36">
                    {signedUrls[scan.id] ? (
                      <img src={signedUrls[scan.id]} alt="Leaf scan" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-[var(--muted-foreground)]/80">Private image</div>
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[var(--foreground)]">
                          {scan.diseases?.name || scan.predicted_label || 'Awaiting Diagnosis'}
                        </p>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          {scan.crops?.name || 'Unspecified crop'} · {scan.farms?.name || 'No farm linked'} · {new Date(scan.created_at).toLocaleString('en-IN')}
                        </p>
                      </div>
                      <Badge variant={scan.status === 'reviewed' || scan.status === 'analyzed' ? 'emerald' : scan.status === 'needs_expert_review' ? 'purple' : scan.status === 'uncertain' ? 'amber' : 'slate'}>
                        {scan.status.replaceAll('_', ' ')}
                      </Badge>
                    </div>

                    {scan.confidence_score != null && (
                      <p className="mt-2 text-xs font-medium text-[var(--accent)]">
                        Model confidence: {(Number(scan.confidence_score) * 100).toFixed(1)}%
                      </p>
                    )}
                    {scan.symptoms_noted && (
                      <p className="mt-1 text-xs text-[var(--muted-foreground)]">Notes: {scan.symptoms_noted}</p>
                    )}
                    {(scan.diseases?.organic_treatment || scan.raw_inference_response?.organicTreatment || scan.raw_inference_response?.symptoms) && (
                      <div className="mt-2 space-y-1.5 rounded-lg border border-[var(--border)] bg-[var(--accent-soft)] p-2.5 text-xs text-[var(--foreground)]">
                        {scan.raw_inference_response?.symptoms && (
                          <p><strong>Observed symptoms:</strong> {scan.raw_inference_response.symptoms}</p>
                        )}
                        {(scan.diseases?.organic_treatment || scan.raw_inference_response?.organicTreatment) && (
                          <p><strong>Organic guidance:</strong> {scan.diseases?.organic_treatment || scan.raw_inference_response?.organicTreatment}</p>
                        )}
                        {(scan.diseases?.chemical_treatment || scan.raw_inference_response?.chemicalTreatment) && (
                          <p><strong>Chemical guidance:</strong> {scan.diseases?.chemical_treatment || scan.raw_inference_response?.chemicalTreatment}</p>
                        )}
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap gap-2">
                      {scan.status !== 'needs_expert_review' && scan.status !== 'reviewed' && (
                        <button onClick={() => requestExpertReview(scan.id)} className={`${btnSecondary} py-1.5 text-xs`}>
                          <Stethoscope className="h-3.5 w-3.5" /> Request Expert Review
                        </button>
                      )}
                      <button onClick={() => deleteScan(scan)} className="inline-flex items-center gap-1 rounded-xl border border-[var(--danger)]/35 px-3 py-1.5 text-xs font-semibold text-[var(--danger)] hover:bg-[var(--danger-soft)]">
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
