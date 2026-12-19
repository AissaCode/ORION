import type { HealthSnapshot, Message, UsageSnapshot, UserSettings } from '../types';

/**
 * Client-side API wrapper communicating ONLY with the user's secure orion-backend.
 * Zero fal.ai API keys are stored, transmitted, or bundled in the Android app.
 */
export class OrionApiClient {
  private baseUrl(settings: UserSettings): string {
    return settings.backendUrl.trim().replace(/\/+$/, '');
  }

  private headers(settings: UserSettings): Record<string, string> {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (settings.appToken.trim()) {
      h.Authorization = `Bearer ${settings.appToken.trim()}`;
    }
    return h;
  }

  public async checkHealth(settings: UserSettings): Promise<HealthSnapshot> {
    const res = await fetch(`${this.baseUrl(settings)}/health`, { method: 'GET' });
    if (!res.ok) throw new Error(`Health check failed (${res.status})`);
    return (await res.json()) as HealthSnapshot;
  }

  public async getUsage(settings: UserSettings): Promise<UsageSnapshot> {
    const res = await fetch(`${this.baseUrl(settings)}/v1/usage`, {
      method: 'GET',
      headers: this.headers(settings),
    });
    if (!res.ok) throw new Error(`Usage fetch failed (${res.status})`);
    return (await res.json()) as UsageSnapshot;
  }

  public async sendChat(
    settings: UserSettings,
    messages: Pick<Message, 'role' | 'content'>[],
    signal?: AbortSignal,
  ): Promise<{ reply: string; model: string; language: Message['language']; rtl: boolean }> {
    const res = await fetch(`${this.baseUrl(settings)}/v1/chat`, {
      method: 'POST',
      headers: this.headers(settings),
      signal,
      body: JSON.stringify({
        messages,
        companion: {
          aiName: settings.aiName,
          language: settings.language,
          personality: settings.personality,
          responseLength: settings.responseLength,
          llmModel: settings.llmModel,
          ttsEndpoint: settings.ttsEndpoint,
        },
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Chat failed (${res.status})`);
    return data;
  }

  public async transcribeAudio(
    settings: UserSettings,
    audioDataUri: string,
    signal?: AbortSignal,
  ): Promise<{ text: string; language: Message['language']; rtl: boolean }> {
    const res = await fetch(`${this.baseUrl(settings)}/v1/voice/transcribe`, {
      method: 'POST',
      headers: this.headers(settings),
      signal,
      body: JSON.stringify({ audioDataUri, language: settings.language }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Transcription failed (${res.status})`);
    return data;
  }

  public async synthesizeSpeech(
    settings: UserSettings,
    text: string,
    language: Message['language'],
    signal?: AbortSignal,
  ): Promise<{ audioUrl: string; characters: number; estimatedUsd: number }> {
    const res = await fetch(`${this.baseUrl(settings)}/v1/voice/synthesize`, {
      method: 'POST',
      headers: this.headers(settings),
      signal,
      body: JSON.stringify({
        text,
        language,
        voice: settings.voice,
        endpoint: settings.ttsEndpoint,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Speech synthesis failed (${res.status})`);
    return data;
  }
}

export const orionApi = new OrionApiClient();
