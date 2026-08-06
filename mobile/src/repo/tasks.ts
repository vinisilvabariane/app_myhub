import { asc, eq, or } from 'drizzle-orm';
import { db, getExpoDatabase } from '../db/client';
import { people, tasks, type Person, type Task, type TaskStatus } from '../db/schema';
import { SELF_ASSIGNEE, validateTask, type TaskDraft } from '../domain/tasks';
import { validatePersonName } from '../domain/validation';
import { nowIso } from '../lib/dates';
import { newId } from '../lib/ids';
import { TASK_STATUSES } from '../db/schema';

/** Porte de `saveTask`, `setTaskStatus`, `deleteTask` e `savePerson`. */

export const tasksQuery = db
  .select()
  .from(tasks)
  .where(or(eq(tasks.assignee, SELF_ASSIGNEE), eq(tasks.category, 'Pessoal')))
  .orderBy(asc(tasks.dueDate));
export const peopleQuery = db.select().from(people).orderBy(asc(people.name));

export async function listTasks(): Promise<Task[]> {
  return db.select().from(tasks);
}

export async function listPeople(): Promise<Person[]> {
  return db.select().from(people).where(eq(people.active, true)).orderBy(asc(people.name));
}

export async function saveTask(draft: Partial<TaskDraft>): Promise<{ message: string }> {
  const task = validateTask(draft);
  const now = nowIso();

  const row = {
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate,
    category: task.category,
    assignee: task.assignee,
    recurrence: task.recurrence
  };

  if (task.id) {
    const existing = await db.select().from(tasks).where(eq(tasks.id, task.id)).limit(1);
    if (!existing.length) {
      throw new Error('Tarefa não encontrada. Atualize a página e tente novamente.');
    }
    // `completedAt` segue o status: conclui uma vez e guarda a data; reabrir limpa.
    const completedAt =
      task.status === 'Concluída' ? existing[0].completedAt ?? now : null;
    await db.update(tasks).set({ ...row, completedAt }).where(eq(tasks.id, task.id));
    return { message: 'Tarefa atualizada.' };
  }

  await db.insert(tasks).values({
    ...row,
    id: newId(),
    createdAt: now,
    completedAt: task.status === 'Concluída' ? now : null
  });

  return { message: 'Tarefa atribuída.' };
}

export async function setTaskStatus(id: string, status: TaskStatus): Promise<{ message: string }> {
  if (!(TASK_STATUSES as readonly string[]).includes(status)) throw new Error('Status inválido.');

  const existing = await db.select().from(tasks).where(eq(tasks.id, id)).limit(1);
  if (!existing.length) throw new Error('Tarefa não encontrada.');

  await db
    .update(tasks)
    .set({ status, completedAt: status === 'Concluída' ? nowIso() : null })
    .where(eq(tasks.id, id));

  const message = status === 'Concluída'
    ? 'Tarefa concluída.'
    : status === 'Em andamento'
      ? 'Tarefa em andamento.'
      : 'Tarefa movida para A fazer.';
  return { message };
}

export async function deleteTask(id: string): Promise<{ message: string }> {
  const existing = await db.select().from(tasks).where(eq(tasks.id, id)).limit(1);
  if (!existing.length) throw new Error('Tarefa não encontrada.');
  await db.delete(tasks).where(eq(tasks.id, id));
  return { message: 'Tarefa removida.' };
}

export async function savePerson(name: unknown): Promise<{ message: string }> {
  const clean = validatePersonName(name);
  const existing = await db.select().from(people);
  if (existing.some(person => person.name.toLowerCase() === clean.toLowerCase())) {
    throw new Error('Esta pessoa já está na divisão.');
  }

  await db.insert(people).values({
    id: newId(),
    name: clean,
    color: '#52796f',
    active: true,
    createdAt: nowIso()
  });

  return { message: `${clean} entrou na divisão da casa.` };
}

export async function deletePerson(id: string): Promise<{ message: string }> {
  const existing = await db.select().from(people).where(eq(people.id, id)).limit(1);
  if (!existing.length) throw new Error('Pessoa não encontrada.');
  if (existing[0].name === SELF_ASSIGNEE) throw new Error('Você não pode se remover da divisão.');

  // Tarefas da casa ficariam sem dono; devolve ao pote de "sem responsável".
  // Callback sincrono com `.run()`: o driver expo-sqlite e 'sync' e um `async` aqui
  // comitaria antes das escritas.
  db.transaction(tx => {
    tx.update(tasks).set({ assignee: '' }).where(eq(tasks.assignee, existing[0].name)).run();
    tx.delete(people).where(eq(people.id, id)).run();
  });

  return { message: 'Pessoa removida da divisão.' };
}

/** Substitui o seed de `getPeopleSheet_`, que criava "Eu" na primeira execucao. */
export async function ensureSelfPerson(): Promise<void> {
  // Faz parte da inicializacao e precisa permanecer totalmente assincrono no web.
  // Escritas posteriores continuam passando pelo Drizzle e pelas validacoes acima.
  const database = await getExpoDatabase();
  const existing = await database.getFirstAsync<{ id: string }>('SELECT id FROM people LIMIT 1');
  if (existing) return;
  await database.runAsync(
    'INSERT INTO people (id, name, color, active, created_at) VALUES (?, ?, ?, ?, ?)',
    newId(),
    SELF_ASSIGNEE,
    '#31655d',
    true,
    nowIso()
  );
}
