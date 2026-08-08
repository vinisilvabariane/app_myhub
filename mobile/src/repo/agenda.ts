import { asc, eq } from 'drizzle-orm';
import { db } from '../db/client';
import { agendaEvents, AGENDA_CATEGORIES, AGENDA_RECURRENCES, type AgendaEvent } from '../db/schema';
import { isValidIsoDate, nowIso } from '../lib/dates';
import { newId } from '../lib/ids';

export const agendaQuery = db
  .select()
  .from(agendaEvents)
  .orderBy(asc(agendaEvents.date), asc(agendaEvents.time));

export type AgendaDraft = Pick<AgendaEvent, 'id' | 'title' | 'date' | 'time' | 'category' | 'notes' | 'recurrence'>;

function validate(draft: Partial<AgendaDraft>): AgendaDraft {
  const title = String(draft.title ?? '').trim();
  const date = String(draft.date ?? '').trim();
  const time = String(draft.time ?? '').trim();
  const category = String(draft.category ?? 'Pessoal');
  const recurrence = String(draft.recurrence ?? 'Não repete');
  if (!title) throw new Error('Informe o compromisso.');
  if (!isValidIsoDate(date)) throw new Error('Escolha uma data válida.');
  if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('Use o horário no formato HH:MM.');
  if (!(AGENDA_CATEGORIES as readonly string[]).includes(category)) throw new Error('Categoria inválida.');
  if (!(AGENDA_RECURRENCES as readonly string[]).includes(recurrence)) throw new Error('Repetição inválida.');
  return { id: String(draft.id ?? ''), title, date, time, category: category as AgendaEvent['category'], notes: String(draft.notes ?? '').trim(), recurrence: recurrence as AgendaEvent['recurrence'] };
}

export async function saveAgendaEvent(draft: Partial<AgendaDraft>): Promise<{ message: string }> {
  const event = validate(draft);
  const now = nowIso();
  const row = { title: event.title, date: event.date, time: event.time, category: event.category, notes: event.notes, recurrence: event.recurrence, updatedAt: now };
  if (event.id) {
    await db.update(agendaEvents).set(row).where(eq(agendaEvents.id, event.id));
    return { message: 'Compromisso atualizado.' };
  }
  await db.insert(agendaEvents).values({ ...row, id: newId(), createdAt: now });
  return { message: 'Compromisso criado.' };
}

export async function deleteAgendaEvent(id: string): Promise<{ message: string }> {
  await db.delete(agendaEvents).where(eq(agendaEvents.id, id));
  return { message: 'Compromisso removido.' };
}
