# Deployment & Android APK Installation Guide

## 1. Deploy `orion-backend` (HTTPS)
Deploy `orion-backend/` to any Node 18+ host with environment secrets (Render, Railway, Fly.io, or a VPS with Caddy/Nginx TLS):
- **Start command:** `npm run start:zero-dep` (zero external dependencies required)
- **Required secret:** `FAL_KEY` (from https://fal.ai/dashboard/keys)
- **Recommended secret:** `ORION_APP_TOKEN` (generate via `openssl rand -hex 24`)
- **Budget caps:** `DAILY_MAX_REQUESTS=250`, `DAILY_MAX_USD=2.50`
- **Verify:** `curl https://<your-backend>/health` should return `"falKeyConfigured": true`.

## 2. Build the Installable Android APK
Option A — **Expo EAS Cloud Build (Recommended)**
```bash
cd orion-app
npm install
npx eas login
npx eas build --platform android --profile preview
```
Download the generated `.apk` link directly on your Android phone, allow *Install unknown apps*, and install ORION.

Option B — **GitHub Actions CI**
Push this repository to GitHub, add `EXPO_TOKEN` in **Settings → Secrets → Actions**, and run the **Build ORION Android APK** workflow.

## 3. Connect App to Backend
Open **ORION → Settings**, enter:
- **Secure Backend URL:** `https://<your-backend>`
- **App Auth Token:** the value of `ORION_APP_TOKEN` (never enter `FAL_KEY` here!)
Tap **Test Connection** and begin speaking.
