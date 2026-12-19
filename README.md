# ORION — Personal AI Companion for Android

![ORION — Personal AI Companion](assets/orion-banner.jpg)

[![Android APK Build](https://github.com/AissaCode/ORION/actions/workflows/android-apk.yml/badge.svg)](https://github.com/AissaCode/ORION/actions/workflows/android-apk.yml)
[![Backend Tests](https://github.com/AissaCode/ORION/actions/workflows/tests.yml/badge.svg)](https://github.com/AissaCode/ORION/actions/workflows/tests.yml)

A React Native Android app built with Expo 52 and TypeScript, paired with a Node.js backend. ORION uses **fal.ai** services for chat, speech recognition, and voice synthesis.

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

## Security Design
- `FAL_KEY` exists **only** on `orion-backend` via environment variables.
- Zero secrets are stored in `orion-app/`, APK assets, URLs, or logs.
- All backend logs and upstream error payloads pass through `redactSecrets()`.
- Configurable hard budget stops (`DAILY_MAX_REQUESTS`, `DAILY_MAX_USD`) prevent runaway fal.ai spend (HTTP `429`).

## Documentation
- `DOCS/MODELS_AND_PRICING.md` — Verified fal.ai endpoint IDs, schemas, and pricing
- `DOCS/TESTING_REPORT.md` — Executed automated test results & manual Android checklist
- `DOCS/KNOWN_LIMITATIONS.md` — Build, deployment, and integration limitations
- `DOCS/DEPLOYMENT.md` — Production backend hosting & APK installation guide
