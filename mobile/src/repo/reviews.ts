import { desc, eq } from 'drizzle-orm';
import { db } from '../db/client';
import { REVIEW_KINDS, reviews, type Review } from '../db/schema';
import { nowIso } from '../lib/dates';
import { newId } from '../lib/ids';

export const reviewsQuery = db.select().from(reviews).orderBy(desc(reviews.updatedAt));

export type ReviewDraft = Pick<Review, 'id' | 'kind' | 'title' | 'description' | 'rating' | 'summary'>;

/** Mantém a nota entre 0 e 10 mesmo se o formulário mandar algo fora da faixa. */
function clampRating(value: unknown): number {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.min(Math.max(number, 0), 10);
}

export async function saveReview(draft: Partial<ReviewDraft>): Promise<{ message: string }> {
  const title = String(draft.title ?? '').trim();
  const kind = String(draft.kind ?? 'Filme');
  if (!title) throw new Error('Informe o título.');
  if (!(REVIEW_KINDS as readonly string[]).includes(kind)) throw new Error('Tipo inválido.');

  const now = nowIso();
  const row = {
    kind: kind as Review['kind'],
    title,
    description: String(draft.description ?? '').trim(),
    rating: clampRating(draft.rating),
    summary: String(draft.summary ?? '').trim(),
    updatedAt: now
  };
  if (draft.id) {
    await db.update(reviews).set(row).where(eq(reviews.id, draft.id));
    return { message: 'Avaliação atualizada.' };
  }
  await db.insert(reviews).values({ ...row, id: newId(), createdAt: now });
  return { message: 'Avaliação guardada.' };
}

export async function deleteReview(id: string): Promise<{ message: string }> {
  await db.delete(reviews).where(eq(reviews.id, id));
  return { message: 'Avaliação removida.' };
}
