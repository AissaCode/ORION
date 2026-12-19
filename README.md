# ORION — Premium Android AI Companion

![ORION — Personal AI Companion](assets/orion-banner.jpg)

Production-structured React Native (Expo 52 + TypeScript) Android application paired with a secure Node.js backend powered by verified **fal.ai** endpoints (`openrouter/router/openai/v1/chat/completions`, `fal-ai/wizper`, `fal-ai/elevenlabs/tts/turbo-v2.5`).

## Quick Start

### 1. Run the Secure Backend
```bash
cd orion-backend
cp .env.example .env
# Set FAL_KEY in your environment / Secrets manager (NEVER in the Android app)
export FAL_KEY="your_fal_key_here"
export ORION_APP_TOKEN="your_strong_random_token"
npm run start:zero-dep
```
Run automated tests:
```bash
npm test
```

### 2. Run / Build the Android App (APK)
```bash
cd orion-app
npm install
npm run typecheck
npm run start            # Expo Go / Android Emulator
npm run build:apk:preview # Cloud-built installable APK via Expo EAS
```
Alternatively, push to GitHub with `EXPO_TOKEN` configured in Repository Secrets to trigger `.github/workflows/android-apk.yml`.

## Security Guarantee
- `FAL_KEY` exists **only** on `orion-backend` via environment variables.
- Zero secrets are stored in `orion-app/`, APK assets, URLs, or logs.
- All backend logs and upstream error payloads pass through `redactSecrets()`.
- Configurable hard budget stops (`DAILY_MAX_REQUESTS`, `DAILY_MAX_USD`) prevent runaway fal.ai spend (HTTP `429`).

## Documentation
- `DOCS/MODELS_AND_PRICING.md` — Verified fal.ai endpoint IDs, schemas, and pricing
- `DOCS/TESTING_REPORT.md` — Executed automated test results & manual Android checklist
- `DOCS/KNOWN_LIMITATIONS.md` — Honest sandbox, APK, and live-API limitations
- `DOCS/DEPLOYMENT.md` — Production backend hosting & APK installation guide
