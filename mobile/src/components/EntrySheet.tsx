import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import type { Entry, EntryType, RecurrenceFrequency } from '../db/schema';
import { parseWeekdays, todayIso, WEEKDAY_LABELS } from '../lib/dates';
import { saveEntry } from '../repo/entries';
import { useAction } from '../hooks/useAction';
import { DateField } from './DateField';
import { Chips, EditorSheet, Field, Segment, Toggle, styles } from './ui';

/** Formulario de lancamento. Cobre os dois modos de recorrencia do Apps Script. */

type FormState = {
  id: string;
  type: EntryType;
  description: string;
  category: string;
  value: string;
  startDate: string;
  recurring: boolean;
  endDate: string;
  recurrenceFrequency: RecurrenceFrequency;
  weekdays: number[];
  notes: string;
};

function emptyForm(type: EntryType): FormState {
  return {
    id: '',
    type,
    description: '',
    category: '',
    value: '',
    startDate: todayIso(),
    recurring: false,
    endDate: '',
    recurrenceFrequency: 'Mensal',
    weekdays: [],
    notes: ''
  };
}

function fromEntry(entry: Entry): FormState {
  return {
    id: entry.id,
    type: entry.type,
    description: entry.description,
    category: entry.category,
    value: String(entry.value),
    startDate: entry.startDate,
    recurring: entry.recurring,
    endDate: entry.endDate ?? '',
    recurrenceFrequency: entry.recurrenceFrequency,
    weekdays: parseWeekdays(entry.weekdays),
    notes: entry.notes
  };
}

const WEEKDAY_OPTIONS = WEEKDAY_LABELS.map((label, value) => ({ value, label }));

export function EntrySheet({
  visible,
  entry,
  defaultType,
  categories,
  onClose
}: {
  visible: boolean;
  entry: Entry | null;
  defaultType: EntryType;
  categories: readonly string[];
  onClose: () => void;
}) {
  const [form, setForm] = useState<FormState>(() => emptyForm(defaultType));
  const { run, running } = useAction();

  useEffect(() => {
    if (!visible) return;
    setForm(entry ? fromEntry(entry) : emptyForm(defaultType));
  }, [visible, entry, defaultType]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm(current => ({ ...current, [key]: value }));

  const submit = () => run(() => saveEntry(form), onClose);

  return (
    <EditorSheet
      visible={visible}
      title={entry ? 'Editar lançamento' : 'Novo lançamento'}
      onClose={onClose}
      onSave={submit}
      saving={running}
      saveLabel="Salvar lançamento"
    >
      <Segment
        label="Tipo"
        options={[
          { value: 'Despesa' as EntryType, label: 'Despesa' },
          { value: 'Receita' as EntryType, label: 'Ganho' }
        ]}
        value={form.type}
        onChange={value => set('type', value)}
      />

      <Field
        label="Descrição"
        value={form.description}
        onChangeText={value => set('description', value)}
        placeholder="Ex.: supermercado"
        maxLength={100}
      />

      <Field
        label="Valor"
        value={form.value}
        onChangeText={value => set('value', value)}
        placeholder="0,00"
        keyboardType="decimal-pad"
      />

      <Field
        label="Categoria"
        value={form.category}
        onChangeText={value => set('category', value)}
        placeholder="Ex.: Moradia"
        maxLength={50}
      />

      {categories.length ? (
        <Chips
          label="Categorias já usadas"
          options={categories.slice(0, 12).map(category => ({ value: category, label: category }))}
          selected={[form.category]}
          onToggle={category => set('category', category)}
        />
      ) : null}

      <DateField
        label="Data"
        value={form.startDate}
        onChange={value => set('startDate', value)}
      />

      <Toggle
        label="Repete todo período"
        value={form.recurring}
        onChange={value => set('recurring', value)}
        hint="Um lançamento recorrente reaparece nos meses seguintes sem precisar recadastrar."
      />

      {form.recurring ? (
        <View>
          <Segment
            label="Frequência"
            options={[
              { value: 'Mensal' as RecurrenceFrequency, label: 'Mensal' },
              { value: 'Semanal' as RecurrenceFrequency, label: 'Semanal' }
            ]}
            value={form.recurrenceFrequency}
            onChange={value => set('recurrenceFrequency', value)}
          />

          {form.recurrenceFrequency === 'Semanal' ? (
            <Chips
              label="Dias da semana"
              options={WEEKDAY_OPTIONS}
              selected={form.weekdays}
              onToggle={day =>
                set(
                  'weekdays',
                  form.weekdays.includes(day)
                    ? form.weekdays.filter(item => item !== day)
                    : [...form.weekdays, day].sort((a, b) => a - b)
                )
              }
            />
          ) : (
            <Text style={styles.fieldHint}>
              Cai no mesmo dia do mês. Em meses mais curtos, ajusta para o último dia.
            </Text>
          )}

          <DateField
            label="Repetir até"
            value={form.endDate || null}
            onChange={value => set('endDate', value)}
            clearable
            placeholder="Sem data final"
            hint="Deixe vazio para repetir sem fim."
          />
        </View>
      ) : null}

      <Field
        label="Observação"
        value={form.notes}
        onChangeText={value => set('notes', value)}
        maxLength={200}
        multiline
      />
    </EditorSheet>
  );
}
