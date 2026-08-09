import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { formatMonthLabel } from '../lib/dates';
import { RANGE_MONTHS, type Period, type RangeMonths } from '../domain/period';
import { COLORS, RADIUS } from '../theme';
import { DateField, MonthField } from './DateField';
import { Segment, ripple, styles } from './ui';

/**
 * Porte do filtro de periodo da pagina Analises: mes, intervalos prontos de 1/3/6/12
 * meses a partir do mes escolhido, ou um intervalo livre.
 */

export type PeriodSelection =
  | { mode: 'month'; month: string }
  | { mode: 'range'; month: string; months: RangeMonths }
  | { mode: 'custom'; month: string; startDate: string; endDate: string };

export function PeriodPicker({
  selection,
  period,
  onChange
}: {
  selection: PeriodSelection;
  period: Period;
  onChange: (selection: PeriodSelection) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <View>
      <Pressable style={pickerStyles.summary} onPress={() => setOpen(current => !current)} android_ripple={ripple.dark}>
        <View style={styles.headerText}>
          <Text style={pickerStyles.label}>PERÍODO</Text>
          <Text style={pickerStyles.value}>
            {period.mode === 'month'
              ? formatMonthLabel(period.month)
              : period.mode === 'range'
                ? `${formatMonthLabel(period.month)} · ${period.months} ${period.months === 1 ? 'mês' : 'meses'}`
                : period.label}
          </Text>
        </View>
        <Text style={pickerStyles.toggle}>{open ? 'fechar' : 'alterar'}</Text>
      </Pressable>

      {open ? (
        <View style={pickerStyles.panel}>
          <Segment
            label="Modo"
            options={[
              { value: 'month' as const, label: 'Mês' },
              { value: 'range' as const, label: 'Intervalo' },
              { value: 'custom' as const, label: 'Livre' }
            ]}
            value={selection.mode}
            onChange={mode => {
              if (mode === 'month') onChange({ mode: 'month', month: selection.month });
              if (mode === 'range') onChange({ mode: 'range', month: selection.month, months: 3 });
              if (mode === 'custom') {
                onChange({
                  mode: 'custom',
                  month: selection.month,
                  startDate: period.startDate,
                  endDate: period.endDate
                });
              }
            }}
          />

          {selection.mode === 'custom' ? (
            <>
              <DateField
                label="De"
                value={selection.startDate}
                onChange={startDate => onChange({ ...selection, startDate })}
              />
              <DateField
                label="Até"
                value={selection.endDate}
                onChange={endDate => onChange({ ...selection, endDate })}
                hint="Se a data final for anterior à inicial, volta para o mês de referência."
              />
            </>
          ) : (
            <MonthField
              label="Mês de referência"
              value={selection.month}
              onChange={month => onChange({ ...selection, month })}
            />
          )}

          {selection.mode === 'range' ? (
            <Segment
              label="Quantos meses"
              options={RANGE_MONTHS.map(months => ({
                value: months,
                label: months === 12 ? '1 ano' : `${months} ${months === 1 ? 'mês' : 'meses'}`
              }))}
              value={selection.months}
              onChange={months => onChange({ ...selection, months })}
              columns
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const pickerStyles = {
  summary: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 10,
    overflow: 'hidden' as const
  },
  label: { fontSize: 11, fontWeight: '600' as const, color: COLORS.muted },
  value: { fontSize: 15, fontWeight: '700' as const, color: COLORS.ink, marginTop: 3 },
  toggle: { fontSize: 13, fontWeight: '700' as const, color: COLORS.leaf },
  panel: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: 16,
    marginBottom: 12
  }
};
