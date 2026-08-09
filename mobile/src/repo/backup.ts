import { db } from '../db/client';
import {
  agendaEvents,
  entries,
  movements,
  notes,
  people,
  reserves,
  reviews,
  tasks,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TASK_RECURRENCES,
  TASK_STATUSES,
  type TaskCategory,
  type TaskPriority,
  type TaskRecurrence,
  type TaskStatus
} from '../db/schema';
import {
  hasColumns,
  parseCsv,
  rowReader,
  toCsv,
  type CsvTable
} from '../lib/csv';
import {
  isValidIsoDate,
  nowIso,
  parseFlexibleDate,
  parseWeekdays,
  serializeWeekdays,
  toBoolean
} from '../lib/dates';
import { newId } from '../lib/ids';
import { parseMoney } from '../lib/money';

/**
 * Importa e exporta os CSV das planilhas usadas pelos apps Apps Script em `apps/`.
 *
 * A importacao preserva o `ID` da planilha e faz upsert: reimportar o mesmo arquivo
 * nao duplica nada, e as movimentacoes reencontram a reserva pelo mesmo ID. Linhas
 * invalidas sao contadas como ignoradas em vez de derrubar o lote inteiro.
 */

export type SheetKind = 'entries' | 'legacyEntries' | 'reserves' | 'movements' | 'tasks' | 'people';

export const SHEET_LABELS: Record<SheetKind, string> = {
  entries: 'Lançamentos',
  legacyEntries: 'Lançamentos (formato antigo)',
  reserves: 'Reservas',
  movements: 'Movimentações de reserva',
  tasks: 'Tarefas',
  people: 'Pessoas da casa'
};

export type ImportResult = { kind: SheetKind; imported: number; skipped: number };

export function detectSheet(header: readonly string[]): SheetKind | null {
  if (hasColumns(header, 'ReservaID')) return 'movements';
  if (hasColumns(header, 'Meta') || hasColumns(header, 'AporteMensal')) return 'reserves';
  if (hasColumns(header, 'Cor', 'Ativo')) return 'people';
  if (hasColumns(header, 'Prioridade') || hasColumns(header, 'Titulo')) return 'tasks';
  if (hasColumns(header, 'DataInicio')) return 'entries';
  if (hasColumns(header, 'Data') && hasColumns(header, 'Valor')) return 'legacyEntries';
  return null;
}

function pick<T extends string>(list: readonly T[], value: string, fallback: T): T {
  return (list as readonly string[]).includes(value) ? (value as T) : fallback;
}

async function importEntries(table: CsvTable, legacy: boolean): Promise<ImportResult> {
  const now = nowIso();
  let imported = 0;
  let skipped = 0;

  for (const row of table.rows) {
    const get = rowReader(table.header, row);
    const startDate = parseFlexibleDate(legacy ? get('Data') : get('DataInicio'));
    const description = get('Descricao');
    const value = parseMoney(get('Valor'));

    if (!isValidIsoDate(startDate) || !description || !(value > 0)) {
      skipped += 1;
      continue;
    }

    const recurring = legacy ? false : toBoolean(get('Recorrente'));
    const endDate = recurring ? parseFlexibleDate(get('DataFim')) : '';
    const frequency = recurring && get('FrequenciaRecorrencia') === 'Semanal' ? 'Semanal' : 'Mensal';
    const weekdays = frequency === 'Semanal' ? parseWeekdays(get('DiasSemana')) : [];

    const record = {
      id: get('ID') || newId(),
      type: get('Tipo') === 'Receita' ? ('Receita' as const) : ('Despesa' as const),
      description,
      category: get('Categoria') || 'Sem categoria',
      value,
      startDate,
      recurring,
      endDate: endDate || null,
      notes: get('Observacao'),
      recurrenceFrequency: frequency as 'Mensal' | 'Semanal',
      weekdays: serializeWeekdays(weekdays),
      createdAt: parseFlexibleDate(get('CriadoEm')) || now,
      updatedAt: now
    };

    await db
      .insert(entries)
      .values(record)
      .onConflictDoUpdate({ target: entries.id, set: { ...record, id: undefined } });
    imported += 1;
  }

  return { kind: legacy ? 'legacyEntries' : 'entries', imported, skipped };
}

