// Vercel Serverless Function: Crop Disease Detection
// Priority:
//   1. Custom ML inference endpoint (DISEASE_MODEL_API_URL) when configured
//   2. Google Gemini Vision (GEMINI_API_KEY) multimodal leaf screening
//   3. Otherwise honestly returns status: 'awaiting_model_integration' (ZERO fake predictions)

const VISION_PROMPT = `You are an agricultural plant pathology screening assistant for Indian farmers.
Inspect the provided crop leaf photo carefully.
Respond ONLY with a valid JSON object (no markdown fences) matching this exact schema:
{
  "predictedLabel": "Short disease or condition name, or 'Healthy Leaf', or 'Unclear Image'",
  "confidenceScore": 0.0,
  "isHealthy": false,
  "symptoms": "Concise visible symptoms observed in the photo",
  "organicTreatment": "Practical organic / biological control steps",
  "chemicalTreatment": "General chemical treatment class if appropriate, always noting to confirm exact dosage with a local agricultural officer / TNAU",
  "preventionTips": "Key prevention measures",
  "needsExpertReview": true
}
Rules:
- confidenceScore must be a realistic number between 0 and 1.
- If the image is blurry, not a leaf, or uncertain, lower confidenceScore below 0.6 and set needsExpertReview to true.
- This is AI-assisted screening, not a laboratory diagnosis.`;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { imageUrl, cropName } = req.body || {};
  const modelUrl = process.env.DISEASE_MODEL_API_URL;
  const modelKey = process.env.DISEASE_MODEL_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;

  if (!modelUrl && !geminiKey) {
    return res.status(200).json({
      configured: false,
      status: 'awaiting_model_integration',
      message:
        'No real crop disease ML inference endpoint or GEMINI_API_KEY is configured yet. Your image is saved safely in Supabase Storage and can be sent to an agricultural expert for review.',
    });
  }

  if (!imageUrl || typeof imageUrl !== 'string') {
    return res.status(400).json({ error: 'A valid signed imageUrl is required.' });
  }

  // Path 1: Dedicated custom ML inference API
  if (modelUrl) {
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (modelKey) headers.Authorization = `Bearer ${modelKey}`;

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

  // Path 2: Google Gemini Vision multimodal screening
  try {
    const imgRes = await fetch(imageUrl);
    if (!imgRes.ok) {
      return res.status(502).json({
        configured: true,
        status: 'failed',
        error: `Could not download leaf image for analysis (HTTP ${imgRes.status}).`,
      });
    }

    const mimeType = (imgRes.headers.get('content-type') || 'image/jpeg').split(';')[0].trim();
    const arrayBuffer = await imgRes.arrayBuffer();
    if (arrayBuffer.byteLength > 6 * 1024 * 1024) {
      return res.status(413).json({
        configured: true,
        status: 'failed',
        error: 'Image exceeds 6 MB analysis limit.',
      });
    }
    const base64Data = Buffer.from(arrayBuffer).toString('base64');

    const model = process.env.GEMINI_VISION_MODEL || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const userPrompt = cropName
      ? `Crop reported by farmer: ${String(cropName).slice(0, 80)}. Analyze this leaf photo.`
      : 'Analyze this crop leaf photo.';

    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': geminiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: VISION_PROMPT }] },
          contents: [
            {
              role: 'user',
              parts: [
                { text: userPrompt },
                { inlineData: { mimeType, data: base64Data } },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 700,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!upstream.ok) {
      const errText = await upstream.text();
      return res.status(502).json({
        configured: true,
        status: 'failed',
        error: `Gemini Vision API returned HTTP ${upstream.status}`,
        details: errText.slice(0, 300),
      });
    }

    const data = await upstream.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      return res.status(200).json({
        configured: true,
        status: 'uncertain',
        predictedLabel: 'Uncertain — review raw guidance',
        confidenceScore: null,
        modelName: `gemini-vision:${model}`,
        raw: { notes: rawText.slice(0, 800) },
      });
    }

    const confidence = Number(parsed.confidenceScore);
    const validConfidence = Number.isFinite(confidence)
      ? Math.max(0, Math.min(1, confidence))
      : null;
    const isUncertain =
      Boolean(parsed.needsExpertReview) ||
      (validConfidence != null && validConfidence < 0.65);

    return res.status(200).json({
      configured: true,
      status: isUncertain ? 'uncertain' : 'analyzed',
      predictedLabel: parsed.predictedLabel || 'Uncertain',
      confidenceScore: validConfidence,
      modelName: `gemini-vision:${model}`,
      raw: parsed,
    });
  } catch (err) {
    return res.status(502).json({
      configured: true,
      status: 'failed',
      error: 'Unable to run Gemini Vision leaf screening.',
      details: err instanceof Error ? err.message : 'Unknown error',
    });
  }
}
