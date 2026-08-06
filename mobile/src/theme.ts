import { Platform } from 'react-native';

/** Identidade "caderno de bordo": fria, calma e legivel em telas pequenas. */
export const COLORS = {
  pine: '#12343B',
  leaf: '#147D72',
  paper: '#F3F7F5',
  card: '#FFFFFF',
  ink: '#172624',
  muted: '#667874',
  line: '#DFE7E3',
  lineStrong: '#AABAB5',
  coral: '#D85F52',
  coralSoft: '#FFC5BC',
  blue: '#4269A5',
  warm: '#FFF0D4',
  warmInk: '#835C14',
  sand: '#EAF1EE',
  mint: '#B9DCD4'
} as const;

export const SERIF = Platform.OS === 'ios' ? 'Palatino' : 'serif';

export const TONES = {
  income: COLORS.leaf,
  expense: COLORS.coral,
  neutral: COLORS.ink
} as const;

export const PRIORITY_TONES: Record<string, { background: string; color: string }> = {
  Alta: { background: '#FBE3DF', color: '#A9443B' },
  Média: { background: COLORS.warm, color: COLORS.warmInk },
  Baixa: { background: '#DDF0EA', color: '#1E685E' }
};

export const CHART = {
  income: '#12876A',
  expense: '#D04A2E',
  contribution: '#4269A5',
  grid: '#DFE7E3',
  axis: '#82918D'
} as const;

/** Mantidos para compatibilidade com CSVs antigos; a UI de tarefas agora e pessoal. */
export const CATEGORY_TONES: Record<string, { background: string; color: string }> = {
  Casa: { background: '#D9EBE7', color: '#245D54' },
  Pessoal: { background: COLORS.sand, color: COLORS.pine }
};
