import { Platform, type ViewStyle } from 'react-native';

/**
 * Identidade "BankApp": clara, violeta e em gradiente (baseada no wireframe em
 * `banking-app-interface-concept/`). Fundo lavanda bem claro, cartões brancos muito
 * arredondados com sombra suave, e o violeta em gradiente como marca — nos botões, no
 * cartão de saldo e nos destaques. A tinta é um índigo escuro, para ler sobre branco.
 *
 * Os nomes dos tokens são os mesmos de antes (leaf/pine/sun/…), então cada tela troca de
 * cara só por usar o token: `leaf` agora é o violeta da marca e `pine` é o branco que fica
 * por cima dele.
 */
export const COLORS = {
  // Superfícies
  paper: '#F4F3FB', // fundo do app (lavanda quase branco)
  card: '#FFFFFF', // cartão branco elevado
  surface: '#FFFFFF',
  sand: '#F0EEFB', // inputs, chips e blocos aninhados (lavanda clara)
  warm: '#EEE9FF', // faixa violeta clara (coluna "em andamento")
  warmInk: '#6D50E4',

  // Tinta e traços
  ink: '#241C4E', // índigo escuro
  muted: '#8C89A9',
  line: 'rgba(36,28,78,0.08)',
  lineStrong: 'rgba(36,28,78,0.16)',

  // Marca (violeta) e tinta clara para usar sobre ela
  leaf: '#7857F2',
  amber: '#7857F2',
  sun: '#7857F2', // fallback sólido do cartão de saldo (o gradiente vem de GRADIENTS)
  sunSoft: '#EDE8FF',
  sunInk: '#FFFFFF', // texto/ícone sobre o violeta
  amberInk: '#FFFFFF',
  mint: '#B0A3FB',
  pine: '#FFFFFF', // "claro primário": ícones/texto sobre o violeta

  // Semânticos de dinheiro — escurecidos o bastante para ler como texto sobre branco
  income: '#0E9F6E',
  green: '#0E9F6E',
  coral: '#E5484D',
  coralSoft: '#B4232A',
  blue: '#4571E6', // guardado / reservas
  sky: '#4571E6'
} as const;

/**
 * Gradientes da marca. O violeta em degradê é a assinatura do wireframe — botões, cartão
 * de saldo, FAB e faixas de topo. `LinearGradient` recebe estes pares.
 */
export const GRADIENTS = {
  brand: ['#8B7BF6', '#6C4CE0'],
  hero: ['#8E7BF6', '#6D50E4'],
  soft: ['#B0A3FB', '#8B7BF6']
} as const;

/** Fonte de sistema (SF no iOS, Roboto no Android). Respeita todos os pesos sem custo de carregamento. */
export const DISPLAY = Platform.OS === 'ios' ? 'System' : 'sans-serif';

/** Escala de raio. O conceito usa cantos bem arredondados; cartões grandes ficam macios. */
export const RADIUS = {
  sm: 12,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999
} as const;

export const SPACE = {
  page: 18,
  gap: 12
} as const;

/** Ripple do Android por superfície. Claro sobre o violeta; violeta suave sobre o branco. */
export const RIPPLE = {
  onAmber: 'rgba(255,255,255,0.22)',
  onDark: 'rgba(120,87,242,0.12)'
} as const;

/** Sombra de card no tema claro: violeta difusa, fazendo o cartão flutuar sobre o fundo. */
export const SHADOW: Record<'card' | 'raised' | 'fab', ViewStyle> = {
  card: Platform.select({
    ios: { shadowColor: '#6C4CE0', shadowOpacity: 0.12, shadowRadius: 24, shadowOffset: { width: 0, height: 14 } },
    android: { elevation: 4 },
    default: {}
  }) as ViewStyle,
  raised: Platform.select({
    ios: { shadowColor: '#6C4CE0', shadowOpacity: 0.28, shadowRadius: 30, shadowOffset: { width: 0, height: 18 } },
    android: { elevation: 10 },
    default: {}
  }) as ViewStyle,
  fab: Platform.select({
    ios: { shadowColor: '#6C4CE0', shadowOpacity: 0.4, shadowRadius: 16, shadowOffset: { width: 0, height: 10 } },
    android: { elevation: 10 },
    default: {}
  }) as ViewStyle
};

export const TONES = {
  income: COLORS.green,
  expense: COLORS.coral,
  neutral: COLORS.ink
} as const;

export const PRIORITY_TONES: Record<string, { background: string; color: string }> = {
  Alta: { background: '#FDE6EA', color: '#D84A63' },
  Média: { background: COLORS.warm, color: COLORS.warmInk },
  Baixa: { background: '#DFF6EE', color: '#129E78' }
};

export const CHART = {
  income: '#0E9F6E',
  expense: '#E5484D',
  contribution: '#4571E6',
  grid: 'rgba(36,28,78,0.08)',
  axis: '#8C89A9'
} as const;

/** Mantidos para compatibilidade com CSVs antigos; a UI de tarefas agora e pessoal. */
export const CATEGORY_TONES: Record<string, { background: string; color: string }> = {
  Casa: { background: '#DFF6EE', color: '#129E78' },
  Pessoal: { background: COLORS.sand, color: COLORS.ink }
};
