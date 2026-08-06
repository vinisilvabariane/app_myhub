import { addMonths, currentMonth, isValidIsoDate, isValidMonth, lastDateOfMonth } from '../lib/dates';

/** Porte de `normalizePeriod_`. Os intervalos prontos usam o mes escolhido como inicio. */

export const RANGE_MONTHS = [1, 3, 6, 12] as const;
export type RangeMonths = (typeof RANGE_MONTHS)[number];

export type PeriodMode = 'month' | 'range' | 'custom';

/**
 * Um unico formato solto, como no Apps Script: a funcao le o que existe e cai no mes
 * corrente quando algo esta ausente ou invalido, em vez de exigir um objeto exato.
 */
export type PeriodInput =
  | string
  | null
  | undefined
  | {
    mode?: PeriodMode;
    month?: string;
    months?: number;
    startDate?: string;
    endDate?: string;
  };

export type Period =
  | { mode: 'month'; month: string; startDate: string; endDate: string; label: string }
  | { mode: 'range'; month: string; months: RangeMonths; startDate: string; endDate: string; label: string }
  | { mode: 'custom'; month: string; startDate: string; endDate: string; label: string };

function monthPeriod(month: string): Period {
  return {
    mode: 'month',
    month,
    startDate: `${month}-01`,
    endDate: lastDateOfMonth(month),
    label: month
  };
}

export function normalizePeriod(period: PeriodInput): Period {
  // Mantem compatibilidade com a chamada antiga, que enviava apenas "AAAA-MM".
  if (typeof period === 'string') {
    return monthPeriod(isValidMonth(period) ? period : currentMonth());
  }

  const value: Exclude<PeriodInput, string | null | undefined> = period ?? {};
  const month = isValidMonth(value.month) ? (value.month as string) : currentMonth();

  if (value.mode === 'range') {
    const requested = Number(value.months);
    const months: RangeMonths = (RANGE_MONTHS as readonly number[]).includes(requested)
      ? (requested as RangeMonths)
      : 1;
    const lastMonth = addMonths(month, months - 1);
    return {
      mode: 'range',
      month,
      months,
      startDate: `${month}-01`,
      endDate: lastDateOfMonth(lastMonth),
      label: `${month} / ${months} ${months === 1 ? 'mês' : 'meses'}`
    };
  }

  if (value.mode === 'custom') {
    const startDate = String(value.startDate ?? '').trim();
    const endDate = String(value.endDate ?? '').trim();
    if (isValidIsoDate(startDate) && isValidIsoDate(endDate) && startDate <= endDate) {
      return {
        mode: 'custom',
        month,
        startDate,
        endDate,
        label: `${startDate} a ${endDate}`
      };
    }
  }

  return monthPeriod(month);
}
