import { desc, eq } from 'drizzle-orm';
import { db } from '../db/client';
import { notes, type Note } from '../db/schema';
import { nowIso } from '../lib/dates';
import { newId } from '../lib/ids';

/** Item de checklist de uma nota. Persistido como JSON na coluna `items`. */
export type NoteItem = { id: string; text: string; done: boolean };

// Fixadas primeiro, depois as mais recentes — como um mural de recados.
export const notesQuery = db.select().from(notes).orderBy(desc(notes.pinned), desc(notes.updatedAt));

export type NoteDraft = { id: string; title: string; body: string; items: NoteItem[]; pinned: boolean };

/** Lê o JSON da coluna `items` com tolerância: nunca deixa uma linha corrompida derrubar a tela. */
export function parseNoteItems(raw: string | null | undefined): NoteItem[] {
  try {
    const value = JSON.parse(raw || '[]');
    if (!Array.isArray(value)) return [];
    return value
      .map(item => ({
        id: String(item?.id ?? ''),
        text: String(item?.text ?? ''),
        done: Boolean(item?.done)
      }))
      .filter(item => item.id !== '');
  } catch {
    return [];
  }
}

function serializeItems(items: readonly NoteItem[]): string {
  const clean = items
    .map(item => ({ id: item.id || newId(), text: item.text.trim(), done: Boolean(item.done) }))
    .filter(item => item.text !== '');
  return JSON.stringify(clean);
}

export async function saveNote(draft: Partial<NoteDraft>): Promise<{ message: string }> {
  const title = String(draft.title ?? '').trim();
  const body = String(draft.body ?? '').trim();
  const items = serializeItems(Array.isArray(draft.items) ? draft.items : []);
  const hasItems = items !== '[]';
  if (!title && !body && !hasItems) throw new Error('Escreva algo ou adicione um item à lista.');

  const now = nowIso();
  const row = { title, body, items, pinned: Boolean(draft.pinned), updatedAt: now };
  if (draft.id) {
    await db.update(notes).set(row).where(eq(notes.id, draft.id));
    return { message: 'Nota atualizada.' };
  }
  await db.insert(notes).values({ ...row, id: newId(), createdAt: now });
  return { message: 'Nota guardada.' };
}

/** Atualiza só a checklist — usado quando o item é marcado direto na lista, sem abrir a nota. */
export async function updateNoteItems(note: Note, items: readonly NoteItem[]): Promise<void> {
  await db
    .update(notes)
    .set({ items: serializeItems(items), updatedAt: nowIso() })
    .where(eq(notes.id, note.id));
}

export async function deleteNote(id: string): Promise<{ message: string }> {
  await db.delete(notes).where(eq(notes.id, id));
  return { message: 'Nota removida.' };
}
