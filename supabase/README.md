# AGRISENSE Supabase Edge Functions

Server-side operations and third-party API integrations run here so secret API keys never reach the browser.

## Planned Functions

- `disease-detect/` — Proxies uploaded leaf images to a configured real crop disease classification API (**Stage 6**)
- `weather-intelligence/` — Fetches live weather & forecast data from a configured weather provider (**Stage 7**)
- `market-prices/` — Fetches market price data from a reliable external source (**Stage 8**)
- `farming-assistant/` — Calls a real AI LLM API with English and Tamil support (**Stage 8**)

## Secrets (Configure in Supabase Dashboard → Edge Functions → Secrets)

Store private keys only as Supabase Edge Function secrets (never with a `VITE_` prefix):

- `DISEASE_MODEL_API_URL` / `DISEASE_MODEL_API_KEY` (when configured)
- `WEATHER_API_KEY`
- `MARKET_DATA_API_KEY` (when configured)
- `AI_API_KEY` (for the English/Tamil farming assistant)
