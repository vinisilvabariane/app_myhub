import {
  ENTRY_TYPES,
  MOVEMENT_TYPES,
  RECURRENCE_FREQUENCIES,
  type EntryType,
  type MovementType,
  type RecurrenceFrequency
} from '../db/schema';
import { isValidIsoDate, parseWeekdays, todayIso } from '../lib/dates';
import { parseMoney } from '../lib/money';

/**
 * Porte de `validateEntry_`, `validateReserve_` e `validateMovement_`.
 *
 * A validacao vive aqui, nao no banco: o SQLite e persistencia. Toda entrada da UI
 * passa por estas funcoes antes de virar SQL, e as mensagens de erro sao as mesmas
 * do Apps Script porque a tela mostra `error.message` direto.
 */

function clean(value: unknown): string {
  return String(value ?? '').trim();
}

function includes<T extends string>(list: readonly T[], value: string): value is T {
  return (list as readonly string[]).includes(value);
}

function optionalMoney(value: unknown): number {
  if (value === '' || value === null || value === undefined) return 0;
  return parseMoney(value);
}

export type EntryDraft = {
  id?: string;
  type: EntryType | string;
  description?: string;
  category?: string;
  value?: unknown;
  startDate?: string;
  recurring?: boolean;
  endDate?: string | null;
  recurrenceFrequency?: RecurrenceFrequency | string;
  weekdays?: readonly number[] | string;
  notes?: string;
};

export type ValidEntry = {
  id: string;
  type: EntryType;
  description: string;
  category: string;
  value: number;
  startDate: string;
  recurring: boolean;
  endDate: string | null;
  recurrenceFrequency: RecurrenceFrequency;
  weekdays: number[];
  notes: string;
};

export function validateEntry(draft: EntryDraft): ValidEntry {
  const type = clean(draft.type);
  const description = clean(draft.description);
  const category = clean(draft.category) || 'Sem categoria';
  const value = parseMoney(draft.value);
  const startDate = clean(draft.startDate);
  const recurring = draft.recurring === true;
  const endDate = recurring ? clean(draft.endDate) : '';
  const recurrenceFrequency = recurring ? clean(draft.recurrenceFrequency) || 'Mensal' : 'Mensal';
  const weekdays =
    recurring && recurrenceFrequency === 'Semanal' ? parseWeekdays(draft.weekdays) : [];

  if (!includes(ENTRY_TYPES, type)) throw new Error('Tipo de lançamento inválido.');
  if (!description) throw new Error('Informe uma descrição.');
  if (!(value > 0)) throw new Error('Informe um valor maior que zero.');
  if (!isValidIsoDate(startDate)) throw new Error('Informe uma data válida.');
  if (endDate && !isValidIsoDate(endDate)) throw new Error('A data final é inválida.');
  if (endDate && endDate < startDate) {
    throw new Error('A data final não pode ser anterior à data inicial.');
  }
  if (!includes(RECURRENCE_FREQUENCIES, recurrenceFrequency)) {
    throw new Error('Frequência de recorrência inválida.');
  }
  if (recurring && recurrenceFrequency === 'Semanal' && !weekdays.length) {
    throw new Error('Selecione ao menos um dia da semana.');
  }

  return {
    id: clean(draft.id),
    type,
    description,
    category,
    value,
    startDate,
    recurring,
    endDate: endDate || null,
    recurrenceFrequency,
    weekdays,
    notes: clean(draft.notes)
  };
}

export type ReserveDraft = {
  id?: string;
  name?: string;
  category?: string;
  goal?: unknown;
  initialBalance?: unknown;
  initialDate?: string;
  monthlyContribution?: unknown;
};

export type ValidReserve = {
  id: string;
  name: string;
  category: string;
  goal: number;
  initialBalance: number;
  initialDate: string;
  monthlyContribution: number;
};

export function validateReserve(draft: ReserveDraft): ValidReserve {
  const name = clean(draft.name);
  const category = clean(draft.category) || 'Outros';
  const goal = optionalMoney(draft.goal);
  const initialBalance = optionalMoney(draft.initialBalance);
  const initialDate = clean(draft.initialDate) || todayIso();
  const monthlyContribution = optionalMoney(draft.monthlyContribution);

  if (!name) throw new Error('Informe o nome da reserva.');
  if (goal < 0) throw new Error('A meta não pode ser negativa.');
  if (initialBalance < 0) throw new Error('O saldo inicial não pode ser negativo.');
  if (monthlyContribution < 0) throw new Error('O aporte mensal não pode ser negativo.');
  if (!isValidIsoDate(initialDate)) throw new Error('A data do saldo inicial é inválida.');

  return { id: clean(draft.id), name, category, goal, initialBalance, initialDate, monthlyContribution };
}

export type MovementDraft = {
  reserveId?: string;
  type?: MovementType | string;
  value?: unknown;
  date?: string;
  notes?: string;
};

export type ValidMovement = {
  reserveId: string;
  type: MovementType;
  value: number;
  date: string;
  notes: string;
};

export function validateMovement(draft: MovementDraft): ValidMovement {
  const reserveId = clean(draft.reserveId);
  const type = clean(draft.type);
  const value = parseMoney(draft.value);
  const date = clean(draft.date);

  if (!reserveId) throw new Error('Selecione uma reserva.');
  if (!includes(MOVEMENT_TYPES, type)) throw new Error('Tipo de movimentação inválido.');
  if (!(value > 0)) throw new Error('Informe um valor maior que zero.');
  if (!isValidIsoDate(date)) throw new Error('Informe uma data válida.');

  return { reserveId, type, value, date, notes: clean(draft.notes) };
}

export function validatePersonName(value: unknown): string {
  const name = clean(value);
  if (!name) throw new Error('Informe o nome da pessoa.');
  return name;
}
