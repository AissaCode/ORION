# Verified fal.ai Models & Pricing

All endpoints below were inspected directly from official `fal.ai/models` documentation.

| Role | Official Endpoint ID | Verified Pricing | Language Support |
| --- | --- | --- | --- |
| **LLM (Chat & Streaming)** | `openrouter/router/openai/v1/chat/completions` (default model: `google/gemini-2.5-flash`) | Token-based via fal.ai; response includes `usage.cost` | Arabic, Algerian Darija, English, French, 100+ |
| **STT (Speech-to-Text)** | `fal-ai/wizper` (Whisper v3 Large optimized) | Compute-based on fal.ai (verify current rate in fal dashboard) | `ar`, `fr`, `en`, and auto-detect (`language` omitted) |
| **TTS (Default — Low Latency)** | `fal-ai/elevenlabs/tts/turbo-v2.5` | **$0.05 per 1,000 characters** | Multilingual including Arabic, French, English |
| **TTS (Expressive Alternative)** | `fal-ai/elevenlabs/tts/eleven-v3` | **$0.10 per 1,000 characters** | Multilingual with ISO 639-1 `language_code` |
| **TTS (Cost-Optimized Alternative)** | `fal-ai/chatterbox/text-to-speech/multilingual` (base) / `resemble-ai/chatterboxhd/text-to-speech` (HD) | **$0.025 / 1,000 chars** (base); **$0.04 / 1,000 chars** (HD) | 23 languages including Arabic, French, English |

## Notes on fal.ai Architecture
- **Authentication:** `Authorization: Key ${FAL_KEY}` (server-side only).
- **LLM Streaming:** OpenAI-compatible SSE supported via `https://fal.run/openrouter/router/openai/v1/chat/completions` with `stream: true`.
- **Cost Control:** `orion-backend` tracks every LLM/STT/TTS call in `data/usage.json` and enforces `DAILY_MAX_REQUESTS` (default `250`) and `DAILY_MAX_USD` (default `$2.50`).
