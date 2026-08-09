import type { Entry, EntryType, Movement, Reserve } from '../db/schema';
import { addMonths, lastDateOfMonth } from '../lib/dates';
import { roundMoney, sumMoney } from '../lib/money';
import type { Period } from './period';
import { occurrencesForMonth, occurrencesForPeriod, sortOccurrences, type Occurrence } from './recurrence';

/** Porte de `getAppData`, `buildAnalytics_` e dos calculos de reserva do Apps Script. */

export const PROJECTION_MONTHS = 60;

export const DEFAULT_INCOME_CATEGORIES = [
  'Salário',
  'Freelance',
  'Benefício',
  'Venda',
  'Outros'
] as const;

export const DEFAULT_EXPENSE_CATEGORIES = [
  'Moradia',
  'Alimentação',
  'Transporte',
  'Saúde',
  'Educação',
  'Lazer',
  'Assinaturas',
  'Outros'
] as const;

export const DEFAULT_RESERVE_CATEGORIES = [
  'Emergência',
  'Viagem',
  'Veículo',
  'Casa',
  'Estudos',
  'Investimentos',
  'Outros'
] as const;

export type ReserveWithBalance = Reserve & {
  balance: number;
  progress: number;
  movements: Movement[];
};

export type CategoryTotal = { category: string; value: number };

export type ProjectionMonth = {
  month: string;
  income: number;
  expense: number;
  net: number;
  contributions: number;
  netAfterContributions: number;
  accumulated: number;
  reserveBalance: number;
};

/** O "mês típico": só o que se repete todo mês. Mostrado uma vez, em vez de 60 barras iguais. */
export type RecurringBaseline = {
  income: number;
  expense: number;
  contributions: number;
  net: number;
};

/** Um lançamento pontual (não recorrente) que cai dentro do horizonte projetado. */
export type OneOffOccurrence = {
  id: string;
  occurrenceDate: string;
  month: string;
  type: EntryType;
  description: string;
  category: string;
  value: number;
};

export type FinanceAnalytics = {
  incomeByCategory: CategoryTotal[];
  expenseByCategory: CategoryTotal[];
  projection: ProjectionMonth[];
  scheduledMonthlyContributions: number;
  recurringBaseline: RecurringBaseline;
  oneOffs: OneOffOccurrence[];
};

export type FinanceSummary = {
  income: number;
  expense: number;
  contributions: number;
  balance: number;
  saved: number;
};

export type FinanceView = {
  month: string;
  period: Period;
  summary: FinanceSummary;
  incomeEntries: Occurrence[];
  expenseEntries: Occurrence[];
  reserves: ReserveWithBalance[];
  analytics: FinanceAnalytics;
  categories: { income: string[]; expense: string[]; reserve: string[] };
};

/** Porte de `calculateReserveBalance_`: o saldo e o historico, nunca um campo editavel. */
export function reserveBalance(movements: readonly Movement[]): number {
  return roundMoney(
    movements.reduce((sum, movement) => sum + (movement.type === 'Entrada' ? movement.value : -movement.value), 0)
  );
}

export function withBalances(
  reserves: readonly Reserve[],
  allMovements: readonly Movement[]
): ReserveWithBalance[] {
  return reserves.map(reserve => {
    const movements = allMovements
      .filter(movement => movement.reserveId === reserve.id)
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));

    const balance = reserveBalance(movements);
    return {
      ...reserve,
      balance,
      progress: reserve.goal > 0 ? Math.min((balance / reserve.goal) * 100, 100) : 0,
      movements
    };
  });
}

function sumOccurrences(occurrences: readonly Occurrence[], type: Entry['type']): number {
  return sumMoney(occurrences.filter(occurrence => occurrence.type === type).map(occurrence => occurrence.value));
}

/**
 * Porte de `calculateScheduledContributionsForPeriod_`.
 *
 * O aporte programado so acontece por inteiro: se o saldo livre do mes nao comporta o
 * valor da reserva, aquele mes nao registra aporte nenhum — nunca parcial. As reservas
 * competem pelo saldo na ordem em que aparecem na lista.
 */
