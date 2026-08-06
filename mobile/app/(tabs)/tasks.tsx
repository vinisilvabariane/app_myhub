import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Task, TaskStatus } from '../../src/db/schema';
import { TaskSheet } from '../../src/components/TaskSheet';
import { Badge, Empty, styles as ui } from '../../src/components/ui';
import {
  buildKanbanColumns,
  isOverdue,
  type KanbanColumn,
  type TaskSection,
  type TaskView
} from '../../src/domain/tasks';
import { useAction } from '../../src/hooks/useAction';
import { useTasksView } from '../../src/hooks/useTasksView';
import { formatDateTime, formatRelativeDate } from '../../src/lib/dates';
import { deleteTask, setTaskStatus } from '../../src/repo/tasks';
import { COLORS, PRIORITY_TONES, SERIF } from '../../src/theme';

const todayLabel = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long'
}).format(new Date());

const COLUMN_TONES: Record<KanbanColumn['key'], { dot: string; surface: string; step: string }> = {
  todo: { dot: COLORS.blue, surface: '#EDF2F7', step: '01' },
  doing: { dot: COLORS.warmInk, surface: COLORS.warm, step: '02' },
  done: { dot: COLORS.leaf, surface: COLORS.sand, step: '03' }
};

export default function TasksScreen() {
  const insets = useSafeAreaInsets();
  const [view, setView] = useState<TaskView>('agenda');
  const [search, setSearch] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const { tasks, sections, summary, ready } = useTasksView(view, search);
  const columns = useMemo(() => buildKanbanColumns(tasks, search), [tasks, search]);
  const { run } = useAction();

  const openTask = (task: Task | null) => {
    setEditing(task);
    setSheetOpen(true);
  };

  const moveTask = (task: Task, status: TaskStatus) => {
    if (task.status === status) return;
    void run(() => setTaskStatus(task.id, status));
  };

  const confirmDelete = (task: Task) => {
    setSheetOpen(false);
    Alert.alert('Excluir tarefa?', `“${task.title}” também sairá do histórico.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => void run(() => deleteTask(task.id)) }
    ]);
  };

  return (
    <View style={local.screen}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          ui.page,
          { paddingTop: Math.max(insets.top, 14), paddingBottom: 36 + insets.bottom }
        ]}
      >
        <Text style={local.date}>{todayLabel}</Text>
        <View style={local.titleRow}>
          <View style={ui.headerText}>
            <Text style={local.title}>Meu quadro</Text>
            <Text style={local.subtitle}>Mova cada cartão conforme o trabalho avança.</Text>
          </View>
          <Pressable style={local.add} onPress={() => openTask(null)} accessibilityLabel="Nova tarefa">
            <Ionicons name="add" size={24} color="#fff" />
          </Pressable>
        </View>

        <View style={local.focusCard}>
          <View style={local.focusLead}>
            <Text style={local.focusLabel}>EM MOVIMENTO</Text>
            <Text style={local.focusValue}>
              {summary.inProgress === 0
                ? 'Pronto para começar'
                : `${summary.inProgress} ${summary.inProgress === 1 ? 'tarefa ativa' : 'tarefas ativas'}`}
            </Text>
          </View>
          <View style={local.focusStats}>
            <MiniStat value={summary.open} label="abertas" />
            <MiniStat value={summary.overdue} label="atrasadas" alert={summary.overdue > 0} />
          </View>
        </View>

        <View style={local.switcher}>
          <ViewTab label="Quadro" icon="albums-outline" active={view === 'agenda'} onPress={() => setView('agenda')} />
          <ViewTab label="Histórico" icon="time-outline" active={view === 'history'} onPress={() => setView('history')} />
        </View>

        <View style={local.search}>
          <Ionicons name="search" size={17} color={COLORS.muted} />
          <TextInput
            style={local.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder={view === 'agenda' ? 'Buscar no quadro' : 'Buscar no histórico'}
            placeholderTextColor={COLORS.muted}
            returnKeyType="search"
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} hitSlop={10} accessibilityLabel="Limpar busca">
              <Ionicons name="close-circle" size={18} color={COLORS.muted} />
            </Pressable>
          ) : null}
        </View>

        {view === 'agenda' ? (
          <KanbanBoard columns={columns} onEdit={openTask} onMove={moveTask} />
        ) : (
          <HistoryList
            sections={sections}
            ready={ready}
            search={search}
            onEdit={openTask}
            onReopen={task => moveTask(task, 'Pendente')}
          />
        )}
      </ScrollView>

      <TaskSheet
        visible={sheetOpen}
        task={editing}
        onClose={() => setSheetOpen(false)}
        onDelete={confirmDelete}
      />
    </View>
  );
}

function KanbanBoard({
  columns,
  onEdit,
  onMove
}: {
  columns: KanbanColumn[];
  onEdit: (task: Task) => void;
  onMove: (task: Task, status: TaskStatus) => void;
}) {
  return (
    <View style={local.boardBlock}>
      <View style={local.boardCaption}>
        <Text style={local.boardTitle}>FLUXO DE TRABALHO</Text>
        <View style={local.swipeHint}>
          <Text style={local.swipeText}>deslize</Text>
          <Ionicons name="arrow-forward" size={13} color={COLORS.muted} />
        </View>
      </View>
      <ScrollView
        horizontal
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={local.board}
        snapToInterval={304}
        decelerationRate="fast"
      >
        {columns.map(column => (
          <KanbanLane key={column.key} column={column} onEdit={onEdit} onMove={onMove} />
        ))}
      </ScrollView>
    </View>
  );
}

function KanbanLane({
  column,
  onEdit,
  onMove
}: {
  column: KanbanColumn;
  onEdit: (task: Task) => void;
  onMove: (task: Task, status: TaskStatus) => void;
}) {
  const tone = COLUMN_TONES[column.key];
  const visibleTasks = column.key === 'done' ? column.data.slice(0, 8) : column.data;

  return (
    <View style={[local.lane, { backgroundColor: tone.surface }]}>
      <View style={local.laneHeader}>
        <View style={local.laneHeading}>
          <View style={[local.laneDot, { backgroundColor: tone.dot }]} />
          <View>
            <Text style={local.laneTitle}>{column.title}</Text>
            <Text style={local.laneHint}>{column.hint}</Text>
          </View>
        </View>
        <View style={local.laneNumber}>
          <Text style={local.laneStep}>{tone.step}</Text>
          <Text style={local.laneCount}>{column.data.length}</Text>
        </View>
      </View>

      {visibleTasks.length ? (
        visibleTasks.map(task => (
          <KanbanCard key={task.id} task={task} onEdit={() => onEdit(task)} onMove={status => onMove(task, status)} />
        ))
      ) : (
        <View style={local.laneEmpty}>
          <Ionicons
            name={column.key === 'done' ? 'checkmark-done-outline' : 'file-tray-outline'}
            size={21}
            color={COLORS.lineStrong}
          />
          <Text style={local.laneEmptyTitle}>{column.key === 'todo' ? 'Nada na fila' : column.key === 'doing' ? 'Nenhum foco ativo' : 'Nada concluído'}</Text>
          <Text style={local.laneEmptyText}>
            {column.key === 'todo' ? 'Crie uma tarefa ou devolva um cartão para cá.' : column.key === 'doing' ? 'Use “Começar” em um cartão.' : 'O que você concluir aparece aqui.'}
          </Text>
        </View>
      )}

      {column.key === 'done' && column.data.length > visibleTasks.length ? (
        <Text style={local.moreDone}>+ {column.data.length - visibleTasks.length} no histórico</Text>
      ) : null}
    </View>
  );
}

function KanbanCard({
  task,
  onEdit,
  onMove
}: {
  task: Task;
  onEdit: () => void;
  onMove: (status: TaskStatus) => void;
}) {
  const overdue = isOverdue(task);
  const tone = PRIORITY_TONES[task.priority];
  const done = task.status === 'Concluída';

  return (
    <View style={[local.card, overdue && local.cardOverdue]}>
      <Pressable onPress={onEdit} accessibilityRole="button" accessibilityLabel={`Editar ${task.title}`}>
        <View style={local.cardTop}>
          <Badge label={task.priority} background={tone.background} color={tone.color} />
          <Text style={[local.when, overdue && local.whenOverdue]}>
            {done ? formatDateTime(task.completedAt) : formatRelativeDate(task.dueDate)}
          </Text>
        </View>
        <Text style={[local.cardTitle, done && local.doneTitle]}>{task.title}</Text>
        {task.description ? <Text style={local.cardDescription} numberOfLines={2}>{task.description}</Text> : null}
        {task.recurrence !== 'Não repete' ? (
          <Text style={local.recurrence}>↻ {task.recurrence.toLocaleLowerCase('pt-BR')}</Text>
        ) : null}
      </Pressable>

      <View style={local.cardActions}>
        {task.status === 'Pendente' ? (
          <MoveButton label="Começar" icon="play" onPress={() => onMove('Em andamento')} primary />
        ) : task.status === 'Em andamento' ? (
          <>
            <MoveButton label="Voltar" icon="arrow-back" onPress={() => onMove('Pendente')} />
            <MoveButton label="Concluir" icon="checkmark" onPress={() => onMove('Concluída')} primary />
          </>
        ) : (
          <MoveButton label="Reabrir" icon="return-up-back" onPress={() => onMove('Em andamento')} />
        )}
      </View>
    </View>
  );
}

function MoveButton({
  label,
  icon,
  onPress,
  primary = false
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  primary?: boolean;
}) {
  return (
    <Pressable style={[local.moveButton, primary && local.movePrimary]} onPress={onPress} accessibilityRole="button">
      <Ionicons name={icon} size={13} color={primary ? '#fff' : COLORS.pine} />
      <Text style={[local.moveText, primary && local.moveTextPrimary]}>{label}</Text>
    </Pressable>
  );
}

function HistoryList({
  sections,
  ready,
  search,
  onEdit,
  onReopen
}: {
  sections: TaskSection[];
  ready: boolean;
  search: string;
  onEdit: (task: Task) => void;
  onReopen: (task: Task) => void;
}) {
  if (!sections.length && ready) {
    return (
      <Empty
        title="Nenhuma tarefa concluída"
        text={search ? 'Nenhuma tarefa corresponde à sua busca.' : 'Os cartões concluídos aparecerão aqui com data e horário.'}
      />
    );
  }

  return (
    <View style={local.history}>
      {sections.map(section => (
        <View key={section.key}>
          <View style={local.sectionHeader}>
            <Text style={local.sectionTitle}>{section.title}</Text>
            <Text style={local.sectionCount}>{section.data.length}</Text>
          </View>
          {section.data.map(task => (
            <View key={task.id} style={local.historyRow}>
              <View style={local.historyCheck}><Ionicons name="checkmark" size={16} color="#fff" /></View>
              <Pressable style={local.historyBody} onPress={() => onEdit(task)}>
                <Text style={local.historyTitle}>{task.title}</Text>
                <Text style={local.historyDate}>{formatDateTime(task.completedAt)}</Text>
              </Pressable>
              <Pressable style={local.reopenButton} onPress={() => onReopen(task)}>
                <Ionicons name="return-up-back" size={14} color={COLORS.leaf} />
                <Text style={local.reopen}>reabrir</Text>
              </Pressable>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

function MiniStat({ value, label, alert = false }: { value: number; label: string; alert?: boolean }) {
  return (
    <View style={local.miniStat}>
      <Text style={[local.miniValue, alert && local.miniAlert]}>{value}</Text>
      <Text style={local.miniLabel}>{label}</Text>
    </View>
  );
}

function ViewTab({
  label,
  icon,
  active,
  onPress
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable style={[local.viewTab, active && local.viewTabActive]} onPress={onPress} accessibilityState={{ selected: active }}>
      <Ionicons name={icon} size={16} color={active ? COLORS.pine : COLORS.muted} />
      <Text style={[local.viewTabText, active && local.viewTabTextActive]}>{label}</Text>
    </Pressable>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.paper },
  date: { fontSize: 11, fontWeight: '900', letterSpacing: 0.8, color: COLORS.leaf, textTransform: 'uppercase' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 5, marginBottom: 18 },
  title: { fontFamily: SERIF, fontSize: 34, lineHeight: 39, fontWeight: '700', letterSpacing: -1.2, color: COLORS.ink },
  subtitle: { color: COLORS.muted, fontSize: 13, lineHeight: 18, marginTop: 3 },
  add: { width: 50, height: 50, borderRadius: 18, backgroundColor: COLORS.pine, alignItems: 'center', justifyContent: 'center' },
  focusCard: { backgroundColor: COLORS.pine, borderRadius: 22, padding: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, gap: 12 },
  focusLead: { flex: 1 },
  focusLabel: { fontSize: 9, fontWeight: '900', letterSpacing: 1.2, color: COLORS.mint },
  focusValue: { fontFamily: SERIF, fontSize: 22, lineHeight: 27, fontWeight: '700', color: '#fff', marginTop: 5 },
  focusStats: { flexDirection: 'row', gap: 13 },
  miniStat: { alignItems: 'center' },
  miniValue: { fontSize: 18, fontWeight: '900', color: '#fff', fontVariant: ['tabular-nums'] },
  miniAlert: { color: COLORS.coralSoft },
  miniLabel: { fontSize: 9, color: COLORS.mint, marginTop: 2 },
  switcher: { flexDirection: 'row', backgroundColor: COLORS.sand, padding: 4, borderRadius: 15, marginBottom: 10 },
  viewTab: { flex: 1, minHeight: 42, borderRadius: 12, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center' },
  viewTabActive: { backgroundColor: COLORS.card },
  viewTabText: { fontSize: 13, fontWeight: '800', color: COLORS.muted },
  viewTabTextActive: { color: COLORS.pine },
  search: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: COLORS.card, borderRadius: 15, paddingHorizontal: 14, borderWidth: 1, borderColor: COLORS.line },
  searchInput: { flex: 1, color: COLORS.ink, fontSize: 14, paddingVertical: 0 },
  boardBlock: { marginTop: 18, marginHorizontal: -18 },
  boardCaption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, marginBottom: 9 },
  boardTitle: { fontSize: 10, fontWeight: '900', letterSpacing: 1.1, color: COLORS.ink },
  swipeHint: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  swipeText: { color: COLORS.muted, fontSize: 10, fontWeight: '700' },
  board: { paddingLeft: 18, paddingRight: 30, gap: 10, alignItems: 'flex-start' },
  lane: { width: 294, borderRadius: 22, padding: 12, minHeight: 270 },
  laneHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: 3, marginBottom: 12 },
  laneHeading: { flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  laneDot: { width: 9, height: 9, borderRadius: 5, marginTop: 5 },
  laneTitle: { color: COLORS.ink, fontSize: 15, fontWeight: '900' },
  laneHint: { color: COLORS.muted, fontSize: 10, marginTop: 2 },
  laneNumber: { alignItems: 'flex-end' },
  laneStep: { color: COLORS.lineStrong, fontSize: 9, fontWeight: '900', letterSpacing: 0.8 },
  laneCount: { color: COLORS.ink, fontSize: 15, fontWeight: '900', marginTop: 1 },
  laneEmpty: { minHeight: 174, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: COLORS.lineStrong, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  laneEmptyTitle: { color: COLORS.ink, fontSize: 13, fontWeight: '800', marginTop: 8 },
  laneEmptyText: { color: COLORS.muted, fontSize: 10, lineHeight: 15, textAlign: 'center', marginTop: 3 },
  card: { backgroundColor: COLORS.card, borderRadius: 17, padding: 13, marginBottom: 9, borderWidth: 1, borderColor: COLORS.line },
  cardOverdue: { borderLeftWidth: 4, borderLeftColor: COLORS.coral },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 9 },
  when: { flexShrink: 1, color: COLORS.muted, fontSize: 9, fontWeight: '800', textAlign: 'right' },
  whenOverdue: { color: COLORS.coral },
  cardTitle: { color: COLORS.ink, fontSize: 15, fontWeight: '800', lineHeight: 20 },
  doneTitle: { textDecorationLine: 'line-through', color: COLORS.muted },
  cardDescription: { color: COLORS.muted, fontSize: 11, lineHeight: 16, marginTop: 4 },
  recurrence: { color: COLORS.muted, fontSize: 9, fontWeight: '700', marginTop: 7 },
  cardActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 7, borderTopWidth: 1, borderTopColor: COLORS.line, marginTop: 12, paddingTop: 10 },
  moveButton: { minHeight: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 11, borderRadius: 10, backgroundColor: COLORS.sand },
  movePrimary: { backgroundColor: COLORS.pine },
  moveText: { color: COLORS.pine, fontSize: 10, fontWeight: '900' },
  moveTextPrimary: { color: '#fff' },
  moreDone: { color: COLORS.leaf, fontSize: 10, fontWeight: '800', textAlign: 'center', marginTop: 3, marginBottom: 4 },
  history: { marginTop: 8 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18, marginBottom: 8 },
  sectionTitle: { fontSize: 12, fontWeight: '900', letterSpacing: 1, color: COLORS.ink, textTransform: 'uppercase' },
  sectionCount: { minWidth: 22, height: 22, borderRadius: 11, textAlign: 'center', textAlignVertical: 'center', color: COLORS.muted, backgroundColor: COLORS.sand, fontSize: 10, fontWeight: '900', overflow: 'hidden' },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: COLORS.card, borderRadius: 18, padding: 14, marginBottom: 9, borderWidth: 1, borderColor: COLORS.line },
  historyCheck: { width: 28, height: 28, borderRadius: 10, backgroundColor: COLORS.leaf, alignItems: 'center', justifyContent: 'center' },
  historyBody: { flex: 1 },
  historyTitle: { color: COLORS.muted, fontSize: 14, fontWeight: '800', textDecorationLine: 'line-through' },
  historyDate: { color: COLORS.muted, fontSize: 10, marginTop: 3 },
  reopenButton: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 7, paddingLeft: 7 },
  reopen: { color: COLORS.leaf, fontSize: 10, fontWeight: '900' }
});
