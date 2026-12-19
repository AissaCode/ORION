export type SupportedLanguage = 'ar' | 'dz' | 'en' | 'fr' | 'auto';
export type PersonalityStyle = 'balanced' | 'direct' | 'warm' | 'analytical';
export type ResponseLength = 'concise' | 'normal' | 'detailed';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface CompanionConfig {
  aiName: string;
  language: SupportedLanguage;
  personality: PersonalityStyle;
  responseLength: ResponseLength;
  voice?: string;
  llmModel?: string;
  ttsEndpoint?: string;
  ttsSpeed?: number;
}

export interface ChatRequest {
  messages: ChatMessage[];
  companion?: Partial<CompanionConfig>;
  stream?: boolean;
}

export interface TranscribeRequest {
  /** Data URI (e.g. data:audio/m4a;base64,...) or HTTPS URL */
  audioDataUri?: string;
  audioUrl?: string;
  language?: SupportedLanguage;
}

export interface SynthesizeRequest {
  text: string;
  language?: SupportedLanguage;
  voice?: string;
  endpoint?: string;
  speed?: number;
}

export interface UsageEntry {
  id: string;
  timestamp: string;
  type: 'llm' | 'stt' | 'tts';
  endpoint: string;
  model?: string;
  inputTokens?: number;
  outputTokens?: number;
  characters?: number;
  audioSeconds?: number;
  estimatedUsd: number;
  ok: boolean;
  latencyMs: number;
  errorCode?: string;
}

export interface UsageSummary {
  date: string;
  requestsToday: number;
  dailyMaxRequests: number;
  estimatedUsdToday: number;
  dailyMaxUsd: number;
  totalRequests: number;
  totalErrors: number;
  totalLlmTokens: number;
  totalTtsCharacters: number;
  falKeyConfigured: boolean;
  recent: UsageEntry[];
}
