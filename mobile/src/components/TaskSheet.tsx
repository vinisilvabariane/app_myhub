import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Task, TaskPriority, TaskRecurrence, TaskStatus } from '../db/schema';
import { useAction } from '../hooks/useAction';
import { addDays, todayIso } from '../lib/dates';
import { saveTask } from '../repo/tasks';
import { COLORS, RADIUS } from '../theme';
import { DateField } from './DateField';
import { EditorSheet, Field, Segment } from './ui';

type FormState = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
  recurrence: TaskRecurrence;
};

function emptyForm(): FormState {
  return {
    id: '',
    title: '',
    description: '',
    status: 'Pendente',
    priority: 'Média',
    dueDate: todayIso(),
    recurrence: 'Não repete'
  };
}

function fromTask(task: Task): FormState {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate ?? '',
    recurrence: task.recurrence
  };
}

export function TaskSheet({
  visible,
  task,
  onClose,
  onDelete
}: {
  visible: boolean;
  task: Task | null;
  onClose: () => void;
  onDelete?: (task: Task) => void;
}) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const { run, running } = useAction();

  useEffect(() => {
    if (visible) setForm(task ? fromTask(task) : emptyForm());
  }, [visible, task]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm(current => ({ ...current, [key]: value }));

  return (
    <EditorSheet
      visible={visible}
      title={task ? 'Editar tarefa' : 'Nova tarefa'}
      onClose={onClose}
      onSave={() => run(() => saveTask(form), onClose)}
      saving={running}
      saveLabel={task ? 'Salvar alterações' : 'Criar tarefa'}
    >
      <Field
        label="Tarefa"
        value={form.title}
        onChangeText={value => set('title', value)}
        placeholder="O que você quer concluir?"
        maxLength={120}
        autoFocus={!task}
      />

      <Segment
        label="Etapa do quadro"
        options={[
          { value: 'Pendente' as TaskStatus, label: 'A fazer' },
          { value: 'Em andamento' as TaskStatus, label: 'Fazendo' },
          { value: 'Concluída' as TaskStatus, label: 'Concluída' }
        ]}
        value={form.status}
        onChange={value => set('status', value)}
        columns
      />

      <View style={local.quickBlock}>
        <Text style={local.quickLabel}>QUANDO</Text>
        <View style={local.quickDates}>
          <QuickDate label="Hoje" value={todayIso()} selected={form.dueDate} onPress={value => set('dueDate', value)} />
          <QuickDate label="Amanhã" value={addDays(todayIso(), 1)} selected={form.dueDate} onPress={value => set('dueDate', value)} />
          <QuickDate label="Em 7 dias" value={addDays(todayIso(), 7)} selected={form.dueDate} onPress={value => set('dueDate', value)} />
          <QuickDate label="Sem data" value="" selected={form.dueDate} onPress={value => set('dueDate', value)} />
        </View>
      </View>

      <DateField
        label="Escolher outra data"
        value={form.dueDate || null}
        onChange={value => set('dueDate', value)}
        clearable
        placeholder="Sem data"
      />

      <Segment
        label="Prioridade"
        options={[
          { value: 'Alta' as TaskPriority, label: 'Alta' },
          { value: 'Média' as TaskPriority, label: 'Média' },
          { value: 'Baixa' as TaskPriority, label: 'Baixa' }
        ]}
        value={form.priority}
        onChange={value => set('priority', value)}
      />

      <Segment
        label="Repetição"
        options={[
          { value: 'Não repete' as TaskRecurrence, label: 'Não repete' },
          { value: 'Semanal' as TaskRecurrence, label: 'Semanal' },
          { value: 'Mensal' as TaskRecurrence, label: 'Mensal' }
        ]}
        value={form.recurrence}
        onChange={value => set('recurrence', value)}
        columns
      />

      <Field
        label="Notas"
        value={form.description}
        onChangeText={value => set('description', value)}
        placeholder="Contexto, endereço, lembrete…"
        maxLength={300}
        multiline
      />

      {task && onDelete ? (
        <Pressable style={local.delete} onPress={() => onDelete(task)} accessibilityRole="button">
          <Ionicons name="trash-outline" size={16} color={COLORS.coral} />
          <Text style={local.deleteText}>Excluir permanentemente</Text>
        </Pressable>
      ) : null}
    </EditorSheet>
  );
}

function QuickDate({
  label,
  value,
  selected,
  onPress
}: {
  label: string;
  value: string;
  selected: string;
  onPress: (value: string) => void;
}) {
  const active = value === selected;
  return (
    <Pressable style={[local.quickDate, active && local.quickDateActive]} onPress={() => onPress(value)}>
      <Text style={[local.quickDateText, active && local.quickDateTextActive]}>{label}</Text>
    </Pressable>
  );
}

const local = StyleSheet.create({
  quickBlock: { marginBottom: 16 },
  quickLabel: { fontSize: 13, fontWeight: '700', color: COLORS.ink, marginBottom: 8 },
  quickDates: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickDate: {
    minHeight: 42,
    paddingHorizontal: 15,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.sand,
    justifyContent: 'center'
  },
  quickDateActive: { backgroundColor: COLORS.leaf },
  quickDateText: { fontSize: 13, fontWeight: '700', color: COLORS.muted },
  quickDateTextActive: { color: COLORS.pine, fontWeight: '800' },
  delete: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
    marginBottom: 8
  },
  deleteText: { color: COLORS.coral, fontSize: 13, fontWeight: '800' }
});
