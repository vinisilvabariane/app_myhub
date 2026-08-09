import type { AgendaEvent } from '../db/schema';
import { daysInMonth, weekdayFromIso } from '../lib/dates';

/**
 * Expansão de compromissos recorrentes da Agenda.
 *
 * O evento guarda uma única `date` (a âncora) mais o campo `recurrence`. A tela, porém,
 * precisa saber TODOS os dias em que ele acontece para pintar os pontos do calendário e
 * listar o dia selecionado — senão o "toda quarta" aparece só na primeira quarta.
 *
 * Regras (espelham a recorrência dos lançamentos em `domain/recurrence.ts`):
 * - `Não repete`: só no próprio dia;
 * - `Semanal`: no mesmo dia da semana da âncora, toda semana, a partir dela;
 * - `Mensal`: no mesmo dia do mês da âncora, todo mês, limitado ao último dia quando o
 *   mês é mais curto (dia 31 vira 28/29/30);
 * - nunca antes da âncora, e sem data de término (recorrência aberta).
 */

export type AgendaOccurrence = AgendaEvent & { occurrenceDate: string };

export function agendaOccurrencesForMonth(event: AgendaEvent, month: string): string[] {
  const anchorMonth = event.date.slice(0, 7);

  if (event.recurrence === 'Não repete') {
    return anchorMonth === month ? [event.date] : [];
  }
  if (month < anchorMonth) return [];

  if (event.recurrence === 'Mensal') {
    const anchorDay = Number(event.date.slice(8, 10));
    const day = Math.min(anchorDay, daysInMonth(month));
    const occurrenceDate = `${month}-${String(day).padStart(2, '0')}`;
    return occurrenceDate >= event.date ? [occurrenceDate] : [];
  }

  // Semanal: todo dia do mês cujo dia da semana bate com o da âncora, a partir dela.
  const anchorWeekday = weekdayFromIso(event.date);
  const lastDay = daysInMonth(month);
  const occurrences: string[] = [];
  for (let day = 1; day <= lastDay; day += 1) {
    const occurrenceDate = `${month}-${String(day).padStart(2, '0')}`;
    if (occurrenceDate < event.date) continue;
    if (weekdayFromIso(occurrenceDate) === anchorWeekday) occurrences.push(occurrenceDate);
  }
  return occurrences;
}

/** Mapa `data -> compromissos`, já expandidos, para o mês visível. Ordena por horário. */
export function agendaEventsByDate(
  events: readonly AgendaEvent[],
  month: string
): Map<string, AgendaOccurrence[]> {
  const grouped = new Map<string, AgendaOccurrence[]>();
  for (const event of events) {
    for (const occurrenceDate of agendaOccurrencesForMonth(event, month)) {
      const list = grouped.get(occurrenceDate) ?? [];
      list.push({ ...event, occurrenceDate });
      grouped.set(occurrenceDate, list);
    }
  }
  for (const list of grouped.values()) {
    list.sort((a, b) => a.time.localeCompare(b.time) || a.title.localeCompare(b.title));
  }
  return grouped;
}