export function scheduledContributionsForPeriod(
  entries: readonly Entry[],
  reserves: readonly ReserveWithBalance[],
  startDate: string,
  endDate: string
): number {
  let total = 0;
  const firstMonth = startDate.slice(0, 7);
  const lastMonth = endDate.slice(0, 7);

  for (let month = firstMonth; month <= lastMonth; month = addMonths(month, 1)) {
    const monthStart = month === firstMonth ? startDate : `${month}-01`;
    const monthEnd = month === lastMonth ? endDate : lastDateOfMonth(month);
    const occurrences = entries.flatMap(entry => occurrencesForPeriod(entry, monthStart, monthEnd));

    let available = Math.max(
      sumOccurrences(occurrences, 'Receita') - sumOccurrences(occurrences, 'Despesa'),
      0
    );

    for (const reserve of reserves) {
      const contribution = available >= reserve.monthlyContribution ? reserve.monthlyContribution : 0;
      available = roundMoney(available - contribution);
      total = roundMoney(total + contribution);
    }
  }
  return total;
}

/** Porte de `sumByCategory_`. */
export function sumByCategory(occurrences: readonly Occurrence[]): CategoryTotal[] {
  const totals = new Map<string, number>();
  for (const occurrence of occurrences) {
    const category = occurrence.category || 'Sem categoria';
    totals.set(category, roundMoney((totals.get(category) ?? 0) + occurrence.value));
  }
  return [...totals.entries()]
    .map(([category, value]) => ({ category, value }))
    .sort((a, b) => b.value - a.value);
}

/**
 * O que se repete num mes tipico: soma so os lancamentos recorrentes no mes escolhido e
 * aplica a cascata de aportes sobre a sobra. E a base fixa da projecao — mostrada uma vez
 * para nao virar 60 barras iguais.
 */
export function recurringBaseline(
  entries: readonly Entry[],
  reserves: readonly ReserveWithBalance[],
  month: string
): RecurringBaseline {
  const occurrences = entries
    .filter(entry => entry.recurring)
    .flatMap(entry => occurrencesForMonth(entry, month));
  const income = sumOccurrences(occurrences, 'Receita');
  const expense = sumOccurrences(occurrences, 'Despesa');
  const net = roundMoney(income - expense);

  let available = Math.max(net, 0);
  const contributions = reserves.reduce((sum, reserve) => {
    const contribution = available >= reserve.monthlyContribution ? reserve.monthlyContribution : 0;
    available = roundMoney(available - contribution);
    return roundMoney(sum + contribution);
  }, 0);

  return { income, expense, contributions, net };
}

/** Lancamentos pontuais (nao recorrentes) do mes escolhido ate `months` meses a frente. */
export function oneOffOccurrences(
  entries: readonly Entry[],
  startMonth: string,
  months: number
): OneOffOccurrence[] {
  const lastMonth = addMonths(startMonth, Math.max(months - 1, 0));
  return entries
    .filter(entry => !entry.recurring)
    .map(entry => ({ entry, month: entry.startDate.slice(0, 7) }))
    .filter(({ month }) => month >= startMonth && month <= lastMonth)
    .map(({ entry, month }) => ({
      id: entry.id,
      occurrenceDate: entry.startDate,
      month,
      type: entry.type,
      description: entry.description,
      category: entry.category,
      value: entry.value
    }))
    .sort(
      (a, b) => a.occurrenceDate.localeCompare(b.occurrenceDate) || a.description.localeCompare(b.description)
    );
}

