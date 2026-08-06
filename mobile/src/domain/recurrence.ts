import { addMonths, daysInMonth, parseWeekdays, weekdayFromIso } from '../lib/dates';
import type { Entry } from '../db/schema';

/**
 * Porte de `getOccurrencesForMonth_` e `getOccurrencesForPeriod_`.
 *
 * Regras preservadas do Apps Script:
 * - lancamento nao recorrente aparece somente no mes da data inicial;
 * - recorrente mensal cai no mesmo dia do mes, limitado ao ultimo dia quando o mes
 *   e mais curto (dia 31 vira 28/29/30);
 * - recorrente semanal cai em cada dia da semana marcado; sem marcacao usa o dia da
 *   semana da data inicial;
 * - `endDate` vazio significa recorrencia sem fim.
 */

export type Occurrence = Entry & { occurrenceDate: string };

export function occurrencesForMonth(entry: Entry, month: string): Occurrence[] {
  const startMonth = entry.startDate.slice(0, 7);
  const endDate = entry.endDate ?? '';

  if (!entry.recurring) {
    return startMonth === month ? [{ ...entry, occurrenceDate: entry.startDate }] : [];
  }
  if (month < startMonth || (endDate && month > endDate.slice(0, 7))) {
    return [];
  }

  if (entry.recurrenceFrequency !== 'Semanal') {
    const preferredDay = Number(entry.startDate.slice(8, 10));
    const lastDay = daysInMonth(month);
    const occurrenceDate = `${month}-${String(Math.min(preferredDay, lastDay)).padStart(2, '0')}`;
    return occurrenceDate >= entry.startDate && (!endDate || occurrenceDate <= endDate)
      ? [{ ...entry, occurrenceDate }]
      : [];
  }

  const parsed = parseWeekdays(entry.weekdays);
  const weekdays = parsed.length ? parsed : [weekdayFromIso(entry.startDate)];
  const lastDay = daysInMonth(month);
  const occurrences: Occurrence[] = [];

  for (let day = 1; day <= lastDay; day += 1) {
    const occurrenceDate = `${month}-${String(day).padStart(2, '0')}`;
    if (occurrenceDate < entry.startDate || (endDate && occurrenceDate > endDate)) continue;
    if (weekdays.includes(weekdayFromIso(occurrenceDate))) {
      occurrences.push({ ...entry, occurrenceDate });
    }
  }
  return occurrences;
}

export function occurrencesForPeriod(entry: Entry, startDate: string, endDate: string): Occurrence[] {
  const firstMonth = startDate.slice(0, 7);
  const lastMonth = endDate.slice(0, 7);
  const occurrences: Occurrence[] = [];

  for (let month = firstMonth; month <= lastMonth; month = addMonths(month, 1)) {
    for (const occurrence of occurrencesForMonth(entry, month)) {
      if (occurrence.occurrenceDate >= startDate && occurrence.occurrenceDate <= endDate) {
        occurrences.push(occurrence);
      }
    }
  }
  return occurrences;
}

export function expandEntries(entries: readonly Entry[], startDate: string, endDate: string): Occurrence[] {
  return entries.flatMap(entry => occurrencesForPeriod(entry, startDate, endDate));
}

/** Porte de `sortEntries_`. */
export function sortOccurrences(a: Occurrence, b: Occurrence): number {
  return a.occurrenceDate.localeCompare(b.occurrenceDate) || a.description.localeCompare(b.description);
}
