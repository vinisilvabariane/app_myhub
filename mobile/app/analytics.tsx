import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RankedBars, SignedColumns } from '../src/components/Charts';
import { PeriodPicker, type PeriodSelection } from '../src/components/PeriodPicker';
import { Card, GradientCard, SectionTitle, ripple, styles as ui } from '../src/components/ui';
import { WaveHeader } from '../src/components/WaveHeader';
import { normalizePeriod } from '../src/domain/period';
import type { OneOffOccurrence } from '../src/domain/finance';
import { useFinanceView } from '../src/hooks/useFinanceView';
import { addMonths, currentMonth, formatMonthLabel, formatShortDate } from '../src/lib/dates';
import { formatMoney } from '../src/lib/money';
import { CHART, COLORS, DISPLAY, RADIUS } from '../src/theme';

const HORIZONS = [12, 24, 60] as const;

export default function AnalyticsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [selection, setSelection] = useState<PeriodSelection>({ mode: 'month', month: currentMonth() });
  const [horizon, setHorizon] = useState<(typeof HORIZONS)[number]>(12);

  const period = useMemo(() => normalizePeriod(selection), [selection]);
  const { view } = useFinanceView(period);
  const projection = view.analytics.projection;
  const baseline = view.analytics.recurringBaseline;

  const window = useMemo(() => projection.slice(0, horizon), [projection, horizon]);

  const accumulated = useMemo(
    () => window.map(month => ({ label: month.month.slice(2), value: month.accumulated })),
    [window]
  );

  // Só os pontuais que caem dentro do horizonte escolhido, agrupados por mês.
  const oneOffGroups = useMemo(() => {
    const limit = addMonths(view.month, horizon);
    const groups: { month: string; items: OneOffOccurrence[] }[] = [];
    for (const item of view.analytics.oneOffs) {
      if (item.month >= limit) continue;
      const last = groups[groups.length - 1];
      if (last && last.month === item.month) last.items.push(item);
      else groups.push({ month: item.month, items: [item] });
    }
    return groups;
  }, [view.analytics.oneOffs, view.month, horizon]);

  const last = window[window.length - 1];
  const horizonLabel = horizon === 12 ? '1 ano' : horizon === 24 ? '2 anos' : '5 anos';
  const typicalLeftover = baseline.net - baseline.contributions;

  return (
    <View style={local.screen}>
      <WaveHeader kicker="PROJEÇÃO" title="Análises" onBack={() => router.back()} />
      <ScrollView
        style={local.flex}
        contentContainerStyle={[ui.page, { paddingTop: 16, paddingBottom: 30 + insets.bottom }]}
      >
      <PeriodPicker selection={selection} period={period} onChange={setSelection} />

      <View style={local.horizons}>
        {HORIZONS.map(months => {
          const active = months === horizon;
          return (
            <Pressable
              key={months}
              style={[local.horizon, active && local.horizonActive]}
              onPress={() => setHorizon(months)}
              android_ripple={active ? ripple.amber : ripple.dark}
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
        <GradientCard style={local.hero}>
          <Text style={local.heroLabel}>ACUMULADO EM {horizonLabel.toUpperCase()}</Text>
          <Text style={local.heroValue} numberOfLines={1} adjustsFontSizeToFit>
            {formatMoney(last.accumulated)}
          </Text>
          <View style={local.heroRule} />
          <Text style={local.heroNote}>
            Reservas chegam a {formatMoney(last.reserveBalance)} em {formatMonthLabel(last.month)}.
          </Text>
        </GradientCard>
      ) : null}

      <SectionTitle>Todo mês (recorrente)</SectionTitle>
      <Card>
        <Text style={local.cardNote}>
          A base fixa da sua projeção — o que entra e sai de forma recorrente em um mês típico.
        </Text>
        <BaselineRow label="Entradas fixas" value={baseline.income} color={COLORS.green} />
        <BaselineRow label="Saídas fixas" value={-baseline.expense} color={COLORS.coral} />
        <BaselineRow label="Aportes programados" value={-baseline.contributions} color={COLORS.sky} />
        <View style={local.baselineDivider} />
        <BaselineRow
          label="Sobra típica no mês"
          value={typicalLeftover}
          color={typicalLeftover >= 0 ? COLORS.ink : COLORS.coral}
          strong
        />
      </Card>

      <SectionTitle>Saldo acumulado</SectionTitle>
      <Card>
        <Text style={local.cardNote}>
          O que sobra somado mês a mês, já descontados os aportes. Abaixo da linha significa
          acumulado negativo.
        </Text>
        <SignedColumns points={accumulated} />
      </Card>

      <SectionTitle>Pontuais no horizonte</SectionTitle>
      {oneOffGroups.length ? (
        oneOffGroups.map(group => (
          <Card key={group.month}>
            <Text style={local.groupMonth}>{formatMonthLabel(group.month)}</Text>
            {group.items.map(item => (
              <View key={`${item.id}-${item.occurrenceDate}`} style={local.oneOffRow}>
                <View style={ui.headerText}>
                  <Text style={local.oneOffTitle} numberOfLines={1}>{item.description}</Text>
                  <Text style={local.oneOffMeta}>
                    {formatShortDate(item.occurrenceDate)} · {item.category}
                  </Text>
                </View>
                <Text
                  style={[
                    local.oneOffValue,
                    { color: item.type === 'Receita' ? COLORS.green : COLORS.coral }
                  ]}
                >
                  {item.type === 'Receita' ? '' : '− '}
                  {formatMoney(item.value)}
                </Text>
              </View>
            ))}
          </Card>
        ))
      ) : (
        <Card>
          <Text style={local.cardNote}>
            Nada pontual à vista em {horizonLabel}. Sua projeção é só o recorrente acima.
          </Text>
        </Card>
      )}

      <SectionTitle>Saídas por categoria</SectionTitle>
      <Card>
        <Text style={local.cardNote}>No período selecionado ({period.mode === 'month' ? formatMonthLabel(period.month) : period.label}).</Text>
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
      </ScrollView>
    </View>
  );
}

function BaselineRow({
  label,
  value,
  color,
  strong
}: {
  label: string;
  value: number;
  color: string;
  strong?: boolean;
}) {
  return (
    <View style={local.baselineRow}>
      <Text style={[local.baselineLabel, strong && local.baselineLabelStrong]}>{label}</Text>
      <Text style={[local.baselineValue, strong && local.baselineValueStrong, { color }]}>
        {value < 0 ? '− ' : ''}
        {formatMoney(Math.abs(value))}
      </Text>
    </View>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.paper },
  flex: { flex: 1 },
  horizons: { flexDirection: 'row', gap: 4, marginBottom: 16, backgroundColor: COLORS.sand, borderRadius: RADIUS.md, padding: 4 },
  horizon: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden'
  },
  horizonActive: { backgroundColor: COLORS.leaf },
  horizonText: { fontSize: 13, fontWeight: '700', color: COLORS.muted },
  horizonTextActive: { color: COLORS.pine, fontWeight: '800' },
  hero: { marginBottom: 6 },
  heroLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4, color: 'rgba(255,255,255,0.85)' },
  heroValue: { fontFamily: DISPLAY, fontSize: 36, fontWeight: '800', letterSpacing: -1.2, color: '#FFFFFF', marginTop: 8 },
  heroRule: { height: 1, backgroundColor: 'rgba(255,255,255,0.22)', marginVertical: 16 },
  heroNote: { color: 'rgba(255,255,255,0.85)', fontSize: 12, lineHeight: 17 },
  cardNote: { fontSize: 12, color: COLORS.muted, lineHeight: 17, marginBottom: 12 },

  baselineRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 7 },
  baselineLabel: { fontSize: 14, color: COLORS.ink },
  baselineLabelStrong: { fontWeight: '800' },
  baselineValue: { fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  baselineValueStrong: { fontFamily: DISPLAY, fontSize: 18, fontWeight: '800' },
  baselineDivider: { height: 1, backgroundColor: COLORS.line, marginVertical: 6 },

  groupMonth: { color: COLORS.leaf, fontSize: 12, fontWeight: '800', letterSpacing: 0.3, textTransform: 'capitalize', marginBottom: 10 },
  oneOffRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  oneOffTitle: { color: COLORS.ink, fontSize: 14, fontWeight: '700' },
  oneOffMeta: { color: COLORS.muted, fontSize: 12, marginTop: 3 },
  oneOffValue: { fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] }
});