/** Porte de `buildAnalytics_`. Projeta `PROJECTION_MONTHS` meses inteiros a partir do mes escolhido. */
export function buildAnalytics(
  entries: readonly Entry[],
  incomeEntries: readonly Occurrence[],
  expenseEntries: readonly Occurrence[],
  selectedMonth: string,
  reserves: readonly ReserveWithBalance[]
): FinanceAnalytics {
  let accumulated = 0;
  let totalReserveBalance = reserves.reduce((sum, reserve) => sum + reserve.balance, 0);
  const projection: ProjectionMonth[] = [];

  for (let offset = 0; offset < PROJECTION_MONTHS; offset += 1) {
    const month = addMonths(selectedMonth, offset);
    const occurrences = entries.flatMap(entry => occurrencesForMonth(entry, month));
    const income = sumOccurrences(occurrences, 'Receita');
    const expense = sumOccurrences(occurrences, 'Despesa');
    const net = roundMoney(income - expense);

    let available = Math.max(net, 0);
    const contributions = reserves.reduce((sum, reserve) => {
      const contribution = available >= reserve.monthlyContribution ? reserve.monthlyContribution : 0;
      available = roundMoney(available - contribution);
      return roundMoney(sum + contribution);
    }, 0);

    const netAfterContributions = roundMoney(net - contributions);
    accumulated = roundMoney(accumulated + netAfterContributions);
    totalReserveBalance = roundMoney(totalReserveBalance + contributions);

    projection.push({
      month,
      income,
      expense,
      net,
      contributions,
      netAfterContributions,
      accumulated,
      reserveBalance: totalReserveBalance
    });
  }

  return {
    incomeByCategory: sumByCategory(incomeEntries),
    expenseByCategory: sumByCategory(expenseEntries),
    projection,
    scheduledMonthlyContributions: roundMoney(
      reserves.reduce((sum, reserve) => sum + reserve.monthlyContribution, 0)
    ),
    recurringBaseline: recurringBaseline(entries, reserves, selectedMonth),
    oneOffs: oneOffOccurrences(entries, selectedMonth, PROJECTION_MONTHS)
  };
}

/** Porte de `uniqueStrings_`: preserva a ordem, compara sem diferenciar maiuscula. */
function uniqueStrings(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const clean = String(value ?? '').trim();
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
  }
  return result;
}

export function uniqueCategories(entries: readonly Entry[], type: Entry['type']): string[] {
  const defaults = type === 'Receita' ? DEFAULT_INCOME_CATEGORIES : DEFAULT_EXPENSE_CATEGORIES;
  return uniqueStrings([
    ...defaults,
    ...entries.filter(entry => entry.type === type).map(entry => entry.category)
  ]);
}

export function uniqueReserveCategories(reserves: readonly Reserve[]): string[] {
  return uniqueStrings([...DEFAULT_RESERVE_CATEGORIES, ...reserves.map(reserve => reserve.category)]);
}

/**
 * Porte de `getAppData`: um unico view model com tudo o que a tela precisa, para a UI
 * recarregar de uma vez em vez de reconciliar pedacos depois de cada escrita.
 */
export function buildFinanceView(
  entries: readonly Entry[],
  reserves: readonly Reserve[],
  movements: readonly Movement[],
  period: Period
): FinanceView {
  const selectedMonth = period.startDate.slice(0, 7);
  const occurrences = entries
    .flatMap(entry => occurrencesForPeriod(entry, period.startDate, period.endDate))
    .sort(sortOccurrences);

  const reservesWithBalance = withBalances(reserves, movements);
  const incomeEntries = occurrences.filter(occurrence => occurrence.type === 'Receita');
  const expenseEntries = occurrences.filter(occurrence => occurrence.type === 'Despesa');

  const income = sumMoney(incomeEntries.map(entry => entry.value));
  const expense = sumMoney(expenseEntries.map(entry => entry.value));
  const contributions = scheduledContributionsForPeriod(
    entries,
    reservesWithBalance,
    period.startDate,
    period.endDate
  );
  const saved = roundMoney(reservesWithBalance.reduce((sum, reserve) => sum + reserve.balance, 0));

  return {
    month: selectedMonth,
    period,
    summary: {
      income,
      expense,
      contributions,
      balance: roundMoney(income - expense - contributions),
      saved
    },
    incomeEntries,
    expenseEntries,
    reserves: reservesWithBalance,
    analytics: buildAnalytics(entries, incomeEntries, expenseEntries, selectedMonth, reservesWithBalance),
    categories: {
      income: uniqueCategories(entries, 'Receita'),
      expense: uniqueCategories(entries, 'Despesa'),
      reserve: uniqueReserveCategories(reserves)
    }
  };
}
