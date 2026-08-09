import { Ionicons } from '@expo/vector-icons';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EditorSheet, Fab, Field, Toggle, ripple, styles as ui } from '../../src/components/ui';
import { WaveHeader } from '../../src/components/WaveHeader';
import type { Note } from '../../src/db/schema';
import { useAction } from '../../src/hooks/useAction';
import { newId } from '../../src/lib/ids';
import {
  deleteNote,
  notesQuery,
  parseNoteItems,
  saveNote,
  updateNoteItems,
  type NoteItem
} from '../../src/repo/notes';
import { COLORS, DISPLAY, RADIUS, SHADOW } from '../../src/theme';

/**
 * Bloco de notas: cada nota é texto livre e/ou uma checklist (lista de mercado, tarefas
 * soltas). Marcar um item acontece direto no cartão, sem abrir a nota. Segue o visual
 * escuro nativo do resto do app.
 */

type Form = { id: string; title: string; body: string; items: NoteItem[]; pinned: boolean };
const emptyForm = (): Form => ({ id: '', title: '', body: '', items: [], pinned: false });

function toForm(note: Note): Form {
  return {
    id: note.id,
    title: note.title,
    body: note.body,
    items: parseNoteItems(note.items),
    pinned: note.pinned
  };
}

export default function NotesScreen() {
  const insets = useSafeAreaInsets();
  const result = useLiveQuery(notesQuery);
  const [editing, setEditing] = useState<Note | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const notes = result.data ?? [];
  const openNew = () => {
    setEditing(null);
    setSheetOpen(true);
  };

  return (
    <View style={local.screen}>
      <WaveHeader kicker="SUAS LISTAS E LEMBRETES" title="Notas" />
      <ScrollView
        style={local.flex}
        contentContainerStyle={[ui.page, { paddingTop: 16, paddingBottom: 100 + insets.bottom }]}
      >
        {notes.length ? (
          notes.map(note => (
            <NoteCard key={note.id} note={note} onOpen={() => { setEditing(note); setSheetOpen(true); }} />
          ))
        ) : (
          <Pressable style={local.emptyCard} onPress={openNew}>
            <View style={local.emptyIcon}>
              <Ionicons name="checkbox-outline" size={22} color={COLORS.leaf} />
            </View>
            <Text style={local.emptyTitle}>Crie sua primeira nota</Text>
            <Text style={local.emptyText}>
              Uma lista de mercado, um lembrete ou tarefas soltas. Toque para começar.
            </Text>
          </Pressable>
        )}
      </ScrollView>
      <Fab onPress={openNew} accessibilityLabel="Nova nota" />
      <NoteSheet visible={sheetOpen} note={editing} onClose={() => setSheetOpen(false)} />
    </View>
  );
}

function NoteCard({ note, onOpen }: { note: Note; onOpen: () => void }) {
  const { run } = useAction();
  const items = useMemo(() => parseNoteItems(note.items), [note.items]);
  const done = items.filter(item => item.done).length;

  const toggle = (itemId: string) =>
    run(() =>
      updateNoteItems(
        note,
        items.map(item => (item.id === itemId ? { ...item, done: !item.done } : item))
      )
    );

  return (
    <Pressable style={local.card} onPress={onOpen} android_ripple={ripple.dark} accessibilityRole="button">
      <View style={local.cardTop}>
        <Text style={local.cardTitle} numberOfLines={1}>
          {note.title || (items.length ? 'Lista' : 'Nota')}
        </Text>
        {note.pinned ? <Ionicons name="pin" size={15} color={COLORS.leaf} /> : null}
      </View>

      {note.body ? (
        <Text style={local.cardBody} numberOfLines={items.length ? 2 : 6}>
          {note.body}
        </Text>
      ) : null}

      {items.length ? (
        <View style={local.checklist}>
          {items.slice(0, 6).map(item => (
            <Pressable
              key={item.id}
              style={local.checkRow}
              onPress={() => toggle(item.id)}
              hitSlop={6}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: item.done }}
            >
              <View style={[local.box, item.done && local.boxOn]}>
                {item.done ? <Ionicons name="checkmark" size={13} color={COLORS.pine} /> : null}
              </View>
              <Text style={[local.checkText, item.done && local.checkTextDone]} numberOfLines={1}>
                {item.text}
              </Text>
            </Pressable>
          ))}
          {items.length > 6 ? <Text style={local.more}>+{items.length - 6} item(ns)</Text> : null}
        </View>
      ) : null}

      {items.length ? (
        <Text style={local.progress}>
          {done}/{items.length} concluído{done === 1 ? '' : 's'}
        </Text>
      ) : null}
    </Pressable>
  );
}

