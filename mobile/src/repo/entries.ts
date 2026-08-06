import { asc, eq } from 'drizzle-orm';
import { db } from '../db/client';
import { entries, type Entry } from '../db/schema';
import { validateEntry, type EntryDraft } from '../domain/validation';
import { nowIso, serializeWeekdays } from '../lib/dates';
import { newId } from '../lib/ids';

/** Porte de `saveEntry` e `deleteEntry`. */

export const entriesQuery = db.select().from(entries).orderBy(asc(entries.startDate));

export async function listEntries(): Promise<Entry[]> {
  return db.select().from(entries).orderBy(asc(entries.startDate));
}

export async function saveEntry(draft: EntryDraft): Promise<{ message: string }> {
  const entry = validateEntry(draft);
  const now = nowIso();

  const row = {
    type: entry.type,
    description: entry.description,
    category: entry.category,
    value: entry.value,
    startDate: entry.startDate,
    recurring: entry.recurring,
    endDate: entry.endDate,
    notes: entry.notes,
    recurrenceFrequency: entry.recurrenceFrequency,
    weekdays: serializeWeekdays(entry.weekdays),
    updatedAt: now
  };

  if (entry.id) {
    const existing = await db.select().from(entries).where(eq(entries.id, entry.id)).limit(1);
    if (!existing.length) throw new Error('Lançamento não encontrado para edição.');
    await db.update(entries).set(row).where(eq(entries.id, entry.id));
  } else {
    await db.insert(entries).values({ ...row, id: newId(), createdAt: now });
  }

  return {
    message: entry.type === 'Receita' ? 'Ganho salvo com sucesso.' : 'Despesa salva com sucesso.'
  };
}

export async function deleteEntry(id: string): Promise<{ message: string }> {
  const existing = await db.select().from(entries).where(eq(entries.id, id)).limit(1);
  if (!existing.length) throw new Error('Lançamento não encontrado.');
  await db.delete(entries).where(eq(entries.id, id));
  return { message: 'Lançamento excluído.' };
}
