import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import { buildFinanceView, type FinanceView } from '../domain/finance';
import type { Period } from '../domain/period';
import { entriesQuery } from '../repo/entries';
import { movementsQuery, reservesQuery } from '../repo/reserves';

/**
 * O view model inteiro de `getAppData` recalculado a partir de tres live queries.
 * `useLiveQuery` reobserva as tabelas depois de cada escrita, entao a tela nunca
 * precisa recarregar na mao — e o que o `loadData()` das telas web fazia.
 */
export function useFinanceView(period: Period): { view: FinanceView; ready: boolean } {
  const entries = useLiveQuery(entriesQuery);
  const reserves = useLiveQuery(reservesQuery);
  const movements = useLiveQuery(movementsQuery);

  const view = useMemo(
    () => buildFinanceView(entries.data ?? [], reserves.data ?? [], movements.data ?? [], period),
    [entries.data, reserves.data, movements.data, period]
  );

  return {
    view,
    ready: entries.data !== undefined && reserves.data !== undefined && movements.data !== undefined
  };
}