function NoteSheet({ visible, note, onClose }: { visible: boolean; note: Note | null; onClose: () => void }) {
  const [form, setForm] = useState<Form>(emptyForm);
  const { run, running } = useAction();
  useEffect(() => {
    if (visible) setForm(note ? toForm(note) : emptyForm());
  }, [visible, note]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm(current => ({ ...current, [key]: value }));
  const setItem = (id: string, patch: Partial<NoteItem>) =>
    setForm(current => ({ ...current, items: current.items.map(item => (item.id === id ? { ...item, ...patch } : item)) }));
  const addItem = () =>
    setForm(current => ({ ...current, items: [...current.items, { id: newId(), text: '', done: false }] }));
  const removeItem = (id: string) =>
    setForm(current => ({ ...current, items: current.items.filter(item => item.id !== id) }));

  const remove = () =>
    Alert.alert('Excluir nota?', 'Esta ação não pode ser desfeita.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => void run(() => deleteNote(form.id), onClose) }
    ]);

  return (
    <EditorSheet
      visible={visible}
      title={note ? 'Editar nota' : 'Nova nota'}
      onClose={onClose}
      onSave={() => run(() => saveNote(form), onClose)}
      saving={running}
      saveLabel={note ? 'Salvar alterações' : 'Guardar nota'}
    >
      <Field
        label="Título (opcional)"
        value={form.title}
        onChangeText={value => set('title', value)}
        placeholder="Ex.: Mercado, Farmácia, Ideias"
        autoFocus={!note}
        maxLength={120}
      />
      <Field
        label="Anotação (opcional)"
        value={form.body}
        onChangeText={value => set('body', value)}
        placeholder="Um texto livre, se quiser"
        multiline
        maxLength={4000}
      />

      <Text style={ui.inputLabel}>Lista de itens</Text>
      {form.items.map(item => (
        <View key={item.id} style={local.editRow}>
          <Pressable
            style={[local.box, item.done && local.boxOn]}
            onPress={() => setItem(item.id, { done: !item.done })}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: item.done }}
          >
            {item.done ? <Ionicons name="checkmark" size={13} color={COLORS.pine} /> : null}
          </Pressable>
          <TextInput
            style={[local.editInput, item.done && local.checkTextDone]}
            value={item.text}
            onChangeText={value => setItem(item.id, { text: value })}
            placeholder="Item da lista"
            placeholderTextColor={COLORS.muted}
            maxLength={200}
          />
          <Pressable onPress={() => removeItem(item.id)} hitSlop={8} accessibilityLabel="Remover item">
            <Ionicons name="close" size={18} color={COLORS.muted} />
          </Pressable>
        </View>
      ))}
      <Pressable style={local.addItem} onPress={addItem} accessibilityRole="button">
        <Ionicons name="add" size={18} color={COLORS.leaf} />
        <Text style={local.addItemText}>Adicionar item</Text>
      </Pressable>

      <View style={local.pinBlock}>
        <Toggle label="Fixar no topo" value={form.pinned} onChange={value => set('pinned', value)} />
      </View>

      {note ? (
        <Pressable style={local.remove} onPress={remove}>
          <Text style={local.removeText}>Excluir nota</Text>
        </Pressable>
      ) : null}
    </EditorSheet>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.paper },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  kicker: { color: COLORS.muted, fontSize: 12, fontWeight: '600' },
  title: { color: COLORS.ink, fontFamily: DISPLAY, fontSize: 32, fontWeight: '800', letterSpacing: -0.6, marginTop: 3 },
  add: { width: 50, height: 50, borderRadius: 25, backgroundColor: COLORS.leaf, alignItems: 'center', justifyContent: 'center' },

  card: { backgroundColor: COLORS.card, borderRadius: RADIUS.lg, padding: 16, marginBottom: 12, overflow: 'hidden', ...SHADOW.card },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { flex: 1, color: COLORS.ink, fontSize: 16, fontWeight: '800', letterSpacing: -0.2 },
  cardBody: { color: COLORS.muted, fontSize: 14, lineHeight: 20, marginTop: 6 },
  checklist: { marginTop: 10, gap: 8 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  box: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: COLORS.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.sand
  },
  boxOn: { backgroundColor: COLORS.leaf, borderColor: COLORS.leaf },
  checkText: { flex: 1, color: COLORS.ink, fontSize: 14 },
  checkTextDone: { color: COLORS.muted, textDecorationLine: 'line-through' },
  more: { color: COLORS.muted, fontSize: 12, marginLeft: 32 },
  progress: { color: COLORS.leaf, fontSize: 11, fontWeight: '800', marginTop: 12, letterSpacing: 0.3 },

  emptyCard: { backgroundColor: COLORS.card, borderRadius: RADIUS.lg, padding: 24, alignItems: 'center', marginTop: 4, ...SHADOW.card },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.sand, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontWeight: '800', fontSize: 16, color: COLORS.ink, marginTop: 12 },
  emptyText: { color: COLORS.muted, fontSize: 13, textAlign: 'center', marginTop: 5, lineHeight: 19 },

  editRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  editInput: {
    flex: 1,
    minHeight: 46,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.sand,
    paddingHorizontal: 14,
    color: COLORS.ink,
    fontSize: 15
  },
  addItem: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 12, marginBottom: 4 },
  addItemText: { color: COLORS.leaf, fontSize: 14, fontWeight: '800' },
  pinBlock: { marginTop: 8 },
  remove: { alignItems: 'center', paddingVertical: 14 },
  removeText: { color: COLORS.coral, fontSize: 13, fontWeight: '800' }
});
