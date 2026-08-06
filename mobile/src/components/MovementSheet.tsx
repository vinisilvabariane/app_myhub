import { useEffect, useState } from 'react';
import type { MovementType } from '../db/schema';
import { useAction } from '../hooks/useAction';
import { todayIso } from '../lib/dates';
import { formatMoney } from '../lib/money';
import { saveMovement } from '../repo/reserves';
import { DateField } from './DateField';
import { EditorSheet, Field, Segment } from './ui';

export function MovementSheet({
  visible,
  reserveId,
  reserveName,
  balance,
  onClose
}: {
  visible: boolean;
  reserveId: string;
  reserveName: string;
  balance: number;
  onClose: () => void;
}) {
  const [type, setType] = useState<MovementType>('Entrada');
  const [value, setValue] = useState('');
  const [date, setDate] = useState(todayIso());
  const [notes, setNotes] = useState('');
  const { run, running } = useAction();

  useEffect(() => {
    if (!visible) return;
    setType('Entrada');
    setValue('');
    setDate(todayIso());
    setNotes('');
  }, [visible]);

  const submit = () => run(() => saveMovement({ reserveId, type, value, date, notes }), onClose);

  return (
    <EditorSheet
      visible={visible}
      title={reserveName}
      onClose={onClose}
      onSave={submit}
      saving={running}
      saveLabel="Registrar movimentação"
    >
      <Segment
        label="Movimentação"
        options={[
          { value: 'Entrada' as MovementType, label: 'Adicionar' },
          { value: 'Saída' as MovementType, label: 'Retirar' }
        ]}
        value={type}
        onChange={setType}
      />

      <Field
        label="Valor"
        value={value}
        onChangeText={setValue}
        placeholder="0,00"
        keyboardType="decimal-pad"
        hint={
          type === 'Saída'
            ? `Saldo disponível: ${formatMoney(balance)}. A retirada não pode passar disso.`
            : undefined
        }
      />

      <DateField label="Data" value={date} onChange={setDate} />

      <Field
        label="Observação"
        value={notes}
        onChangeText={setNotes}
        placeholder="Opcional"
        maxLength={200}
      />
    </EditorSheet>
  );
}
