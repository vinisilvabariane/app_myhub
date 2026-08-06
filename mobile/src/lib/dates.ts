/**
 * Datas-somente sao strings `YYYY-MM-DD` do inicio ao fim. Quando um `Date` e
 * inevitavel (calculo de dia da semana, ultimo dia do mes) ele e ancorado ao meio-dia
 * local, exatamente como `parseIsoDate_` fazia no Apps Script, para nenhum fuso
 * empurrar a data para o dia anterior.
 */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_MONTH = /^\d{4}-\d{2}$/;

const monthDayFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short'
});
const monthLabelFormatter = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  year: 'numeric'
});

export function parseIsoDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0);
}

export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayIso(): string {
  return toIsoDate(new Date());
}

export function currentMonth(): string {
  return todayIso().slice(0, 7);
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function addDays(value: string, offset: number): string {
  const date = parseIsoDate(value);
  date.setDate(date.getDate() + offset);
  return toIsoDate(date);
}

// Devolvem `boolean`, nao um type predicate: usados sobre valores que ja sao `string`,
// um predicate estreitaria o ramo `else` para `never`.
export function isValidIsoDate(value: unknown): boolean {
  const text = String(value ?? '');
  if (!ISO_DATE.test(text)) return false;
  return toIsoDate(parseIsoDate(text)) === text;
}

export function isValidMonth(value: unknown): boolean {
  const text = String(value ?? '');
  if (!ISO_MONTH.test(text)) return false;
  const month = Number(text.split('-')[1]);
  return month >= 1 && month <= 12;
}

/**
 * As planilhas formatam as colunas de data como `dd/MM/yyyy`, entao o CSV exportado
 * pelo Sheets traz o valor exibido, nao o ISO. Aceita as duas formas e devolve ISO,
 * ou string vazia quando nao da para ler.
 */
export function parseFlexibleDate(value: unknown): string {
  const text = String(value ?? '').trim();
  if (!text) return '';
  if (isValidIsoDate(text)) return text;

  const brazilian = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (brazilian) {
    const [, day, month, year] = brazilian;
    const iso = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    return isValidIsoDate(iso) ? iso : '';
  }

  // `2026-08-05T12:00:00` e afins: corta na parte da data e valida.
  const isoPrefix = text.slice(0, 10);
  return isValidIsoDate(isoPrefix) ? isoPrefix : '';
}

/** Porte de `toBoolean_`. */
export function toBoolean(value: unknown): boolean {
  if (value === true) return true;
  const text = String(value ?? '').toLowerCase();
  return text === 'true' || text === 'sim' || text === '1';
}

/** Porte de `addMonths_`: soma meses a um `YYYY-MM` sem estourar para o mes seguinte. */
export function addMonths(month: string, offset: number): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const date = new Date(year, monthNumber - 1 + offset, 1, 12, 0, 0);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

/** Porte de `getLastDateOfMonth_`. */
export function lastDateOfMonth(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const lastDay = new Date(year, monthNumber, 0).getDate();
  return `${month}-${String(lastDay).padStart(2, '0')}`;
}

export function daysInMonth(month: string): number {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(year, monthNumber, 0).getDate();
}

/** Porte de `getWeekdayFromIso_`: 0 = domingo. */
export function weekdayFromIso(value: string): number {
  return parseIsoDate(value).getDay();
}

/**
 * Porte de `parseWeekdays_`: normaliza, remove duplicata e ordena.
 *
 * Corrige um defeito do original: `''.split(',')` da `['']`, e `Number('')` e 0, que
 * passa pelo filtro de 0-6. Uma lista vazia virava `[0]` — domingo — e derrubava o
 * fallback "sem marcacao usa o dia da semana da data inicial", que nunca rodava.
 * Descartar os itens em branco antes de converter resolve.
 */
export function parseWeekdays(value: unknown): number[] {
  const values = Array.isArray(value) ? value : String(value ?? '').split(',');
  return values
    .filter(item => String(item).trim() !== '')
    .map(item => Number(item))
    .filter(item => Number.isInteger(item) && item >= 0 && item <= 6)
    .filter((item, index, array) => array.indexOf(item) === index)
    .sort((a, b) => a - b);
}

export function serializeWeekdays(weekdays: readonly number[]): string {
  return weekdays.join(',');
}

export const WEEKDAY_LABELS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] as const;

export function formatShortDate(value: string | null | undefined): string {
  if (!value || !isValidIsoDate(value)) return 'sem prazo';
  return monthDayFormatter.format(parseIsoDate(value));
}

export function formatLongDate(value: string | null | undefined): string {
  if (!value || !isValidIsoDate(value)) return '—';
  return parseIsoDate(value).toLocaleDateString('pt-BR');
}

export function formatMonthLabel(month: string): string {
  if (!isValidMonth(month)) return month;
  return monthLabelFormatter.format(parseIsoDate(`${month}-01`));
}

export function formatRelativeDate(value: string | null | undefined, today = todayIso()): string {
  if (!value || !isValidIsoDate(value)) return 'Sem data';
  if (value === today) return 'Hoje';
  if (value === addDays(today, 1)) return 'Amanhã';
  if (value === addDays(today, -1)) return 'Ontem';
  return formatShortDate(value);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return 'Data não registrada';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return formatLongDate(value.slice(0, 10));
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}
