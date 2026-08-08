import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GroupedColumns, RankedBars, SignedColumns, type Series } from '../src/components/Charts';
import { PeriodPicker, type PeriodSelection } from '../src/components/PeriodPicker';
import { Card, Header, SectionTitle, styles as ui } from '../src/components/ui';
import { normalizePeriod } from '../src/domain/period';
import { useFinanceView } from '../src/hooks/useFinanceView';
import { currentMonth, formatMonthLabel } from '../src/lib/dates';
import { formatMoney } from '../src/lib/money';
import { CHART, COLORS, DISPLAY, RADIUS, SHADOW } from '../src/theme';

const SERIES: Series[] = [
  { key: 'income', label: 'Entradas', color: CHART.income },
  { key: 'expense', label: 'Saídas', color: CHART.expense },
  { key: 'contributions', label: 'Aportes', color: CHART.contribution }
];

const HORIZONS = [12, 24, 60] as const;

export default function AnalyticsScreen() {
  const insets = useSafeAreaInsets();
  const [selection, setSelection] = useState<PeriodSelection>({ mode: 'month', month: currentMonth() });
  const [horizon, setHorizon] = useState<(typeof HORIZONS)[number]>(12);
  const [showTable, setShowTable] = useState(false);

  const period = useMemo(() => normalizePeriod(selection), [selection]);
  const { view } = useFinanceView(period);
  const projection = view.analytics.projection;

  const window = useMemo(() => projection.slice(0, horizon), [projection, horizon]);

  const flow = useMemo(
    () =>
      window.map(month => ({
        label: month.month.slice(2),
        values: {
          income: month.income,
          expense: month.expense,
          contributions: month.contributions
        }
      })),
    [window]
  );

  const accumulated = useMemo(
    () => window.map(month => ({ label: month.month.slice(2), value: month.accumulated })),
    [window]
  );

  const last = window[window.length - 1];
  const horizonLabel = horizon === 12 ? '1 ano' : horizon === 24 ? '2 anos' : '5 anos';

  return (
    <ScrollView
      style={local.screen}
      contentContainerStyle={[ui.page, { paddingBottom: 30 + insets.bottom }]}
    >
      <Header
        eyebrow="PROJEÇÃO"
        title="Análises"
        subtitle="Veja tendências sem confundir projeção com dinheiro já realizado."
      />

      <PeriodPicker selection={selection} period={period} onChange={setSelection} />

      <View style={local.horizons}>
        {HORIZONS.map(months => {
          const active = months === horizon;
          return (
            <Pressable
              key={months}
              style={[local.horizon, active && local.horizonActive]}
              onPress={() => setHorizon(months)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text style={[local.horizonText, active && local.horizonTextActive]}>
                {months === 12 ? '1 ano' : months === 24 ? '2 anos' : '5 anos'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {last ? (
        <View style={local.hero}>
          <Text style={local.heroLabel}>ACUMULADO EM {horizonLabel.toUpperCase()}</Text>
          <Text style={local.heroValue} numberOfLines={1} adjustsFontSizeToFit>
            {formatMoney(last.accumulated)}
          </Text>
          <View style={local.heroRule} />
          <Text style={local.heroNote}>
            Reservas chegam a {formatMoney(last.reserveBalance)} em {formatMonthLabel(last.month)}.
          </Text>
        </View>
      ) : null}

      <SectionTitle>Fluxo mensal</SectionTitle>
      <Card>
        <GroupedColumns points={flow} series={SERIES} scaleHint={`${horizon} meses`} />
      </Card>

      <SectionTitle>Saldo acumulado</SectionTitle>
      <Card>
        <Text style={local.cardNote}>
          O que sobra somado mês a mês, já descontados os aportes. Abaixo da linha significa
          acumulado negativo.
        </Text>
        <SignedColumns points={accumulated} />
      </Card>

      <SectionTitle>Saídas por categoria</SectionTitle>
      <Card>
        <RankedBars
          items={view.analytics.expenseByCategory}
          color={CHART.expense}
          emptyText="Nenhuma saída no período selecionado."
        />
      </Card>

      <SectionTitle>Entradas por categoria</SectionTitle>
      <Card>
        <RankedBars
          items={view.analytics.incomeByCategory}
          color={CHART.income}
          emptyText="Nenhuma entrada no período selecionado."
        />
      </Card>

      <SectionTitle
        action={
          <Pressable onPress={() => setShowTable(current => !current)} hitSlop={10}>
            <Text style={local.toggle}>{showTable ? 'ocultar' : 'ver números'}</Text>
          </Pressable>
        }
      >
        Tabela
      </SectionTitle>

      {showTable ? (
        <Card>
          <View style={local.tableHead}>
            <Text style={[local.cell, local.cellMonth, local.headText]}>Mês</Text>
            <Text style={[local.cell, local.headText]}>Entradas</Text>
            <Text style={[local.cell, local.headText]}>Saídas</Text>
            <Text style={[local.cell, local.headText]}>Acumulado</Text>
          </View>
          {window.map(month => (
            <View key={month.month} style={local.tableRow}>
              <Text style={[local.cell, local.cellMonth]}>{month.month}</Text>
              <Text style={local.cell}>{formatMoney(month.income)}</Text>
              <Text style={local.cell}>{formatMoney(month.expense)}</Text>
              <Text
                style={[
                  local.cell,
                  { color: month.accumulated >= 0 ? COLORS.ink : CHART.expense, fontWeight: '700' }
                ]}
              >
                {formatMoney(month.accumulated)}
              </Text>
            </View>
          ))}
        </Card>
      ) : (
        <Text style={local.cardNote}>
          Os mesmos números da projeção em texto, para conferir valor por valor.
        </Text>
      )}
    </ScrollView>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.paper },
  horizons: { flexDirection: 'row', gap: 4, marginBottom: 16, backgroundColor: COLORS.sand, borderRadius: RADIUS.md, padding: 4 },
  horizon: {
    flex: 1,
    minHeight: 40,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center'
  },
  horizonActive: { backgroundColor: COLORS.leaf },
  horizonText: { fontSize: 13, fontWeight: '700', color: COLORS.muted },
  horizonTextActive: { color: COLORS.pine, fontWeight: '800' },
  hero: { backgroundColor: COLORS.card, borderRadius: RADIUS.xl, padding: 22, marginBottom: 6, ...SHADOW.raised },
  heroLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4, color: COLORS.leaf },
  heroValue: { fontFamily: DISPLAY, fontSize: 36, fontWeight: '800', letterSpacing: -1.2, color: COLORS.ink, marginTop: 8 },
  heroRule: { height: 1, backgroundColor: COLORS.line, marginVertical: 16 },
  heroNote: { color: COLORS.muted, fontSize: 12, lineHeight: 17 },
  cardNote: { fontSize: 12, color: COLORS.muted, lineHeight: 17, marginBottom: 12 },
  toggle: { fontSize: 12, fontWeight: '800', color: COLORS.leaf },
  tableHead: {
    flexDirection: 'row',
    paddingBottom: 8,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line
  },
  tableRow: { flexDirection: 'row', paddingVertical: 7 },
  cell: { flex: 1, fontSize: 10, color: COLORS.muted, textAlign: 'right', fontVariant: ['tabular-nums'] },
  cellMonth: { flex: 0.7, textAlign: 'left', color: COLORS.ink, fontWeight: '700' },
  headText: { fontSize: 9, fontWeight: '900', letterSpacing: 0.6, color: COLORS.muted }
});
