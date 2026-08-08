import { Ionicons } from '@expo/vector-icons';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DateField } from '../../src/components/DateField';
import { EditorSheet, Segment, styles as ui } from '../../src/components/ui';
import { JOURNAL_MOODS, type JournalEntry, type JournalMood } from '../../src/db/schema';
import { useAction } from '../../src/hooks/useAction';
import { formatLongDate, todayIso } from '../../src/lib/dates';
import { deleteJournalEntry, journalQuery, saveJournalEntry } from '../../src/repo/journal';
import { COLORS, DISPLAY } from '../../src/theme';

/**
 * O diário é o único módulo que foge do card escuro do app: cada registro é uma página
 * de papel de caderno — creme, com linhas pautadas, margem vermelha e texto em serifa.
 * O contraste com o fundo escuro é intencional: sinaliza "isto é o que você escreveu".
 */

const PAPER = '#F4ECD8';
const RULE = 'rgba(90,110,150,0.28)';
const MARGIN = 'rgba(198,96,82,0.55)';
const INK = '#33302A';
const INK_SOFT = '#7A7060';
const HAND = Platform.OS === 'ios' ? 'Georgia' : 'serif';

type Form = Pick<JournalEntry, 'id' | 'date' | 'mood' | 'title' | 'content'>;
const emptyForm = (): Form => ({ id: '', date: todayIso(), mood: 'Neutro', title: '', content: '' });
const MOOD_ICONS: Record<JournalMood, keyof typeof Ionicons.glyphMap> = { Ótimo: 'sunny-outline', Bem: 'happy-outline', Neutro: 'remove-circle-outline', Difícil: 'rainy-outline' };

function RuledLines() {
  return (
    <View style={styles.rules} pointerEvents="none">
      {Array.from({ length: 16 }).map((_, index) => (
        <View key={index} style={styles.rule} />
      ))}
    </View>
  );
}

function MoodStamp({ mood }: { mood: JournalMood }) {
  return (
    <View style={styles.stamp}>
      <Ionicons name={MOOD_ICONS[mood]} size={13} color={INK} />
      <Text style={styles.stampText}>{mood}</Text>
    </View>
  );
}

function EntryPage({ entry, onPress }: { entry: JournalEntry; onPress: () => void }) {
  return (
    <Pressable style={styles.page} onPress={onPress} accessibilityRole="button">
      <RuledLines />
      <View style={styles.margin} />
      <View style={styles.pageBody}>
        <View style={styles.pageTop}>
          <Text style={styles.entryDate}>{formatLongDate(entry.date)}</Text>
          <MoodStamp mood={entry.mood} />
        </View>
        {entry.title ? <Text style={styles.entryTitle}>{entry.title}</Text> : null}
        <Text style={styles.entryContent} numberOfLines={4}>{entry.content || 'Sem texto.'}</Text>
      </View>
    </Pressable>
  );
}

export default function JournalScreen() {
  const insets = useSafeAreaInsets();
  const result = useLiveQuery(journalQuery);
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const openNew = () => { setEditing(null); setSheetOpen(true); };
  const entries = result.data ?? [];

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[ui.page, { paddingTop: Math.max(insets.top, 14), paddingBottom: 40 + insets.bottom }]}>
        <View style={styles.header}>
          <View>
            <Text style={styles.kicker}>seu caderno</Text>
            <Text style={styles.title}>Diário</Text>
          </View>
          <Pressable style={styles.add} onPress={openNew} accessibilityLabel="Novo registro">
            <Ionicons name="pencil" size={20} color={COLORS.pine} />
          </Pressable>
        </View>

        {entries.length ? (
          entries.map(entry => (
            <EntryPage key={entry.id} entry={entry} onPress={() => { setEditing(entry); setSheetOpen(true); }} />
          ))
        ) : (
          <Pressable style={styles.emptyPage} onPress={openNew}>
            <RuledLines />
            <View style={styles.margin} />
            <View style={styles.pageBody}>
              <Text style={styles.emptyTitle}>Comece a escrever…</Text>
              <Text style={styles.emptyText}>Um pensamento, uma conquista ou algo que você quer lembrar. Toque para abrir uma página em branco.</Text>
            </View>
          </Pressable>
        )}
      </ScrollView>
      <JournalSheet visible={sheetOpen} entry={editing} onClose={() => setSheetOpen(false)} />
    </View>
  );
}

