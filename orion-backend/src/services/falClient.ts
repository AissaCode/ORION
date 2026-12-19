import type { AppConfig } from '../config/env.js';
import { redactSecrets } from '../config/env.js';
import type { ChatMessage, SupportedLanguage } from '../types/index.js';
import { toTtsLanguageCode, toWizperLanguage } from './languageService.js';

export class FalAuthError extends Error {
  statusCode = 503;
  code = 'FAL_KEY_MISSING';
  constructor(message = 'FAL_KEY is not configured on the server. Set it in your backend environment variables or Secrets manager.') {
    super(message);
    this.name = 'FalAuthError';
  }
}

export class FalUpstreamError extends Error {
  statusCode: number;
  code = 'FAL_UPSTREAM_ERROR';
  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = 'FalUpstreamError';
    this.statusCode = statusCode;
  }
}

export interface FalCatalogEntry {
  id: string;
  role: 'llm' | 'stt' | 'tts';
  label: string;
  pricingNote: string;
  languages: string;
}

export const VERIFIED_FAL_MODELS: FalCatalogEntry[] = [
  {
    id: 'openrouter/router/openai/v1/chat/completions',
    role: 'llm',
    label: 'OpenRouter LLM Router (default: google/gemini-2.5-flash)',
    pricingNote: 'Token-based via fal.ai; returns usage.cost',
    languages: 'Arabic, Algerian Darija, English, French + 100+',
  },
  {
    id: 'fal-ai/wizper',
    role: 'stt',
    label: 'Wizper (Whisper v3 Large, fal.ai optimized)',
    pricingNote: 'Compute-based on fal.ai (verify live dashboard rate)',
    languages: 'Arabic (ar), French (fr), English (en), auto-detect',
  },
  {
    id: 'fal-ai/elevenlabs/tts/turbo-v2.5',
    role: 'tts',
    label: 'ElevenLabs TTS Turbo v2.5 (low latency)',
    pricingNote: '$0.05 per 1,000 characters',
    languages: 'Multilingual including Arabic, French, English',
  },
  {
    id: 'fal-ai/elevenlabs/tts/eleven-v3',
    role: 'tts',
    label: 'ElevenLabs Eleven v3 (expressive)',
    pricingNote: '$0.10 per 1,000 characters',
    languages: 'Multilingual with ISO 639-1 language_code',
  },
  {
    id: 'fal-ai/chatterbox/text-to-speech/multilingual',
    role: 'tts',
    label: 'Chatterbox Multilingual TTS',
    pricingNote: '$0.025 per 1,000 characters (base); $0.04 (HD)',
    languages: '23 languages including Arabic, French, English',
  },
];

export class FalClient {
  private readonly config: AppConfig;
  private readonly fetchImpl: typeof fetch;

  constructor(config: AppConfig, fetchImpl: typeof fetch = fetch) {
    this.config = config;
    this.fetchImpl = fetchImpl;
  }

  public isConfigured(): boolean {
    return Boolean(this.config.falKey);
  }

  private authHeaders(): Record<string, string> {
    if (!this.config.falKey) throw new FalAuthError();
    return {
      Authorization: `Key ${this.config.falKey}`,
      'Content-Type': 'application/json',
    };
  }

  private safeError(raw: string, status: number): FalUpstreamError {
    const sanitized = redactSecrets(raw, [this.config.falKey, this.config.appToken]).slice(0, 400);
    return new FalUpstreamError(`fal.ai request failed (${status}): ${sanitized}`, status === 401 ? 401 : status >= 400 && status < 500 ? status : 502);
  }

  public async chatCompletion(params: {
    messages: ChatMessage[];
    model?: string;
    signal?: AbortSignal;
    temperature?: number;
  }): Promise<{ text: string; model: string; inputTokens: number; outputTokens: number; costUsd: number }> {
    const url = 'https://fal.run/openrouter/router/openai/v1/chat/completions';
    const model = params.model || this.config.llmModel;

    const res = await this.fetchImpl(url, {
      method: 'POST',
      headers: this.authHeaders(),
      body: JSON.stringify({
        model,
        messages: params.messages,
        temperature: params.temperature ?? 0.65,
        stream: false,
      }),
      signal: params.signal,
    });

    if (!res.ok) {
      throw this.safeError(await res.text(), res.status);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number; cost?: number };
      model?: string;
    };