async function importReserves(table: CsvTable): Promise<ImportResult> {
  const now = nowIso();
  let imported = 0;
  let skipped = 0;

  for (const row of table.rows) {
    const get = rowReader(table.header, row);
    const name = get('Nome');
    if (!name) {
      skipped += 1;
      continue;
    }

    const record = {
      id: get('ID') || newId(),
      name,
      category: get('Categoria') || 'Outros',
      goal: Math.max(parseMoney(get('Meta')) || 0, 0),
      monthlyContribution: Math.max(parseMoney(get('AporteMensal')) || 0, 0),
      createdAt: parseFlexibleDate(get('CriadoEm')) || now,
      updatedAt: now
    };

    await db
      .insert(reserves)
      .values(record)
      .onConflictDoUpdate({ target: reserves.id, set: { ...record, id: undefined } });
    imported += 1;
  }

  return { kind: 'reserves', imported, skipped };
}

async function importMovements(table: CsvTable): Promise<ImportResult> {
  const now = nowIso();
  const known = new Set((await db.select({ id: reserves.id }).from(reserves)).map(row => row.id));
  let imported = 0;
  let skipped = 0;

  for (const row of table.rows) {
    const get = rowReader(table.header, row);
    const reserveId = get('ReservaID');
    const date = parseFlexibleDate(get('Data'));
    const value = parseMoney(get('Valor'));

    // Sem a reserva correspondente a linha viraria saldo orfao: importe as Reservas primeiro.
    if (!known.has(reserveId) || !isValidIsoDate(date) || !(value > 0)) {
      skipped += 1;
      continue;
    }

    const record = {
      id: get('ID') || newId(),
      reserveId,
      date,
      type: get('Tipo') === 'Saída' ? ('Saída' as const) : ('Entrada' as const),
      value,
      notes: get('Observacao'),
      createdAt: parseFlexibleDate(get('CriadoEm')) || now
    };

    await db
      .insert(movements)
      .values(record)
      .onConflictDoUpdate({ target: movements.id, set: { ...record, id: undefined } });
    imported += 1;
  }

  return { kind: 'movements', imported, skipped };
}

async function importTasks(table: CsvTable): Promise<ImportResult> {
  const now = nowIso();
  let imported = 0;
  let skipped = 0;

  for (const row of table.rows) {
    const get = rowReader(table.header, row);
    const title = get('Titulo', 'Título');
    if (!title) {
      skipped += 1;
      continue;
    }

    const category = pick<TaskCategory>(TASK_CATEGORIES, get('Categoria'), 'Pessoal');
    const status = pick<TaskStatus>(TASK_STATUSES, get('Status'), 'Pendente');
    const dueDate = parseFlexibleDate(get('Prazo'));
    const completedAt = parseFlexibleDate(get('ConcluidoEm', 'Concluído em'));

    const record = {
      id: get('ID') || newId(),
      title,
      description: get('Descricao', 'Descrição'),
      status,
      priority: pick<TaskPriority>(TASK_PRIORITIES, get('Prioridade'), 'Média'),
      dueDate: dueDate || null,
      category,
      // Mesma regra do servidor: tarefa pessoal e sempre sua.
      assignee: category === 'Pessoal' ? 'Eu' : get('Responsavel', 'Responsável'),
      recurrence: pick<TaskRecurrence>(TASK_RECURRENCES, get('Repeticao', 'Repetição'), 'Não repete'),
      createdAt: parseFlexibleDate(get('CriadoEm', 'Criado em')) || now,
      completedAt: status === 'Concluída' ? completedAt || now : null
    };

    await db
      .insert(tasks)
      .values(record)
      .onConflictDoUpdate({ target: tasks.id, set: { ...record, id: undefined } });
    imported += 1;
  }

  return { kind: 'tasks', imported, skipped };
}