function JournalSheet({ visible, entry, onClose }: { visible: boolean; entry: JournalEntry | null; onClose: () => void }) {
  const [form, setForm] = useState<Form>(emptyForm);
  const { run, running } = useAction();
  useEffect(() => { if (visible) setForm(entry ? { id: entry.id, date: entry.date, mood: entry.mood, title: entry.title, content: entry.content } : emptyForm()); }, [visible, entry]);
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm(current => ({ ...current, [key]: value }));
  const remove = () => Alert.alert('Excluir registro?', 'Esta ação não pode ser desfeita.', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Excluir', style: 'destructive', onPress: () => void run(() => deleteJournalEntry(form.id), onClose) }]);

  return (
    <EditorSheet visible={visible} title={entry ? 'Editar registro' : 'Novo registro'} onClose={onClose} onSave={() => run(() => saveJournalEntry(form), onClose)} saving={running} saveLabel={entry ? 'Salvar alterações' : 'Guardar no diário'}>
      <View style={styles.composer}>
        <RuledLines />
        <View style={styles.margin} />
        <View style={styles.composerBody}>
          <TextInput
            style={styles.composerTitle}
            value={form.title}
            onChangeText={value => set('title', value)}
            placeholder="Dê um nome a este dia"
            placeholderTextColor={INK_SOFT}
            maxLength={120}
          />
          <TextInput
            style={styles.composerContent}
            value={form.content}
            onChangeText={value => set('content', value)}
            placeholder="O que aconteceu? Como você se sentiu?"
            placeholderTextColor={INK_SOFT}
            multiline
            autoFocus={!entry}
            maxLength={5000}
          />
        </View>
      </View>

      <DateField label="Data" value={form.date} onChange={value => set('date', value ?? todayIso())} />
      <Segment label="Como você está?" value={form.mood} onChange={value => set('mood', value)} columns options={JOURNAL_MOODS.map(value => ({ value, label: value }))} />

      {entry ? <Pressable style={styles.remove} onPress={remove}><Text style={styles.removeText}>Excluir registro</Text></Pressable> : null}
    </EditorSheet>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.paper },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  kicker: { color: COLORS.muted, fontSize: 12, fontWeight: '600' },
  title: { color: COLORS.ink, fontFamily: DISPLAY, fontSize: 32, fontWeight: '800', letterSpacing: -0.6, marginTop: 3 },
  add: { width: 50, height: 50, borderRadius: 25, backgroundColor: COLORS.leaf, alignItems: 'center', justifyContent: 'center' },

  page: {
    backgroundColor: PAPER,
    borderRadius: 12,
    marginBottom: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5
  },
  emptyPage: {
    backgroundColor: PAPER,
    borderRadius: 12,
    minHeight: 200,
    overflow: 'hidden',
    marginTop: 4,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5
  },
  rules: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, paddingTop: 20 },
  rule: { height: 28, borderBottomWidth: 1, borderBottomColor: RULE },
  margin: { position: 'absolute', top: 0, bottom: 0, left: 40, width: 2, backgroundColor: MARGIN },
  pageBody: { paddingLeft: 52, paddingRight: 18, paddingTop: 16, paddingBottom: 18 },
  pageTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 4 },
  entryDate: { color: INK_SOFT, fontFamily: HAND, fontStyle: 'italic', fontSize: 13, textTransform: 'capitalize', flexShrink: 1 },
  stamp: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderColor: MARGIN, borderRadius: 999, paddingVertical: 3, paddingHorizontal: 9 },
  stampText: { color: INK, fontFamily: HAND, fontSize: 12, fontWeight: '600' },
  entryTitle: { color: INK, fontFamily: HAND, fontSize: 19, fontWeight: '600', lineHeight: 28, marginTop: 2 },
  entryContent: { color: INK, fontFamily: HAND, fontSize: 15, lineHeight: 28 },
  emptyTitle: { color: INK, fontFamily: HAND, fontSize: 22, fontWeight: '600', lineHeight: 28 },
  emptyText: { color: INK_SOFT, fontFamily: HAND, fontSize: 15, lineHeight: 28, marginTop: 2 },

  composer: {
    backgroundColor: PAPER,
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
    minHeight: 260
  },
  composerBody: { paddingLeft: 52, paddingRight: 18, paddingTop: 16, paddingBottom: 18 },
  composerTitle: { color: INK, fontFamily: HAND, fontSize: 20, fontWeight: '600', lineHeight: 28, padding: 0, marginBottom: 2 },
  composerContent: { color: INK, fontFamily: HAND, fontSize: 15, lineHeight: 28, padding: 0, minHeight: 168, textAlignVertical: 'top' },

  remove: { alignItems: 'center', paddingVertical: 14 },
  removeText: { color: COLORS.coral, fontSize: 13, fontWeight: '800' }
});
