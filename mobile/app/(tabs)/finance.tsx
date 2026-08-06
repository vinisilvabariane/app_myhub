import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Entry, EntryType } from '../../src/db/schema';
import { EntrySheet } from '../../src/components/EntrySheet';
import { PeriodPicker, type PeriodSelection } from '../../src/components/PeriodPicker';
import { Badge, Empty, Header, Metric, SectionTitle, styles as ui } from '../../src/components/ui';
import { normalizePeriod } from '../../src/domain/period';
import type { Occurrence } from '../../src/domain/recurrence';
import { useAction } from '../../src/hooks/useAction';
import { useFinanceView } from '../../src/hooks/useFinanceView';
import { currentMonth, formatShortDate, WEEKDAY_LABELS, parseWeekdays } from '../../src/lib/dates';
import { formatMoney } from '../../src/lib/money';
import { deleteEntry } from '../../src/repo/entries';
import { COLORS } from '../../src/theme';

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
      <FlatList
        data={occurrences}
        keyExtractor={item => `${item.id}-${item.occurrenceDate}`}
        contentContainerStyle={[
          ui.page,
          { paddingTop: Math.max(insets.top, 14), paddingBottom: 40 + insets.bottom }
        ]}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View>
            <Header
              eyebrow="VISÃO DO MÊS"
              title="Finanças"
              subtitle="Registre uma vez e acompanhe o que entra, sai e fica livre."
            />

            <View style={local.actionRow}>
              <Pressable style={local.actionExpense} onPress={() => openNew('Despesa')}>
                <Ionicons name="arrow-down" size={17} color={COLORS.coral} />
                <Text style={local.actionExpenseText}>Nova despesa</Text>
              </Pressable>
              <Pressable style={local.actionIncome} onPress={() => openNew('Receita')}>
                <Ionicons name="arrow-up" size={17} color="#fff" />
                <Text style={local.actionText}>Novo ganho</Text>
              </Pressable>
            </View>

            <PeriodPicker selection={selection} period={period} onChange={setSelection} />

            <View style={ui.metricsRow}>
              <Metric label="entradas" value={formatMoney(view.summary.income)} color={COLORS.leaf} />
              <Metric label="saídas" value={formatMoney(view.summary.expense)} color={COLORS.coral} />
            </View>
            <View style={ui.metricsRow}>
              <Metric
                label="aportes"
                value={formatMoney(view.summary.contributions)}
                color={COLORS.blue}
                hint="programados no período"
              />
              <Metric
                label="saldo livre"
                value={formatMoney(view.summary.balance)}
                color={view.summary.balance >= 0 ? COLORS.ink : COLORS.coral}
                hint="depois dos aportes"
              />
            </View>

            <View style={local.links}>
              <Link href="/reserves" asChild>
                <Pressable style={local.link}>
                  <Ionicons name="save" size={16} color={COLORS.pine} />
                  <View style={ui.headerText}>
                    <Text style={local.linkTitle}>Reservas</Text>
                    <Text style={local.linkMeta}>{formatMoney(view.summary.saved)} guardados</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={17} color={COLORS.leaf} />
                </Pressable>
              </Link>
              <Link href="/analytics" asChild>
                <Pressable style={local.link}>
                  <Ionicons name="trending-up" size={16} color={COLORS.pine} />
                  <View style={ui.headerText}>
                    <Text style={local.linkTitle}>Análises e projeção</Text>
                    <Text style={local.linkMeta}>Próximos 60 meses</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={17} color={COLORS.leaf} />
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
    <Pressable style={local.row} onPress={() => onEdit(occurrence)}>
      <View style={[local.mark, { backgroundColor: income ? '#dcece3' : '#f6dfdc' }]}>
        <Ionicons
          name={income ? 'arrow-up' : 'arrow-down'}
          size={15}
          color={income ? COLORS.leaf : COLORS.coral}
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
        <Text style={[local.rowValue, { color: income ? COLORS.leaf : COLORS.coral }]}>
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
  actionRow: { flexDirection: 'row', gap: 9, marginBottom: 14 },
  actionExpense: {
    flex: 1,
    minHeight: 50,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FBE7E3',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#F2C9C2'
  },
  actionIncome: {
    flex: 1,
    minHeight: 50,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.leaf,
    borderRadius: 15
  },
  actionText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  actionExpenseText: { color: COLORS.coral, fontWeight: '900', fontSize: 13 },
  links: { gap: 9, marginTop: 14 },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 14,
    padding: 15
  },
  linkTitle: { fontWeight: '800', color: COLORS.ink, fontSize: 14 },
  linkMeta: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 14,
    marginBottom: 9,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 14,
    backgroundColor: COLORS.card
  },
  mark: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontWeight: '800', color: COLORS.ink, fontSize: 14 },
  rowMetaLine: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4, flexWrap: 'wrap' },
  rowMeta: { fontSize: 11, color: COLORS.muted },
  rowEnd: { alignItems: 'flex-end' },
  rowValue: { fontSize: 13, fontWeight: '900' },
  delete: { fontSize: 10, color: COLORS.muted, marginTop: 6 }
});
