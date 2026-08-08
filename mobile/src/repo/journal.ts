import { desc, eq } from 'drizzle-orm';
import { db } from '../db/client';
import { journalEntries, JOURNAL_MOODS, type JournalEntry } from '../db/schema';
import { isValidIsoDate, nowIso } from '../lib/dates';
import { newId } from '../lib/ids';

export const journalQuery = db.select().from(journalEntries).orderBy(desc(journalEntries.date), desc(journalEntries.updatedAt));
export type JournalDraft = Pick<JournalEntry, 'id' | 'date' | 'mood' | 'title' | 'content'>;

export async function saveJournalEntry(draft: Partial<JournalDraft>): Promise<{ message: string }> {
  const content = String(draft.content ?? '').trim();
  const date = String(draft.date ?? '');
  const mood = String(draft.mood ?? 'Neutro');
  if (!content) throw new Error('Escreva algo para guardar no diário.');
  if (!isValidIsoDate(date)) throw new Error('Escolha uma data válida.');
  if (!(JOURNAL_MOODS as readonly string[]).includes(mood)) throw new Error('Humor inválido.');
  const row = { date, mood: mood as JournalEntry['mood'], title: String(draft.title ?? '').trim(), content, updatedAt: nowIso() };
  if (draft.id) { await db.update(journalEntries).set(row).where(eq(journalEntries.id, draft.id)); return { message: 'Registro atualizado.' }; }
  await db.insert(journalEntries).values({ ...row, id: newId(), createdAt: nowIso() });
  return { message: 'Registro guardado no diário.' };
}

export async function deleteJournalEntry(id: string): Promise<{ message: string }> { await db.delete(journalEntries).where(eq(journalEntries.id, id)); return { message: 'Registro removido.' }; }
