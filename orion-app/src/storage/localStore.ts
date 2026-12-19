import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Conversation, UserSettings } from '../types';

const CONVERSATIONS_KEY = '@orion/conversations_v1';
const SETTINGS_KEY = '@orion/settings_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  aiName: 'ORION',
  language: 'auto',
  voice: 'Aria',
  ttsEndpoint: 'fal-ai/elevenlabs/tts/turbo-v2.5',
  llmModel: 'google/gemini-2.5-flash',
  personality: 'balanced',
  responseLength: 'concise',
  theme: 'dark',
  autoSpeak: true,
  backendUrl: 'https://your-orion-backend.example.com',
  appToken: '',
};

export async function loadSettings(): Promise<UserSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: UserSettings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export async function loadConversations(): Promise<Conversation[]> {
  try {
    const raw = await AsyncStorage.getItem(CONVERSATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveConversations(conversations: Conversation[]): Promise<void> {
  await AsyncStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations));
}

export async function clearAllLocalData(): Promise<void> {
  await AsyncStorage.multiRemove([CONVERSATIONS_KEY, SETTINGS_KEY]);
}
