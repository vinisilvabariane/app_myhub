import { index, integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/**
 * Portado das abas do Google Sheets usadas pelos apps Apps Script em `apps/`.
 *
 * Valores monetarios ficam em REAL, como na planilha, e passam por `roundMoney`
 * depois de cada operacao — mesma regra do `roundMoney_` original. Isso mantem a
 * logica portada verificavelmente igual a do Apps Script e o CSV redondo.
 *
 * Datas sao textos ISO. Datas-somente usam `YYYY-MM-DD` e nunca viram Date no
 * caminho de persistencia, para o fuso do aparelho nao deslocar o dia.
 */

export const ENTRY_TYPES = ['Receita', 'Despesa'] as const;
export const RECURRENCE_FREQUENCIES = ['Mensal', 'Semanal'] as const;
export const MOVEMENT_TYPES = ['Entrada', 'Saída'] as const;
export const TASK_STATUSES = ['Pendente', 'Em andamento', 'Concluída'] as const;
export const TASK_PRIORITIES = ['Alta', 'Média', 'Baixa'] as const;
export const TASK_CATEGORIES = ['Pessoal', 'Casa'] as const;
export const TASK_RECURRENCES = ['Não repete', 'Semanal', 'Mensal'] as const;
export const AGENDA_CATEGORIES = ['Pessoal', 'Trabalho', 'Saúde', 'Casa', 'Outro'] as const;
export const AGENDA_RECURRENCES = ['Não repete', 'Semanal', 'Mensal'] as const;
export const REVIEW_KINDS = ['Filme', 'Livro'] as const;

export type EntryType = (typeof ENTRY_TYPES)[number];
export type RecurrenceFrequency = (typeof RECURRENCE_FREQUENCIES)[number];
export type MovementType = (typeof MOVEMENT_TYPES)[number];
export type TaskStatus = (typeof TASK_STATUSES)[number];
export type TaskPriority = (typeof TASK_PRIORITIES)[number];
export type TaskCategory = (typeof TASK_CATEGORIES)[number];
export type TaskRecurrence = (typeof TASK_RECURRENCES)[number];
export type AgendaCategory = (typeof AGENDA_CATEGORIES)[number];
export type AgendaRecurrence = (typeof AGENDA_RECURRENCES)[number];
export type ReviewKind = (typeof REVIEW_KINDS)[number];

/** Aba `Financeiro_Lancamentos`. */
export const entries = sqliteTable(
  'entries',
  {
    id: text('id').primaryKey(),
    type: text('type').$type<EntryType>().notNull(),
    description: text('description').notNull(),
    category: text('category').notNull().default('Sem categoria'),
    value: real('value').notNull(),
    startDate: text('start_date').notNull(),
    recurring: integer('recurring', { mode: 'boolean' }).notNull().default(false),
    endDate: text('end_date'),
    notes: text('notes').notNull().default(''),
    recurrenceFrequency: text('recurrence_frequency')
      .$type<RecurrenceFrequency>()
      .notNull()
      .default('Mensal'),
    /** Dias da semana como CSV de 0-6, igual a coluna `DiasSemana` da planilha. */
    weekdays: text('weekdays').notNull().default(''),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull()
  },
  table => [
    index('entries_start_date_idx').on(table.startDate),
    index('entries_type_idx').on(table.type)
  ]
);

/** Aba `Financeiro_Reservas`. */
export const reserves = sqliteTable('reserves', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category').notNull().default('Outros'),
  goal: real('goal').notNull().default(0),
  monthlyContribution: real('monthly_contribution').notNull().default(0),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull()
});

/** Aba `Financeiro_Movimentacoes`. */
export const movements = sqliteTable(
  'movements',
  {
    id: text('id').primaryKey(),
    reserveId: text('reserve_id')
      .notNull()
      .references(() => reserves.id, { onDelete: 'cascade' }),
    date: text('date').notNull(),
    type: text('type').$type<MovementType>().notNull(),
    value: real('value').notNull(),
    notes: text('notes').notNull().default(''),
    createdAt: text('created_at').notNull()
  },
  table => [index('movements_reserve_idx').on(table.reserveId)]
);

/** Aba `Tarefas`. */
export const tasks = sqliteTable(
  'tasks',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    status: text('status').$type<TaskStatus>().notNull().default('Pendente'),
    priority: text('priority').$type<TaskPriority>().notNull().default('Média'),
    dueDate: text('due_date'),
    category: text('category').$type<TaskCategory>().notNull().default('Pessoal'),
    assignee: text('assignee').notNull().default(''),
    recurrence: text('recurrence').$type<TaskRecurrence>().notNull().default('Não repete'),
    createdAt: text('created_at').notNull(),
    completedAt: text('completed_at')
  },
  table => [index('tasks_status_idx').on(table.status), index('tasks_due_date_idx').on(table.dueDate)]
);

/** Compromissos pessoais da Agenda. Horário vazio significa evento de dia inteiro. */
export const agendaEvents = sqliteTable(
  'agenda_events',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    date: text('date').notNull(),
    time: text('time').notNull().default(''),
    category: text('category').$type<AgendaCategory>().notNull().default('Pessoal'),
    notes: text('notes').notNull().default(''),
    recurrence: text('recurrence').$type<AgendaRecurrence>().notNull().default('Não repete'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull()
  },
  table => [index('agenda_events_date_idx').on(table.date)]
);

/**
 * Bloco de notas: cada nota é um texto livre e/ou uma lista marcável (estilo lista de
 * mercado). Os itens da checklist ficam como JSON em `items` — ver `NoteItem` em
 * `repo/notes.ts` — porque a quantidade varia por nota e não vale uma tabela filha.
 */
export const notes = sqliteTable(
  'notes',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull().default(''),
    body: text('body').notNull().default(''),
    /** `[{ id, text, done }]` serializado. String vazia/`[]` = nota sem checklist. */
    items: text('items').notNull().default('[]'),
    pinned: integer('pinned', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull()
  },
  table => [index('notes_updated_idx').on(table.updatedAt)]
);

/** Avaliações de filmes e livros: nota de 0 a 10, descrição e resumo. */
export const reviews = sqliteTable(
  'reviews',
  {
    id: text('id').primaryKey(),
    kind: text('kind').$type<ReviewKind>().notNull().default('Filme'),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    rating: real('rating').notNull().default(0),
    summary: text('summary').notNull().default(''),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull()
  },
  table => [index('reviews_kind_idx').on(table.kind)]
);

/** Aba `Pessoas`. */
export const people = sqliteTable('people', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  color: text('color').notNull().default('#52796f'),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull()
});

export type Entry = typeof entries.$inferSelect;
export type NewEntry = typeof entries.$inferInsert;
export type Reserve = typeof reserves.$inferSelect;
export type NewReserve = typeof reserves.$inferInsert;
export type Movement = typeof movements.$inferSelect;
export type NewMovement = typeof movements.$inferInsert;
export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
export type AgendaEvent = typeof agendaEvents.$inferSelect;
export type NewAgendaEvent = typeof agendaEvents.$inferInsert;
export type Note = typeof notes.$inferSelect;
export type NewNote = typeof notes.$inferInsert;
export type Review = typeof reviews.$inferSelect;
export type NewReview = typeof reviews.$inferInsert;
export type Person = typeof people.$inferSelect;
export type NewPerson = typeof people.$inferInsert;
