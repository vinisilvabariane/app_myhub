import {
  TASK_PRIORITIES,
  TASK_RECURRENCES,
  TASK_STATUSES,
  type Task,
  type TaskPriority,
  type TaskRecurrence,
  type TaskStatus
} from '../db/schema';
import { addDays, isValidIsoDate, toIsoDate, todayIso } from '../lib/dates';

export const SELF_ASSIGNEE = 'Eu';

export const TASK_VIEWS = ['agenda', 'history'] as const;
export type TaskView = (typeof TASK_VIEWS)[number];

export type TaskSummary = {
  open: number;
  inProgress: number;
  overdue: number;
  dueToday: number;
  completed: number;
};

export type TaskDraft = {
  id?: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string | null;
  recurrence: TaskRecurrence;
};

export type ValidTask = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  category: 'Pessoal';
  assignee: typeof SELF_ASSIGNEE;
  recurrence: TaskRecurrence;
};

export type TaskSection = {
  key: 'overdue' | 'today' | 'upcoming' | 'unscheduled' | 'completed-today' | 'completed-week' | 'completed-old';
  title: string;
  data: Task[];
};

export type KanbanColumn = {
  key: 'todo' | 'doing' | 'done';
  title: string;
  hint: string;
  status: TaskStatus;
  data: Task[];
};

function clean(value: unknown): string {
  return String(value ?? '').trim();
}

function includes<T extends string>(list: readonly T[], value: string): value is T {
  return (list as readonly string[]).includes(value);
}

/** Toda tarefa criada nesta versao pertence ao dono do aparelho. */
export function validateTask(draft: Partial<TaskDraft>): ValidTask {
  const title = clean(draft.title);
  const dueDate = clean(draft.dueDate);
  const status = clean(draft.status);
  const priority = clean(draft.priority);
  const recurrence = clean(draft.recurrence);

  if (!title) throw new Error('Dê um nome para a tarefa.');
  if (!includes(TASK_STATUSES, status)) throw new Error('Status inválido.');
  if (!includes(TASK_PRIORITIES, priority)) throw new Error('Prioridade inválida.');
  if (!includes(TASK_RECURRENCES, recurrence)) throw new Error('Repetição inválida.');
  if (dueDate && !isValidIsoDate(dueDate)) throw new Error('Escolha uma data válida.');

  return {
    id: clean(draft.id),
    title,
    description: clean(draft.description),
    status,
    priority,
    dueDate: dueDate || null,
    category: 'Pessoal',
    assignee: SELF_ASSIGNEE,
    recurrence
  };
}

export function isOpen(task: Task): boolean {
  return task.status !== 'Concluída';
}

/** Inclui tarefas pessoais antigas mesmo quando vieram da planilha sem responsavel. */
export function isPersonalTask(task: Task): boolean {
  return task.assignee === SELF_ASSIGNEE || task.category === 'Pessoal';
}

const PRIORITY_ORDER: Record<TaskPriority, number> = { Alta: 0, Média: 1, Baixa: 2 };

export function sortTasks(a: Task, b: Task): number {
  return (
    (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99') ||
    PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
    a.createdAt.localeCompare(b.createdAt)
  );
}

export function buildTaskSummary(tasks: readonly Task[], today = todayIso()): TaskSummary {
  const personal = tasks.filter(isPersonalTask);
  const open = personal.filter(isOpen);
  return {
    open: open.length,
    inProgress: open.filter(task => task.status === 'Em andamento').length,
    overdue: open.filter(task => !!task.dueDate && task.dueDate < today).length,
    dueToday: open.filter(task => task.dueDate === today).length,
    completed: personal.filter(task => !isOpen(task)).length
  };
}

/** Colunas do quadro. Concluídas ficam por último e usam a conclusão mais recente primeiro. */
export function buildKanbanColumns(tasks: readonly Task[], search = ''): KanbanColumn[] {
  const personal = tasks.filter(task => isPersonalTask(task) && matchesSearch(task, search));
  const done = personal
    .filter(task => task.status === 'Concluída')
    .sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''));

  return [
    {
      key: 'todo',
      title: 'A fazer',
      hint: 'O que ainda não começou',
      status: 'Pendente',
      data: personal.filter(task => task.status === 'Pendente').sort(sortTasks)
    },
    {
      key: 'doing',
      title: 'Em andamento',
      hint: 'Seu foco agora',
      status: 'Em andamento',
      data: personal.filter(task => task.status === 'Em andamento').sort(sortTasks)
    },
    {
      key: 'done',
      title: 'Concluídas',
      hint: 'As mais recentes',
      status: 'Concluída',
      data: done
    }
  ];
}

function matchesSearch(task: Task, search: string): boolean {
  const query = search.trim().toLocaleLowerCase('pt-BR');
  if (!query) return true;
  return `${task.title} ${task.description}`.toLocaleLowerCase('pt-BR').includes(query);
}

function completionDay(task: Task): string {
  if (!task.completedAt) return '';
  const date = new Date(task.completedAt);
  return Number.isNaN(date.getTime()) ? task.completedAt.slice(0, 10) : toIsoDate(date);
}

export function buildTaskSections(
  tasks: readonly Task[],
  view: TaskView,
  search = '',
  today = todayIso()
): TaskSection[] {
  const personal = tasks.filter(task => isPersonalTask(task) && matchesSearch(task, search));

  if (view === 'history') {
    const completed = personal
      .filter(task => !isOpen(task))
      .sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''));
    const weekStart = addDays(today, -6);

    return compactSections([
      {
        key: 'completed-today',
        title: 'Concluídas hoje',
        data: completed.filter(task => completionDay(task) === today)
      },
      {
        key: 'completed-week',
        title: 'Últimos 7 dias',
        data: completed.filter(task => {
          const day = completionDay(task);
          return day && day < today && day >= weekStart;
        })
      },
      {
        key: 'completed-old',
        title: 'Mais antigas',
        data: completed.filter(task => !completionDay(task) || completionDay(task) < weekStart)
      }
    ]);
  }

  const open = personal.filter(isOpen).sort(sortTasks);
  return compactSections([
    {
      key: 'overdue',
      title: 'Atrasadas',
      data: open.filter(task => !!task.dueDate && task.dueDate < today)
    },
    { key: 'today', title: 'Hoje', data: open.filter(task => task.dueDate === today) },
    {
      key: 'upcoming',
      title: 'Próximas',
      data: open.filter(task => !!task.dueDate && task.dueDate > today)
    },
    { key: 'unscheduled', title: 'Sem data', data: open.filter(task => !task.dueDate) }
  ]);
}

function compactSections(sections: TaskSection[]): TaskSection[] {
  return sections.filter(section => section.data.length > 0);
}

export function isOverdue(task: Task, today = todayIso()): boolean {
  return isOpen(task) && !!task.dueDate && task.dueDate < today;
}
