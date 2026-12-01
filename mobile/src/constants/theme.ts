export interface ThemePalette {
  background: string;
  surface: string;
  surfaceAlt: string;
  card: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  primaryDark: string;
  accent: string;
  accentSoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  white: string;
}

export const LightPalette: ThemePalette = {
  background: '#F4F8FB',
  surface: '#FFFFFF',
  surfaceAlt: '#EBF3F9',
  card: '#FFFFFF',
  text: '#0F172A',
  textMuted: '#64748B',
  border: '#DCE6F0',
  primary: '#0284C7',
  primaryDark: '#0369A1',
  accent: '#0EA5E9',
  accentSoft: '#E0F2FE',
  success: '#15803D',
  successSoft: '#DCFCE7',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  white: '#FFFFFF',
};

export const DarkPalette: ThemePalette = {
  background: '#0B1220',
  surface: '#111C2E',
  surfaceAlt: '#17253B',
  card: '#132033',
  text: '#F1F5F9',
  textMuted: '#94A3B8',
  border: '#23334D',
  primary: '#38BDF8',
  primaryDark: '#0284C7',
  accent: '#0EA5E9',
  accentSoft: '#0C2D48',
  success: '#4ADE80',
  successSoft: '#052E16',
  warning: '#FBBF24',
  warningSoft: '#451A03',
  danger: '#F87171',
  dangerSoft: '#450A0A',
  white: '#FFFFFF',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 999,
} as const;
