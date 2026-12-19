# Known Limitations

1. **No binary `.apk` compiled inside this sandbox:** The execution VM has Node 18, Python 3, and Java 17, but does **not** have Android SDK, Gradle, `adb`, or outbound internet access for `npm install`. Complete React Native (Expo 52) source code, `eas.json`, and a GitHub Actions workflow (`.github/workflows/android-apk.yml`) are included so you can produce the installable APK via Expo EAS or CI.
2. **No live `FAL_KEY` verification:** No `FAL_KEY` is present in this environment, and outbound network access is disabled on the VM. Upstream fal.ai calls were verified against official docs and tested locally via mocked HTTP transport only.
3. **Algerian Darija STT accuracy:** `fal-ai/wizper` uses ISO 639-1 `ar` (Arabic) for both MSA and Darija. Code-switched French-Darija speech may transcribe imperfectly; the LLM prompt compensates by interpreting intent naturally.
4. **Hands-free continuous VAD:** The current `VoiceController` provides tap-to-start/tap-to-send recording with live metering and immediate barge-in interruption. True always-on wake-word / zero-tap streaming VAD requires native WebRTC/Silero VAD modules in a custom dev client.
5. **Local-only conversation storage:** Conversations and settings persist on-device via `AsyncStorage` (no cloud sync or cross-device long-term vector memory is claimed).
6. **Backend-side streaming UI:** `/v1/chat/stream` (SSE) is implemented in `orion-backend/src/server.ts`; the default mobile `apiClient.ts` uses `/v1/chat` for maximum React Native compatibility on Android Hermes without polyfills.
