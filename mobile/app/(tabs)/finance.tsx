import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Entry, EntryType } from '../../src/db/schema';
import { EntrySheet } from '../../src/components/EntrySheet';
import { PeriodPicker, type PeriodSelection } from '../../src/components/PeriodPicker';
import { Badge, Empty, GradientCard, Metric, SectionTitle, ripple, styles as ui } from '../../src/components/ui';
import { WaveHeader } from '../../src/components/WaveHeader';
import { normalizePeriod } from '../../src/domain/period';
import type { Occurrence } from '../../src/domain/recurrence';
import { useAction } from '../../src/hooks/useAction';
import { useFinanceView } from '../../src/hooks/useFinanceView';
import { currentMonth, formatShortDate, WEEKDAY_LABELS, parseWeekdays } from '../../src/lib/dates';
import { formatMoney } from '../../src/lib/money';
import { deleteEntry } from '../../src/repo/entries';
import { COLORS, DISPLAY, RADIUS, SHADOW } from '../../src/theme';

export default function FinanceScreen() {
  const insets = useSafeAreaInsets();
  const [selection, setSelection] = useState<PeriodSelection>({ mode: 'month', month: currentMonth() });
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [draftType, setDraftType] = useState<EntryType>('Despesa');

  const period = useMemo(() => normalizePeriod(selection), [selection]);
  const { view, ready } = useFinanceView(period);
  const { run } = useAction();

  const occurrences = useMemo(
    () => [...view.expenseEntries, ...view.incomeEntries].sort((a, b) =>
      a.occurrenceDate.localeCompare(b.occurrenceDate)
    ),
    [view.expenseEntries, view.incomeEntries]
  );

  const openNew = (type: EntryType) => {
    setDraftType(type);
    setEditing(null);
    setSheetOpen(true);
  };

  const openEdit = (occurrence: Occurrence) => {
    setDraftType(occurrence.type);
    setEditing(occurrence);
    setSheetOpen(true);
  };

  const confirmDelete = (occurrence: Occurrence) =>
    Alert.alert(
      'Excluir lançamento?',
      occurrence.recurring
        ? `"${occurrence.description}" é recorrente. Excluir remove de todos os meses.`
        : `"${occurrence.description}" será removido.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => void run(() => deleteEntry(occurrence.id))
        }
      ]
    );

  return (
    <View style={local.screen}>
      <WaveHeader kicker="VISÃO DO MÊS" title="Finanças" />
      <FlatList
        style={local.flex}
        data={occurrences}
        keyExtractor={item => `${item.id}-${item.occurrenceDate}`}
        contentContainerStyle={[ui.page, { paddingTop: 16, paddingBottom: 40 + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View>
            <View style={local.actionRow}>
              <Pressable style={local.actionExpense} onPress={() => openNew('Despesa')} android_ripple={ripple.dark}>
                <Ionicons name="arrow-down" size={17} color={COLORS.coral} />
                <Text style={local.actionExpenseText}>Nova despesa</Text>
              </Pressable>
              <Pressable style={local.actionIncome} onPress={() => openNew('Receita')} android_ripple={ripple.amber}>
                <Ionicons name="arrow-up" size={17} color="#fff" />
                <Text style={local.actionText}>Novo ganho</Text>
              </Pressable>
            </View>

            <PeriodPicker selection={selection} period={period} onChange={setSelection} />

            <GradientCard>
              <Text style={local.balanceLabel}>SALDO LIVRE NO PERÍODO</Text>
              <Text style={local.balanceValue} numberOfLines={1} adjustsFontSizeToFit>
                {formatMoney(view.summary.balance)}
              </Text>
              <Text style={local.balanceNote}>Entradas menos saídas e aportes programados.</Text>
            </GradientCard>

            <View style={ui.metricsRow}>
              <Metric label="entradas" value={formatMoney(view.summary.income)} color={COLORS.green} />
              <Metric label="saídas" value={formatMoney(view.summary.expense)} color={COLORS.coral} />
            </View>
            <View style={ui.metricsRow}>
              <Metric
                label="aportes"
                value={formatMoney(view.summary.contributions)}
                color={COLORS.sky}
                hint="programados no período"
              />
            </View>

            <View style={local.links}>
              <Link href="/reserves" asChild>
                <Pressable style={local.link} android_ripple={ripple.dark}>
                  <View style={local.linkIcon}><Ionicons name="shield-checkmark-outline" size={18} color={COLORS.sky} /></View>
                  <View style={ui.headerText}>
                    <Text style={local.linkTitle}>Reservas</Text>
                    <Text style={local.linkMeta}>{formatMoney(view.summary.saved)} guardados</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
                </Pressable>
              </Link>
              <View style={local.linkDivider} />
              <Link href="/analytics" asChild>
                <Pressable style={local.link} android_ripple={ripple.dark}>
                  <View style={local.linkIcon}><Ionicons name="trending-up-outline" size={18} color={COLORS.leaf} /></View>
                  <View style={ui.headerText}>
                    <Text style={local.linkTitle}>Análises e projeção</Text>
                    <Text style={local.linkMeta}>Próximos 60 meses</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
                </Pressable>
              </Link>
            </View>

            <SectionTitle>Lançamentos</SectionTitle>
          </View>
        }
        renderItem={({ item }) => (
          <OccurrenceRow occurrence={item} onEdit={openEdit} onDelete={confirmDelete} />
        )}
        ListEmptyComponent={
          ready ? (
            <Empty
              title="Sem lançamentos neste período"
              text="Registre uma despesa ou um ganho, ou importe o CSV das suas planilhas em Ajustes."
            />
          ) : null
        }
      />

      <EntrySheet
        visible={sheetOpen}
        entry={editing}
        defaultType={draftType}
        categories={draftType === 'Receita' ? view.categories.income : view.categories.expense}
        onClose={() => setSheetOpen(false)}
      />
    </View>
  );
}

function recurrenceLabel(occurrence: Occurrence): string | null {
  if (!occurrence.recurring) return null;
  if (occurrence.recurrenceFrequency === 'Mensal') return 'mensal';
  const days = parseWeekdays(occurrence.weekdays).map(day => WEEKDAY_LABELS[day]);
  return days.length ? days.join(', ') : 'semanal';
}

function OccurrenceRow({
  occurrence,
  onEdit,
  onDelete
}: {
  occurrence: Occurrence;
  onEdit: (occurrence: Occurrence) => void;
  onDelete: (occurrence: Occurrence) => void;
}) {
  const income = occurrence.type === 'Receita';
  const repeat = recurrenceLabel(occurrence);

  return (
    <Pressable style={local.row} onPress={() => onEdit(occurrence)} android_ripple={ripple.dark}>
      <View style={[local.mark, { backgroundColor: income ? 'rgba(86,201,138,0.15)' : 'rgba(255,107,92,0.15)' }]}>
        <Ionicons
          name={income ? 'arrow-up' : 'arrow-down'}
          size={16}
          color={income ? COLORS.green : COLORS.coral}
        />
      </View>

      <View style={ui.headerText}>
        <Text style={local.rowTitle} numberOfLines={1}>
          {occurrence.description}
        </Text>
        <View style={local.rowMetaLine}>
          <Text style={local.rowMeta}>{formatShortDate(occurrence.occurrenceDate)}</Text>
          <Text style={local.rowMeta}>·</Text>
          <Text style={local.rowMeta} numberOfLines={1}>
            {occurrence.category}
          </Text>
          {repeat ? <Badge label={`↻ ${repeat}`} /> : null}
        </View>
      </View>

      <View style={local.rowEnd}>
        <Text style={[local.rowValue, { color: income ? COLORS.green : COLORS.coral }]}>
          {income ? '' : '− '}
          {formatMoney(occurrence.value)}
        </Text>
        <Pressable onPress={() => onDelete(occurrence)} hitSlop={12}>
          <Text style={local.delete}>excluir</Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.paper },
  flex: { flex: 1 },
  balanceLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  balanceValue: { color: '#FFFFFF', fontFamily: DISPLAY, fontSize: 34, fontWeight: '800', letterSpacing: -1, marginTop: 8 },
  balanceNote: { color: 'rgba(255,255,255,0.82)', fontSize: 12, marginTop: 8 },
  actionRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  actionExpense: {
    flex: 1,
    minHeight: 52,
    flexDirection: 'row',
    gap: 7,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.sand,
    borderRadius: RADIUS.md,
    overflow: 'hidden'
  },
  actionIncome: {
    flex: 1,
    minHeight: 52,
    flexDirection: 'row',
    gap: 7,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.green,
    borderRadius: RADIUS.md,
    overflow: 'hidden'
  },
  actionText: { color: COLORS.pine, fontWeight: '800', fontSize: 14 },
  actionExpenseText: { color: COLORS.coral, fontWeight: '800', fontSize: 14 },
  links: { marginTop: 16, backgroundColor: COLORS.card, borderRadius: RADIUS.lg, overflow: 'hidden', ...SHADOW.card },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 15
  },
  linkDivider: { height: 1, backgroundColor: COLORS.line, marginLeft: 62 },
  linkIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: COLORS.sand, alignItems: 'center', justifyContent: 'center' },
  linkTitle: { fontWeight: '700', color: COLORS.ink, fontSize: 15 },
  linkMeta: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    marginBottom: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    overflow: 'hidden',
    ...SHADOW.card
  },
  mark: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontWeight: '700', color: COLORS.ink, fontSize: 15 },
  rowMetaLine: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, flexWrap: 'wrap' },
  rowMeta: { fontSize: 12, color: COLORS.muted },
  rowEnd: { alignItems: 'flex-end' },
  rowValue: { fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },
  delete: { fontSize: 11, color: COLORS.muted, marginTop: 6 }
});
