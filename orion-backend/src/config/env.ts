export interface AppConfig {
  port: number;
  host: string;
  falKey: string;
  appToken: string;
  allowedOrigins: string[];
  llmEndpoint: string;
  llmModel: string;
  sttEndpoint: string;
  ttsEndpoint: string;
  dailyMaxRequests: number;
  dailyMaxUsd: number;
  maxAudioUploadBytes: number;
  usageFilePath: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  return {
    port: Number(env.PORT || 8787),
    host: env.HOST || '0.0.0.0',
    falKey: (env.FAL_KEY || '').trim(),
    appToken: (env.ORION_APP_TOKEN || '').trim(),
    allowedOrigins: (env.ALLOWED_ORIGINS || '*').split(',').map((s) => s.trim()).filter(Boolean),
    llmEndpoint: env.ORION_LLM_ENDPOINT || 'openrouter/router/openai/v1/chat/completions',
    llmModel: env.ORION_LLM_MODEL || 'google/gemini-2.5-flash',
    sttEndpoint: env.ORION_STT_ENDPOINT || 'fal-ai/wizper',
    ttsEndpoint: env.ORION_TTS_ENDPOINT || 'fal-ai/elevenlabs/tts/turbo-v2.5',
    dailyMaxRequests: Math.max(1, Number(env.DAILY_MAX_REQUESTS || 250)),
    dailyMaxUsd: Math.max(0.01, Number(env.DAILY_MAX_USD || 2.5)),
    maxAudioUploadBytes: Math.max(1024, Number(env.MAX_AUDIO_UPLOAD_BYTES || 10 * 1024 * 1024)),
    usageFilePath: env.USAGE_FILE_PATH || './data/usage.json',
  };
}

/**
 * Redacts FAL_KEY, bearer tokens, and common secret formats from logs/errors.
 */
export function redactSecrets(input: string, extraSecrets: string[] = []): string {
  let output = String(input ?? '');
  for (const secret of extraSecrets) {
    if (secret && secret.length >= 6) {
      output = output.split(secret).join('[REDACTED]');
    }
  }
  return output
    .replace(/Key\s+[A-Za-z0-9_:\-]{12,}/gi, 'Key [REDACTED]')
    .replace(/Bearer\s+[A-Za-z0-9_.\-]{12,}/gi, 'Bearer [REDACTED]')
    .replace(/fal_[A-Za-z0-9_\-]{12,}/gi, '[REDACTED_FAL_KEY]');
}
