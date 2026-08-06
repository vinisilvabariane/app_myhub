import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import type { Task } from '../db/schema';
import {
  buildTaskSections,
  buildTaskSummary,
  isPersonalTask,
  sortTasks,
  type TaskSection,
  type TaskSummary,
  type TaskView
} from '../domain/tasks';
import { tasksQuery } from '../repo/tasks';

export function useTasksView(
  view: TaskView,
  search: string
): { tasks: Task[]; sections: TaskSection[]; summary: TaskSummary; ready: boolean } {
  const result = useLiveQuery(tasksQuery);
  const tasks = useMemo(
    () => [...(result.data ?? [])].filter(isPersonalTask).sort(sortTasks),
    [result.data]
  );
  const sections = useMemo(() => buildTaskSections(tasks, view, search), [tasks, view, search]);
  const summary = useMemo(() => buildTaskSummary(tasks), [tasks]);

  return { tasks, sections, summary, ready: result.updatedAt !== undefined || result.data !== undefined };
}
