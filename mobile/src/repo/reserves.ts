import { asc, desc, eq } from 'drizzle-orm';
import { db } from '../db/client';
import { movements, reserves, type Movement, type Reserve } from '../db/schema';
import { reserveBalance } from '../domain/finance';
import { validateMovement, validateReserve, type MovementDraft, type ReserveDraft } from '../domain/validation';
import { nowIso } from '../lib/dates';
import { newId } from '../lib/ids';

/** Porte de `saveReserve`, `deleteReserve`, `saveReserveMovement` e `deleteReserveMovement`. */

export const reservesQuery = db.select().from(reserves).orderBy(asc(reserves.name));
export const movementsQuery = db.select().from(movements).orderBy(desc(movements.date));

export async function listReserves(): Promise<Reserve[]> {
  return db.select().from(reserves).orderBy(asc(reserves.name));
}

export async function listMovements(): Promise<Movement[]> {
  return db.select().from(movements).orderBy(desc(movements.date));
}

export async function saveReserve(draft: ReserveDraft): Promise<{ message: string }> {
  const reserve = validateReserve(draft);
  const now = nowIso();
  const isNew = !reserve.id;

  const row = {
    name: reserve.name,
    category: reserve.category,
    goal: reserve.goal,
    monthlyContribution: reserve.monthlyContribution,
    updatedAt: now
  };

  if (!isNew) {
    const existing = await db.select().from(reserves).where(eq(reserves.id, reserve.id)).limit(1);
    if (!existing.length) throw new Error('Reserva não encontrada para edição.');
    await db.update(reserves).set(row).where(eq(reserves.id, reserve.id));
    return { message: 'Reserva salva com sucesso.' };
  }

  const id = newId();
  // A reserva e o saldo inicial entram juntos: uma reserva sem o aporte de abertura
  // mostraria saldo zero e o usuario lancaria o valor duas vezes.
  //
  // O callback e sincrono e cada statement termina em `.run()`. O driver expo-sqlite do
  // Drizzle e do tipo 'sync': um callback `async` devolveria uma Promise pendente, o
  // COMMIT sairia na hora e as escritas cairiam fora da transacao.
  db.transaction(tx => {
    tx.insert(reserves).values({ ...row, id, createdAt: now }).run();
    if (reserve.initialBalance > 0) {
      tx.insert(movements)
        .values({
          id: newId(),
          reserveId: id,
          date: reserve.initialDate,
          type: 'Entrada',
          value: reserve.initialBalance,
          notes: 'Saldo inicial',
          createdAt: now
        })
        .run();
    }
  });

  return { message: 'Reserva salva com sucesso.' };
}

export async function deleteReserve(id: string): Promise<{ message: string }> {
  const existing = await db.select().from(reserves).where(eq(reserves.id, id)).limit(1);
  if (!existing.length) throw new Error('Reserva não encontrada.');

  db.transaction(tx => {
    tx.delete(movements).where(eq(movements.reserveId, id)).run();
    tx.delete(reserves).where(eq(reserves.id, id)).run();
  });

  return { message: 'Reserva e suas movimentações foram excluídas.' };
}

export async function saveMovement(draft: MovementDraft): Promise<{ message: string }> {
  const movement = validateMovement(draft);

  const reserve = await db.select().from(reserves).where(eq(reserves.id, movement.reserveId)).limit(1);
  if (!reserve.length) throw new Error('Reserva não encontrada.');

  if (movement.type === 'Saída') {
    const current = await db.select().from(movements).where(eq(movements.reserveId, movement.reserveId));
    if (movement.value > reserveBalance(current)) {
      throw new Error('A retirada não pode ser maior que o saldo atual da reserva.');
    }
  }

  await db.insert(movements).values({
    id: newId(),
    reserveId: movement.reserveId,
    date: movement.date,
    type: movement.type,
    value: movement.value,
    notes: movement.notes,
    createdAt: nowIso()
  });

  return {
    message: movement.type === 'Entrada' ? 'Valor adicionado à reserva.' : 'Valor retirado da reserva.'
  };
}

export async function deleteMovement(id: string): Promise<{ message: string }> {
  const existing = await db.select().from(movements).where(eq(movements.id, id)).limit(1);
  if (!existing.length) throw new Error('Movimentação não encontrada.');
  await db.delete(movements).where(eq(movements.id, id));
  return { message: 'Movimentação excluída.' };
}
