import { useState } from 'react';
import { Bot, Send, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AlertBanner, btnPrimary, PageHeader } from '../components/ui/CommonUI';

const QUICK_PROMPTS = {
  en: [
    'How should I prevent early blight in tomatoes during humid weather?',
    'Best irrigation schedule for paddy during flowering stage?',
    'Organic ways to control whitefly in chilli crops?',
  ],
  ta: [
    'ஈரப்பதமான வானிலையில் தக்காளி ஆரம்ப கருகல் நோயை தடுப்பது எப்படி?',
    'நெல் பூக்கும் பருவத்தில் சிறந்த நீர்ப்பாசன முறை என்ன?',
    'மிளகாயில் வெள்ளை ஈயை இயற்கை முறையில் கட்டுப்படுத்துவது எப்படி?',
  ],
};

export default function AssistantPage() {
  const { profile } = useAuth();
  const [language, setLanguage] = useState(profile?.preferred_language === 'ta' ? 'ta' : 'en');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [unconfiguredMsg, setUnconfiguredMsg] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        profile?.preferred_language === 'ta'
          ? 'வணக்கம்! நான் AGRISENSE AI விவசாய உதவியாளர். பயிர், நோய், நீர்ப்பாசனம் மற்றும் வானிலை குறித்து கேளுங்கள்.'
          : 'Hello! I am the AGRISENSE AI Farming Assistant. Ask me about crops, diseases, irrigation, or weather-aware practices in English or Tamil.',
    },
  ]);

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;

    const nextMessages = [...messages, { role: 'user', content: text }];
    setMessages(nextMessages);
    setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, language, history: nextMessages.slice(-6) }),
      });

      if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) {
        throw new Error('AI assistant serverless endpoint (/api/assistant) runs on Vercel.');
      }

      const data = await res.json();
      if (data.configured === false) {
        setUnconfiguredMsg(data.reply);
      }
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply || data.error || 'Unable to respond.' }]);
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'assistant', content: err.message }]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      <PageHeader
        title="AI Farming Assistant"
        subtitle="Bilingual English & Tamil agricultural guidance via secure server-side Vercel AI API."
        actions={
          <div className="flex rounded-xl border border-[var(--border-strong)] bg-[var(--card)] p-1">
            {['en', 'ta'].map((code) => (
              <button
                key={code}
                onClick={() => setLanguage(code)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  language === code ? 'bg-[var(--accent)] text-[var(--accent-foreground)]' : 'text-[var(--muted-foreground)] hover:bg-[var(--accent-soft)]'
                }`}
              >
                {code === 'en' ? 'English' : 'தமிழ்'}
              </button>
            ))}
          </div>
        }
      />

      {unconfiguredMsg && (
        <div className="mb-4">
          <AlertBanner type="warning" title="AI API Key Required on Vercel">
            Add <code>GEMINI_API_KEY</code> or <code>OPENAI_API_KEY</code> (server-side only, without <code>VITE_</code>) in Vercel Project Settings → Environment Variables, then redeploy.
          </AlertBanner>
        </div>
      )}

      <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-none">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[75%] ${
                  msg.role === 'user'
                    ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                    : 'border border-[var(--border)] bg-[var(--accent-soft)] text-[var(--foreground)]'
                }`}
              >
                {msg.role === 'assistant' && (
                  <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-[var(--accent)]">
                    <Bot className="h-3.5 w-3.5" /> AGRISENSE AI
                  </p>
                )}
                <p className="whitespace-pre-wrap">{msg.content}</p>
              </div>
            </div>
          ))}
          {sending && (
            <div className="flex justify-start">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--accent-soft)] px-4 py-3 text-sm text-[var(--accent)]">
                Thinking...
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-[var(--border)] bg-[var(--card-2)] p-3">
          <div className="mb-2 flex flex-wrap gap-2">
            {QUICK_PROMPTS[language].map((prompt) => (
              <button
                key={prompt}
                onClick={() => sendMessage(prompt)}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--card)] px-3 py-1 text-xs text-[var(--accent)] transition hover:bg-[var(--accent-soft)]"
              >
                <Sparkles className="h-3 w-3" /> {prompt}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={language === 'ta' ? 'உங்கள் விவசாய கேள்வியை தட்டச்சு செய்க...' : 'Ask about crops, diseases, irrigation, or weather...'}
              className="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--card)] px-4 py-2.5 text-sm outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]"
            />
            <button type="submit" disabled={sending || !input.trim()} className={btnPrimary}>
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
