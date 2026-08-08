import { Platform, type ViewStyle } from 'react-native';

/**
 * Identidade "app pessoal": escuro, quente e nativo. Superfícies em camadas (o card é
 * mais claro que o fundo, convenção de dark mode para ler como elevado), cantos
 * arredondados e a fonte do sistema — nada de serifa editorial que faria a tela parecer
 * um site. O âmbar continua sendo a marca.
 */
export const COLORS = {
  // Superfícies em camadas
  paper: '#0B0C0E', // fundo do app
  card: '#16181C', // card elevado
  surface: '#16181C',
  sand: '#212429', // inputs, chips e blocos aninhados
  warm: '#241E12', // faixa âmbar escura (coluna "em andamento")
  warmInk: '#F7C948',

  // Tinta e traços
  ink: '#F4F5F7',
  muted: '#8E9198',
  line: '#FFFFFF12',
  lineStrong: '#FFFFFF2E',

  // Marca (âmbar) e tinta escura para usar sobre ela
  leaf: '#F7C948',
  amber: '#F7C948',
  sun: '#F7C948',
  sunSoft: '#FFF0C2',
  sunInk: '#3A2E05',
  amberInk: '#3A2E05',
  mint: '#F7DF9B',
  pine: '#0B0C0E', // "escuro primário" para ícones sobre âmbar

  // Semânticos de dinheiro
  income: '#56C98A',
  green: '#56C98A',
  coral: '#FF6B5C',
  coralSoft: '#FFB3AA',
  blue: '#6BB6FF', // guardado / reservas
  sky: '#6BB6FF'
} as const;

/** Fonte de sistema (SF no iOS, Roboto no Android). Substitui a serifa: é o que faz a tela ler como app. */
export const DISPLAY = Platform.OS === 'ios' ? 'System' : 'sans-serif';

/** Escala de raio. Cantos arredondados são metade do que separa um app de um site. */
export const RADIUS = {
  sm: 12,
  md: 16,
  lg: 20,
  xl: 26,
  pill: 999
} as const;

export const SPACE = {
  page: 18,
  gap: 12
} as const;

/** Sombra suave de card. Elevação sutil em vez de contorno duro. */
export const SHADOW: Record<'card' | 'raised', ViewStyle> = {
  card: Platform.select({
    ios: { shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
    android: { elevation: 3 },
    default: {}
  }) as ViewStyle,
  raised: Platform.select({
    ios: { shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 22, shadowOffset: { width: 0, height: 12 } },
    android: { elevation: 8 },
    default: {}
  }) as ViewStyle
};

export const TONES = {
  income: COLORS.green,
  expense: COLORS.coral,
  neutral: COLORS.ink
} as const;

export const PRIORITY_TONES: Record<string, { background: string; color: string }> = {
  Alta: { background: '#3A1D19', color: '#FF9B8E' },
  Média: { background: COLORS.warm, color: COLORS.warmInk },
  Baixa: { background: '#12291F', color: '#67D6A0' }
};

export const CHART = {
  income: '#56C98A',
  expense: '#FF6B5C',
  contribution: '#6BB6FF',
  grid: '#FFFFFF14',
  axis: '#8E9198'
} as const;

/** Mantidos para compatibilidade com CSVs antigos; a UI de tarefas agora e pessoal. */
export const CATEGORY_TONES: Record<string, { background: string; color: string }> = {
  Casa: { background: '#12291F', color: '#67D6A0' },
  Pessoal: { background: COLORS.sand, color: COLORS.ink }
};
