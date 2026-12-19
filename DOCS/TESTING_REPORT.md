# ORION Testing Report

## 1. Automated Tests Executed in Sandbox (`node --test tests/backend.test.mjs`)
- **Command:** `node --test tests/backend.test.mjs`
- **Environment:** Node.js `v18.20.4`, Linux x86_64, offline sandbox (no `FAL_KEY`).
- **Result:** **4 / 4 passed (0 failed, 0 skipped)**

| Test Case | What Was Verified | Result |
| --- | --- | --- |
| Multilingual detection & RTL | Arabic (`ar`), Algerian Darija (`dz`, Arabic & Latin script), French (`fr`), English (`en`), `isRtlLanguage()` | PASS |
| Secret redaction | `Key ...`, `Bearer ...`, `fal_...`, and raw secret values stripped from error/log strings | PASS |
| TTS cost estimator | Exact rates for Turbo v2.5 (`$0.05/1k`), Eleven v3 (`$0.10/1k`), Chatterbox (`$0.025/1k`) | PASS |
| Backend HTTP integration (mocked upstream) | `/health`, `401` auth guard, `503` missing `FAL_KEY` guard, Darija chat routing, Wizper STT language mapping (`dz -> ar`), ElevenLabs TTS response, `429` daily budget enforcement, zero secret leakage in response | PASS |

## 2. Not Yet Executed (Requires Live Key / Android Build Host)
- Live paid inference against `fal.ai` (no `FAL_KEY` provided and sandbox has no outbound network).
- On-device Android APK launch, microphone recording, playback latency, barge-in interruption, and battery profiling (Android SDK / Gradle / emulator not installed in this VM).

## 3. Manual On-Device QA Checklist (Run After Installing APK)
1. Launch app in dark & light modes; confirm smooth orb transitions (`idle`, `listening`, `thinking`, `speaking`, `error`).
2. Deny then grant `RECORD_AUDIO` permission; verify graceful message and recovery.
3. Speak Arabic, Algerian Darija, French, and English turns; verify RTL/LTR bubble alignment.
4. Tap orb mid-sentence during TTS playback; verify immediate barge-in interruption.
5. Disable Wi-Fi/mobile data during chat; confirm clean error state without crash.
6. Verify `FAL_KEY` is absent from APK contents and Android logcat.
