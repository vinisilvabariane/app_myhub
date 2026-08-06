import { useEffect, useState } from 'react';
import type { Reserve } from '../db/schema';
import { useAction } from '../hooks/useAction';
import { todayIso } from '../lib/dates';
import { saveReserve } from '../repo/reserves';
import { DateField } from './DateField';
import { Chips, EditorSheet, Field } from './ui';

/**
 * O saldo inicial so aparece na criacao: depois disso o saldo e o historico de
 * movimentacoes, nunca um campo editavel — mesma regra do Apps Script.
 */

type FormState = {
  id: string;
  name: string;
  category: string;
  goal: string;
  monthlyContribution: string;
  initialBalance: string;
  initialDate: string;
};

function emptyForm(): FormState {
  return {
    id: '',
    name: '',
    category: '',
    goal: '',
    monthlyContribution: '',
    initialBalance: '',
    initialDate: todayIso()
  };
}

function fromReserve(reserve: Reserve): FormState {
  return {
    id: reserve.id,
    name: reserve.name,
    category: reserve.category,
    goal: reserve.goal ? String(reserve.goal) : '',
    monthlyContribution: reserve.monthlyContribution ? String(reserve.monthlyContribution) : '',
    initialBalance: '',
    initialDate: todayIso()
  };
}

export function ReserveSheet({
  visible,
  reserve,
  categories,
  onClose
}: {
  visible: boolean;
  reserve: Reserve | null;
  categories: readonly string[];
  onClose: () => void;
}) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const { run, running } = useAction();

  useEffect(() => {
    if (!visible) return;
    setForm(reserve ? fromReserve(reserve) : emptyForm());
  }, [visible, reserve]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm(current => ({ ...current, [key]: value }));

  const submit = () => run(() => saveReserve(form), onClose);

  return (
    <EditorSheet
      visible={visible}
      title={reserve ? 'Editar reserva' : 'Nova reserva'}
      onClose={onClose}
      onSave={submit}
      saving={running}
      saveLabel="Salvar reserva"
    >
      <Field
        label="Nome"
        value={form.name}
        onChangeText={value => set('name', value)}
        placeholder="Ex.: Emergência"
        maxLength={80}
      />

      <Field
        label="Categoria"
        value={form.category}
        onChangeText={value => set('category', value)}
        placeholder="Ex.: Emergência"
        maxLength={50}
      />

      <Chips
        label="Categorias sugeridas"
        options={categories.slice(0, 10).map(category => ({ value: category, label: category }))}
        selected={[form.category]}
        onToggle={category => set('category', category)}
      />

      <Field
        label="Meta"
        value={form.goal}
        onChangeText={value => set('goal', value)}
        placeholder="Opcional"
        keyboardType="decimal-pad"
        hint="Usada só para mostrar o progresso. Deixe vazio se não tem meta."
      />

      <Field
        label="Aporte mensal"
        value={form.monthlyContribution}
        onChangeText={value => set('monthlyContribution', value)}
        placeholder="0,00"
        keyboardType="decimal-pad"
        hint="Descontado do saldo livre do mês, e somente por inteiro: se não couber, aquele mês não tem aporte."
      />

      {!reserve ? (
        <>
          <Field
            label="Quanto já tem guardado"
            value={form.initialBalance}
            onChangeText={value => set('initialBalance', value)}
            placeholder="0,00"
            keyboardType="decimal-pad"
            hint="Entra como a primeira movimentação da reserva."
          />
          <DateField
            label="Data do saldo inicial"
            value={form.initialDate}
            onChange={value => set('initialDate', value)}
          />
        </>
      ) : null}
    </EditorSheet>
  );
}
