import type { SupportedLanguage } from '../types/index.js';

const ARABIC_SCRIPT_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
const DARIJA_MARKERS = [
  'واش', 'راني', 'راك', 'راكي', 'ديال', 'نتاع', 'تاع', 'بزاف', 'شوية', 'مليح',
  'كاش', 'وين', 'علاش', 'كيفاش', 'ندير', 'نحب', 'ماكانش', 'لاباس', 'صحيت', 'يعيشك',
  'wesh', 'rani', 'rak', 'bzzaf', 'bzaf', 'mli7', 'mlih', 'kifech', 'kifach', 'wach',
  'labas', 'sahit', 'ya3tik', 'ma3lich', 'chwiya', 'nta3', 'dyal', 'algeria', 'dzair',
];
const FRENCH_MARKERS = [
  'bonjour', 'salut', 'merci', 'comment', 'pouvez', 'je suis', 'est-ce', 'avec',
  'pourquoi', 'maison', 'temps', 'très', 'mais', 'dans', 'une', 'des', 'parler',
];

export function detectLanguage(text: string): Exclude<SupportedLanguage, 'auto'> {
  const sample = (text || '').trim();
  if (!sample) return 'en';
  const lower = sample.toLowerCase();

  if (ARABIC_SCRIPT_RE.test(sample)) {
    const darijaHits = DARIJA_MARKERS.filter((m) => sample.includes(m) || lower.includes(m)).length;
    return darijaHits >= 1 ? 'dz' : 'ar';
  }

  const latinDarijaHits = DARIJA_MARKERS.filter((m) => /^[a-z0-9]+$/i.test(m) && new RegExp(`\\b${m}\\b`, 'i').test(lower)).length;
  if (latinDarijaHits >= 2) return 'dz';

  const frenchHits = FRENCH_MARKERS.filter((m) => lower.includes(m)).length;
  if (/[àâçéèêëîïôùûüÿœ]/i.test(sample) || frenchHits >= 2) return 'fr';

  return 'en';
}

export function isRtlLanguage(lang: SupportedLanguage): boolean {
  return lang === 'ar' || lang === 'dz';
}

/**
 * Maps ORION language code to fal-ai/wizper ISO 639-1 language enum (or undefined for auto-detect).
 */
export function toWizperLanguage(lang: SupportedLanguage): string | undefined {
  if (lang === 'ar' || lang === 'dz') return 'ar';
  if (lang === 'fr') return 'fr';
  if (lang === 'en') return 'en';
  return undefined;
}

/**
 * Maps ORION language code to ElevenLabs ISO 639-1 language_code.
 */
export function toTtsLanguageCode(lang: SupportedLanguage): string | undefined {
  if (lang === 'ar' || lang === 'dz') return 'ar';
  if (lang === 'fr') return 'fr';
  if (lang === 'en') return 'en';
  return undefined;
}
