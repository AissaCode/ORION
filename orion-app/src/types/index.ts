export type ThemeMode = 'dark' | 'light' | 'system';
export type OrbState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'error';
export type SupportedLanguage = 'auto' | 'ar' | 'dz' | 'en' | 'fr';
export type PersonalityStyle = 'balanced' | 'direct' | 'warm' | 'analytical';
export type ResponseLength = 'concise' | 'normal' | 'detailed';
export type ScreenName = 'home' | 'chat' | 'history' | 'settings';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  language: SupportedLanguage;
  rtl: boolean;
  audioUrl?: string;
  model?: string;
  error?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: Message[];
}

export interface UserSettings {
  aiName: string;
  language: SupportedLanguage;
  voice: string;
  ttsEndpoint: string;
  llmModel: string;
  personality: PersonalityStyle;
  responseLength: ResponseLength;
  theme: ThemeMode;
  autoSpeak: boolean;
  backendUrl: string;
  appToken: string;
}

export interface UsageSnapshot {
  date: string;
  requestsToday: number;
  dailyMaxRequests: number;
  estimatedUsdToday: number;
  dailyMaxUsd: number;
  totalRequests: number;
  totalErrors: number;
  falKeyConfigured: boolean;
}

export interface HealthSnapshot {
  status: string;
  falKeyConfigured: boolean;
  llmModel: string;
  sttEndpoint: string;
  ttsEndpoint: string;
}
