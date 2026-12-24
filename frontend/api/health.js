export default function handler(req, res) {
  res.status(200).json({
    status: 'ok',
    service: 'AGRISENSE Full-Stack API (Vercel)',
    timestamp: new Date().toISOString(),
    integrations: {
      supabase: Boolean(process.env.VITE_SUPABASE_URL && (process.env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY)),
      weather: 'open-meteo (live, no key required)',
      diseaseModel: Boolean(process.env.DISEASE_MODEL_API_URL),
      aiAssistant: Boolean(process.env.AI_API_KEY || process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY),
      marketDataApi: Boolean(process.env.MARKET_DATA_API_KEY),
    },
  });
}
