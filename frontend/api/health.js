export default function handler(req, res) {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY || process.env.AI_API_KEY);
  const hasCustomDiseaseModel = Boolean(process.env.DISEASE_MODEL_API_URL);

  res.status(200).json({
    status: 'ok',
    service: 'AGRISENSE Full-Stack API (Vercel)',
    timestamp: new Date().toISOString(),
    integrations: {
      supabase: Boolean(
        process.env.VITE_SUPABASE_URL &&
          (process.env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY)
      ),
      weather: 'open-meteo (live, no key required)',
      diseaseModel: hasCustomDiseaseModel
        ? 'custom-ml'
        : hasGemini
          ? 'gemini-vision'
          : false,
      aiAssistant: hasGemini ? 'gemini' : hasOpenAI ? 'openai' : false,
      marketDataApi: Boolean(process.env.MARKET_DATA_API_KEY),
    },
  });
}
