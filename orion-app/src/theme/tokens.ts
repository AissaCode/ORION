export interface OrionPalette {
  mode: 'dark' | 'light';
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentCyan: string;
  accentViolet: string;
  danger: string;
  dangerSoft: string;
  success: string;
  userBubble: string;
  userBubbleText: string;
  assistantBubble: string;
  assistantBubbleText: string;
  orbCore: [string, string, string];
  orbGlow: string;
}

export const DARK_PALETTE: OrionPalette = {
  mode: 'dark',
  background: '#06080E',
  surface: '#0E121D',
  surfaceElevated: '#151B2A',
  border: 'rgba(255,255,255,0.08)',
  textPrimary: '#F5F7FC',
  textSecondary: '#A8B1C7',
  textMuted: '#68738E',
  accent: '#7C9EFF',
  accentSoft: 'rgba(124,158,255,0.14)',
  accentCyan: '#4BE3FF',
  accentViolet: '#9D7BFF',
  danger: '#FF5D73',
  dangerSoft: 'rgba(255,93,115,0.14)',
  success: '#3DE39C',
  userBubble: '#1D2B52',
  userBubbleText: '#F5F7FC',
  assistantBubble: '#111625',
  assistantBubbleText: '#E9EEF9',
  orbCore: ['#4BE3FF', '#7C9EFF', '#9D7BFF'],
  orbGlow: 'rgba(75,227,255,0.38)',
};

export const LIGHT_PALETTE: OrionPalette = {
  mode: 'light',
  background: '#F4F6FB',
  surface: '#FFFFFF',
  surfaceElevated: '#ECF0F9',
  border: 'rgba(13,20,38,0.09)',
  textPrimary: '#0D1321',
  textSecondary: '#44506A',
  textMuted: '#7B87A2',
  accent: '#2D5BFF',
  accentSoft: 'rgba(45,91,255,0.10)',
  accentCyan: '#00A8D6',
  accentViolet: '#6D4AFF',
  danger: '#D92D4B',
  dangerSoft: 'rgba(217,45,75,0.10)',
  success: '#0C9E64',
  userBubble: '#1A3480',
  userBubbleText: '#FFFFFF',
  assistantBubble: '#FFFFFF',
  assistantBubbleText: '#0D1321',
  orbCore: ['#00A8D6', '#2D5BFF', '#6D4AFF'],
  orbGlow: 'rgba(45,91,255,0.28)',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
  xxl: 40,
} as const;

export const RADIUS = {
  sm: 10,
  md: 16,
  lg: 22,
  pill: 999,
} as const;
