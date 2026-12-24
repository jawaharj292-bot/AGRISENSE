// Vercel Serverless Function: AI Farming Assistant (English & Tamil)
// Uses Gemini API (GEMINI_API_KEY) or OpenAI API (OPENAI_API_KEY) server-side only.
// Never exposes API keys to the browser or generates fake LLM answers.

const SYSTEM_PROMPT = `You are AGRISENSE, a knowledgeable, concise AI smart agriculture assistant for Indian farmers (especially Tamil Nadu and South India).
Give practical, safe, evidence-based guidance on crops, soil health, pest and disease management, weather-aware irrigation, and sustainable farming.
Always remind farmers to verify chemical fungicide/pesticide dosages with a local agricultural extension officer or TNAU guidelines.
Respond strictly in the requested language: English ('en') or Tamil ('ta').`;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { message, language = 'en', history = [] } = req.body || {};
  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    return res.status(400).json({ error: 'Message is required.' });
  }

  const lang = language === 'ta' ? 'ta' : 'en';
  const langInstruction = lang === 'ta' ? 'Reply clearly in Tamil (தமிழ்).' : 'Reply clearly in English.';

  const geminiKey = process.env.GEMINI_API_KEY || (process.env.AI_PROVIDER === 'gemini' ? process.env.AI_API_KEY : null);
  const openaiKey = process.env.OPENAI_API_KEY || (process.env.AI_PROVIDER !== 'gemini' ? process.env.AI_API_KEY : null);

  if (!geminiKey && !openaiKey) {
    return res.status(200).json({
      configured: false,
      reply:
        lang === 'ta'
          ? 'AI விவசாய உதவியாளர் இன்னும் இணைக்கப்படவில்லை. Vercel Environment Variables-இல் GEMINI_API_KEY அல்லது OPENAI_API_KEY சேர்க்கவும்.'
          : 'The AI Farming Assistant API is not configured yet. Add GEMINI_API_KEY or OPENAI_API_KEY (server-side only, no VITE_ prefix) in Vercel Environment Variables to enable real English & Tamil AI answers.',
    });
  }

  try {
    if (geminiKey) {
      const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
      const contents = [
        ...history.slice(-6).map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: String(m.content || '').slice(0, 1500) }],
        })),
        { role: 'user', parts: [{ text: `${langInstruction}\n\n${message.slice(0, 2000)}` }] },
      ];

      const upstream = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents,
            generationConfig: { temperature: 0.4, maxOutputTokens: 700 },
          }),
        }
      );

      if (!upstream.ok) {
        const errText = await upstream.text();
        return res.status(502).json({
          configured: true,
          error: `Gemini API returned HTTP ${upstream.status}`,
          details: errText.slice(0, 300),
        });
      }

      const data = await upstream.json();
      const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated.';
      return res.status(200).json({ configured: true, provider: 'gemini', model, reply });
    }

    // Fallback: OpenAI-compatible chat completions
    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    const messages = [
      { role: 'system', content: `${SYSTEM_PROMPT}\n${langInstruction}` },
      ...history.slice(-6).map((m) => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: String(m.content || '').slice(0, 1500),
      })),
      { role: 'user', content: message.slice(0, 2000) },
    ];

    const upstream = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({ model, messages, temperature: 0.4, max_tokens: 700 }),
    });

    if (!upstream.ok) {
      const errText = await upstream.text();
      return res.status(502).json({
        configured: true,
        error: `AI provider returned HTTP ${upstream.status}`,
        details: errText.slice(0, 300),
      });
    }

    const data = await upstream.json();
    const reply = data?.choices?.[0]?.message?.content || 'No response generated.';
    return res.status(200).json({ configured: true, provider: 'openai', model, reply });
  } catch (err) {
    return res.status(502).json({
      configured: true,
      error: 'Unable to reach the AI assistant service.',
      details: err instanceof Error ? err.message : 'Unknown error',
    });
  }
}
