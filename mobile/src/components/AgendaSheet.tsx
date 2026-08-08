import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';
import { AGENDA_CATEGORIES, AGENDA_RECURRENCES, type AgendaEvent } from '../db/schema';
import { useAction } from '../hooks/useAction';
import { todayIso } from '../lib/dates';
import { deleteAgendaEvent, saveAgendaEvent } from '../repo/agenda';
import { COLORS } from '../theme';
import { DateField } from './DateField';
import { EditorSheet, Field, Segment } from './ui';

type Form = Pick<AgendaEvent, 'id' | 'title' | 'date' | 'time' | 'category' | 'notes' | 'recurrence'>;
const emptyForm = (date = todayIso()): Form => ({ id: '', title: '', date, time: '', category: 'Pessoal', notes: '', recurrence: 'Não repete' });

export function AgendaSheet({ visible, event, initialDate, onClose }: { visible: boolean; event: AgendaEvent | null; initialDate?: string; onClose: () => void }) {
  const [form, setForm] = useState<Form>(emptyForm);
  const { run, running } = useAction();
  useEffect(() => { if (visible) setForm(event ? { ...event } : emptyForm(initialDate)); }, [visible, event, initialDate]);
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm(current => ({ ...current, [key]: value }));
  const remove = () => Alert.alert('Excluir compromisso?', 'Esta ação não pode ser desfeita.', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Excluir', style: 'destructive', onPress: () => void run(() => deleteAgendaEvent(form.id), onClose) }
  ]);
  return <EditorSheet visible={visible} title={event ? 'Editar compromisso' : 'Novo compromisso'} onClose={onClose} onSave={() => run(() => saveAgendaEvent(form), onClose)} saving={running} saveLabel={event ? 'Salvar alterações' : 'Adicionar à agenda'}>
    <Field label="Compromisso" value={form.title} onChangeText={value => set('title', value)} placeholder="Ex.: Consulta, reunião, academia" autoFocus={!event} maxLength={120} />
    <DateField label="Data" value={form.date} onChange={value => set('date', value ?? todayIso())} />
    <Field label="Horário (opcional)" value={form.time} onChangeText={value => set('time', value)} placeholder="Ex.: 14:30" keyboardType="numbers-and-punctuation" maxLength={5} />
    <Segment label="Categoria" value={form.category} onChange={value => set('category', value)} columns options={AGENDA_CATEGORIES.map(value => ({ value, label: value }))} />
    <Segment label="Repetição" value={form.recurrence} onChange={value => set('recurrence', value)} columns options={AGENDA_RECURRENCES.map(value => ({ value, label: value }))} />
    <Field label="Notas" value={form.notes} onChangeText={value => set('notes', value)} placeholder="Endereço, preparação ou lembrete" multiline maxLength={300} />
    {event ? <Pressable style={styles.remove} onPress={remove}><Text style={styles.removeText}>Excluir compromisso</Text></Pressable> : null}
  </EditorSheet>;
}

const styles = StyleSheet.create({ remove: { alignItems: 'center', paddingVertical: 14 }, removeText: { color: COLORS.coral, fontSize: 13, fontWeight: '800' } });
