// Vercel Serverless Function: Crop Disease Inference Proxy
// NEVER generates fake AI predictions. Requires DISEASE_MODEL_API_URL in Vercel env vars.

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const modelUrl = process.env.DISEASE_MODEL_API_URL;
  const modelKey = process.env.DISEASE_MODEL_API_KEY;

  if (!modelUrl) {
    return res.status(200).json({
      configured: false,
      status: 'awaiting_model_integration',
      message:
        'No real crop disease ML inference endpoint is configured yet. Your image has been saved safely in Supabase Storage and can be reviewed by an agricultural expert. Add DISEASE_MODEL_API_URL (and optionally DISEASE_MODEL_API_KEY) in Vercel Environment Variables to enable automated classification.',
    });
  }

  try {
    const { imageUrl, cropName } = req.body || {};
    if (!imageUrl || typeof imageUrl !== 'string') {
      return res.status(400).json({ error: 'A valid signed imageUrl is required.' });
    }

    const headers = { 'Content-Type': 'application/json' };
    if (modelKey) {
      headers.Authorization = `Bearer ${modelKey}`;
    }

    const upstream = await fetch(modelUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({ image_url: imageUrl, crop: cropName || null }),
    });

    if (!upstream.ok) {
      const text = await upstream.text();
      return res.status(502).json({
        configured: true,
        status: 'failed',
        error: `Inference API returned HTTP ${upstream.status}`,
        details: text.slice(0, 300),
      });
    }

    const result = await upstream.json();
    const confidence = Number(result.confidence ?? result.confidence_score ?? NaN);
    const uncertain = Number.isFinite(confidence) && confidence < 0.65;

    return res.status(200).json({
      configured: true,
      status: uncertain ? 'uncertain' : 'analyzed',
      predictedLabel: result.label || result.predicted_label || result.prediction || null,
      confidenceScore: Number.isFinite(confidence) ? confidence : null,
      modelName: result.model || process.env.DISEASE_MODEL_NAME || 'external-inference-api',
      raw: result,
    });
  } catch (err) {
    return res.status(502).json({
      configured: true,
      status: 'failed',
      error: 'Failed to reach the crop disease inference API.',
      details: err instanceof Error ? err.message : 'Unknown error',
    });
  }
}