async function importPeople(table: CsvTable): Promise<ImportResult> {
  const now = nowIso();
  let imported = 0;
  let skipped = 0;

  for (const row of table.rows) {
    const get = rowReader(table.header, row);
    const name = get('Nome');
    if (!name) {
      skipped += 1;
      continue;
    }

    const record = {
      id: get('ID') || newId(),
      name,
      color: get('Cor') || '#52796f',
      active: get('Ativo') ? get('Ativo') !== 'Não' : true,
      createdAt: parseFlexibleDate(get('CriadoEm', 'Criado em')) || now
    };

    await db
      .insert(people)
      .values(record)
      .onConflictDoUpdate({ target: people.id, set: { ...record, id: undefined } });
    imported += 1;
  }

  return { kind: 'people', imported, skipped };
}

export async function importSheetCsv(text: string): Promise<ImportResult> {
  const table = parseCsv(text);
  if (!table.header.length) throw new Error('O arquivo está vazio ou não tem cabeçalho.');

  const kind = detectSheet(table.header);
  if (!kind) {
    throw new Error(
      'Não reconheci esse CSV. Exporte uma aba das planilhas (Lançamentos, Reservas, Movimentações, Tarefas ou Pessoas).'
    );
  }

  switch (kind) {
    case 'entries':
      return importEntries(table, false);
    case 'legacyEntries':
      return importEntries(table, true);
    case 'reserves':
      return importReserves(table);
    case 'movements':
      return importMovements(table);
    case 'tasks':
      return importTasks(table);
    case 'people':
      return importPeople(table);
  }
}

/** Exporta no mesmo cabecalho da planilha, para o arquivo voltar para o Sheets sem ajuste. */
export async function exportEntriesCsv(): Promise<string> {
  const rows = await db.select().from(entries);
  return toCsv(
    [
      'ID',
      'Tipo',
      'Descricao',
      'Categoria',
      'Valor',
      'DataInicio',
      'Recorrente',
      'DataFim',
      'Observacao',
      'CriadoEm',
      'AtualizadoEm',
      'FrequenciaRecorrencia',
      'DiasSemana'
    ],
    rows.map(row => [
      row.id,
      row.type,
      row.description,
      row.category,
      row.value,
      row.startDate,
      row.recurring ? 'Sim' : 'Não',
      row.endDate ?? '',
      row.notes,
      row.createdAt,
      row.updatedAt,
      row.recurrenceFrequency,
      row.weekdays
    ])
  );
}

export async function exportReservesCsv(): Promise<string> {
  const rows = await db.select().from(reserves);
  return toCsv(
    ['ID', 'Nome', 'Categoria', 'Meta', 'CriadoEm', 'AtualizadoEm', 'AporteMensal'],
    rows.map(row => [
      row.id,
      row.name,
      row.category,
      row.goal,
      row.createdAt,
      row.updatedAt,
      row.monthlyContribution
    ])
  );
}

export async function exportMovementsCsv(): Promise<string> {
  const rows = await db.select().from(movements);
  return toCsv(
    ['ID', 'ReservaID', 'Data', 'Tipo', 'Valor', 'Observacao', 'CriadoEm'],
    rows.map(row => [row.id, row.reserveId, row.date, row.type, row.value, row.notes, row.createdAt])
  );
}

export async function exportTasksCsv(): Promise<string> {
  const rows = await db.select().from(tasks);
  return toCsv(
    [
      'ID',
      'Titulo',
      'Descricao',
      'Status',
      'Prioridade',
      'Prazo',
      'CriadoEm',
      'ConcluidoEm',
      'Categoria',
      'Responsavel',
      'Repeticao'
    ],
    rows.map(row => [
      row.id,
      row.title,
      row.description,
      row.status,
      row.priority,
      row.dueDate ?? '',
      row.createdAt,
      row.completedAt ?? '',
      row.category,
      row.assignee,
      row.recurrence
    ])
  );
}

export async function exportPeopleCsv(): Promise<string> {
  const rows = await db.select().from(people);
  return toCsv(
    ['ID', 'Nome', 'Cor', 'Ativo', 'CriadoEm'],
    rows.map(row => [row.id, row.name, row.color, row.active ? 'Sim' : 'Não', row.createdAt])
  );
}