    const text = data.choices?.[0]?.message?.content?.trim() || '';
    return {
      text,
      model: data.model || model,
      inputTokens: data.usage?.prompt_tokens || 0,
      outputTokens: data.usage?.completion_tokens || 0,
      costUsd: typeof data.usage?.cost === 'number' ? data.usage.cost : 0,
    };
  }

  public async chatCompletionStream(params: {
    messages: ChatMessage[];
    model?: string;
    signal?: AbortSignal;
    onDelta: (delta: string) => void;
  }): Promise<{ fullText: string; model: string }> {
    const url = 'https://fal.run/openrouter/router/openai/v1/chat/completions';
    const model = params.model || this.config.llmModel;

    const res = await this.fetchImpl(url, {
      method: 'POST',
      headers: this.authHeaders(),
      body: JSON.stringify({
        model,
        messages: params.messages,
        temperature: 0.65,
        stream: true,
      }),
      signal: params.signal,
    });

    if (!res.ok || !res.body) {
      throw this.safeError(await res.text(), res.status);
    }

    const decoder = new TextDecoder();
    const reader = res.body.getReader();
    let buffer = '';
    let fullText = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (payload === '[DONE]') continue;
        try {
          const parsed = JSON.parse(payload) as { choices?: Array<{ delta?: { content?: string } }> };
          const delta = parsed.choices?.[0]?.delta?.content;
          if (delta) {
            fullText += delta;
            params.onDelta(delta);
          }
        } catch {
          // Ignore malformed keepalive chunks.
        }
      }
    }

    return { fullText: fullText.trim(), model };
  }

  public async transcribeAudio(params: {
    audioUrl: string;
    language?: SupportedLanguage;
    signal?: AbortSignal;
  }): Promise<{ text: string; languages: string[]; endpoint: string }> {
    const endpoint = this.config.sttEndpoint;
    const url = `https://fal.run/${endpoint}`;
    const body: Record<string, unknown> = {
      audio_url: params.audioUrl,
      task: 'transcribe',
      chunk_level: 'segment',
      version: '3',
    };
    const wizperLang = params.language ? toWizperLanguage(params.language) : undefined;
    if (wizperLang) body.language = wizperLang;

    const res = await this.fetchImpl(url, {
      method: 'POST',
      headers: this.authHeaders(),
      body: JSON.stringify(body),
      signal: params.signal,
    });

    if (!res.ok) {
      throw this.safeError(await res.text(), res.status);
    }

    const data = (await res.json()) as { text?: string; languages?: string[] };
    return {
      text: (data.text || '').trim(),
      languages: Array.isArray(data.languages) ? data.languages : [],
      endpoint,
    };
  }

  public async synthesizeSpeech(params: {
    text: string;
    language?: SupportedLanguage;
    voice?: string;
    endpoint?: string;
    speed?: number;
    signal?: AbortSignal;
  }): Promise<{ audioUrl: string; endpoint: string; characters: number }> {
    const endpoint = params.endpoint || this.config.ttsEndpoint;
    const url = `https://fal.run/${endpoint}`;
    const text = params.text.trim();
    const isChatterbox = endpoint.includes('chatterbox');

    const body: Record<string, unknown> = isChatterbox
      ? { text }
      : {
          text,
          voice: params.voice || 'Aria',
          stability: 0.5,
          similarity_boost: 0.75,
          speed: params.speed ?? 1.0,
          output_format: 'mp3_44100_128',
          ...(params.language && toTtsLanguageCode(params.language)
            ? { language_code: toTtsLanguageCode(params.language) }
            : {}),
        };

    const res = await this.fetchImpl(url, {
      method: 'POST',
      headers: this.authHeaders(),
      body: JSON.stringify(body),
      signal: params.signal,
    });

    if (!res.ok) {
      throw this.safeError(await res.text(), res.status);
    }

    const data = (await res.json()) as { audio?: { url?: string }; audio_url?: string };
    const audioUrl = data.audio?.url || data.audio_url || '';
    if (!audioUrl) {
      throw new FalUpstreamError('fal.ai TTS response did not include an audio URL.', 502);
    }

    return { audioUrl, endpoint, characters: text.length };
  }
}