/**
 * Backup completo do app em um unico CSV.
 *
 * Em vez de um arquivo por aba, uma linha por registro: a coluna `Tabela` diz de qual
 * modulo ele e e `Dados` guarda a linha inteira como JSON. Isso captura TODOS os campos
 * de TODOS os modulos (inclusive agenda, notas e resenhas) sem uma coluna por campo, e
 * volta identico na restauracao — o objetivo de "um arquivo, o app inteiro".
 *
 * A ordem importa: `reserves` antes de `movements` para a chave estrangeira fechar na
 * restauracao.
 */
const BACKUP_TABLES = [
  ['entries', entries],
  ['reserves', reserves],
  ['movements', movements],
  ['tasks', tasks],
  ['people', people],
  ['agendaEvents', agendaEvents],
  ['notes', notes],
  ['reviews', reviews]
] as const;

const BACKUP_LABELS: Record<string, string> = {
  entries: 'Lançamentos',
  reserves: 'Reservas',
  movements: 'Movimentações',
  tasks: 'Tarefas',
  people: 'Pessoas',
  agendaEvents: 'Agenda',
  notes: 'Notas',
  reviews: 'Resenhas'
};

export async function exportFullBackupCsv(): Promise<string> {
  const rows: unknown[][] = [];
  for (const [key, table] of BACKUP_TABLES) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- tabela genérica, uma coluna JSON por linha
    const records = (await db.select().from(table as any)) as Record<string, unknown>[];
    for (const record of records) rows.push([key, JSON.stringify(record)]);
  }
  return toCsv(['Tabela', 'Dados'], rows);
}

export type FullBackupResult = { imported: number; skipped: number; tables: number };

export async function importFullBackupCsv(text: string): Promise<FullBackupResult> {
  const table = parseCsv(text);
  if (!hasColumns(table.header, 'Tabela', 'Dados')) {
    throw new Error('Este CSV não é um backup completo do app.');
  }

  // Agrupa por modulo primeiro para inserir na ordem certa (reservas antes de movimentacoes),
  // independentemente da ordem das linhas no arquivo.
  const byTable = new Map<string, Record<string, unknown>[]>();
  let skipped = 0;
  for (const row of table.rows) {
    const get = rowReader(table.header, row);
    const key = get('Tabela');
    const json = get('Dados');
    if (!BACKUP_LABELS[key] || !json) {
      skipped += 1;
      continue;
    }
    try {
      const record = JSON.parse(json) as Record<string, unknown>;
      if (!record || typeof record !== 'object' || !record.id) {
        skipped += 1;
        continue;
      }
      const list = byTable.get(key) ?? [];
      list.push(record);
      byTable.set(key, list);
    } catch {
      skipped += 1;
    }
  }

  let imported = 0;
  const usedTables = new Set<string>();
  for (const [key, target] of BACKUP_TABLES) {
    for (const record of byTable.get(key) ?? []) {
      // Upsert genérico por ID: a tabela varia por linha, então o tipo exato não dá para amarrar.
      const insert = db.insert(target as never).values(record as never);
      await insert.onConflictDoUpdate({
        target: (target as unknown as { id: never }).id,
        set: { ...record, id: undefined } as never
      });
      imported += 1;
      usedTables.add(key);
    }
  }

  return { imported, skipped, tables: usedTables.size };
}

/** Ponto único de importação: reconhece o backup completo e cai no import de planilha antiga. */
export async function importCsv(text: string): Promise<{ message: string }> {
  const table = parseCsv(text);
  if (!table.header.length) throw new Error('O arquivo está vazio ou não tem cabeçalho.');

  if (hasColumns(table.header, 'Tabela', 'Dados')) {
    const result = await importFullBackupCsv(text);
    const skipped = result.skipped ? `, ${result.skipped} ignorado(s)` : '';
    return { message: `Backup restaurado: ${result.imported} registro(s) em ${result.tables} módulo(s)${skipped}.` };
  }

  const result = await importSheetCsv(text);
  const skipped = result.skipped ? ` · ${result.skipped} ignorada(s)` : '';
  return { message: `${SHEET_LABELS[result.kind]}: ${result.imported} importada(s)${skipped}.` };
}
