import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Reserve } from '../src/db/schema';
import { ReserveSheet } from '../src/components/ReserveSheet';
import { Empty, Header, Metric, styles as ui } from '../src/components/ui';
import type { ReserveWithBalance } from '../src/domain/finance';
import { normalizePeriod } from '../src/domain/period';
import { useAction } from '../src/hooks/useAction';
import { useFinanceView } from '../src/hooks/useFinanceView';
import { currentMonth } from '../src/lib/dates';
import { formatMoney } from '../src/lib/money';
import { deleteReserve } from '../src/repo/reserves';
import { COLORS, SERIF } from '../src/theme';

export default function ReservesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const period = useMemo(() => normalizePeriod({ mode: 'month', month: currentMonth() }), []);
  const { view, ready } = useFinanceView(period);
  const { run } = useAction();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Reserve | null>(null);

  const confirmDelete = (reserve: ReserveWithBalance) =>
    Alert.alert(
      'Excluir reserva?',
      `"${reserve.name}" e suas ${reserve.movements.length} movimentação(ões) serão excluídas.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => void run(() => deleteReserve(reserve.id))
        }
      ]
    );

  return (
    <View style={local.screen}>
      <FlatList
        data={view.reserves}
        keyExtractor={item => item.id}
        contentContainerStyle={[ui.page, { paddingBottom: 40 + insets.bottom }]}
        ListHeaderComponent={
          <View>
            <Header
              eyebrow="DINHEIRO PROTEGIDO"
              title="Reservas"
              subtitle="Metas, aportes e histórico do que você está construindo."
              actionLabel="Nova"
              onAction={() => {
                setEditing(null);
                setSheetOpen(true);
              }}
            />

            <View style={ui.metricsRow}>
              <Metric label="total guardado" value={formatMoney(view.summary.saved)} color={COLORS.blue} />
              <Metric
                label="aporte mensal"
                value={formatMoney(view.analytics.scheduledMonthlyContributions)}
                hint="soma programada"
              />
            </View>

            <Text style={local.note}>
              O saldo vem do histórico de movimentações, nunca de um campo editável. O aporte mensal
              é projeção: entra por inteiro ou não entra.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <ReserveCard
            reserve={item}
            onOpen={() => router.push(`/reserve/${item.id}`)}
            onEdit={() => {
              setEditing(item);
              setSheetOpen(true);
            }}
            onDelete={() => confirmDelete(item)}
          />
        )}
        ListEmptyComponent={
          ready ? (
            <Empty
              title="Nenhuma reserva ainda"
              text="Crie uma reserva com meta e aporte mensal para ver a projeção do que você consegue guardar."
            />
          ) : null
        }
      />

      <ReserveSheet
        visible={sheetOpen}
        reserve={editing}
        categories={view.categories.reserve}
        onClose={() => setSheetOpen(false)}
      />
    </View>
  );
}

function ReserveCard({
  reserve,
  onOpen,
  onEdit,
  onDelete
}: {
  reserve: ReserveWithBalance;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <Pressable style={local.card} onPress={onOpen}>
      <View style={local.cardTop}>
        <View style={ui.headerText}>
          <Text style={local.cardName}>{reserve.name}</Text>
          <Text style={local.cardMeta}>
            {reserve.category}
            {reserve.monthlyContribution > 0
              ? ` · ${formatMoney(reserve.monthlyContribution)}/mês`
              : ''}
          </Text>
        </View>
        <Text style={local.cardBalance}>{formatMoney(reserve.balance)}</Text>
      </View>

      {reserve.goal > 0 ? (
        <View style={local.progressWrap}>
          <View style={local.track}>
            <View style={[local.fill, { width: `${Math.max(reserve.progress, 2)}%` }]} />
          </View>
          <Text style={local.progressText}>
            {reserve.progress.toFixed(0)}% de {formatMoney(reserve.goal)}
          </Text>
        </View>
      ) : (
        <Text style={local.cardMeta}>Sem meta definida</Text>
      )}

      <View style={local.cardActions}>
        <Text style={local.cardHint}>
          {reserve.movements.length} movimentação{reserve.movements.length === 1 ? '' : 'ões'}
        </Text>
        <View style={local.cardButtons}>
          <Pressable onPress={onEdit} hitSlop={10}>
            <Text style={local.action}>editar</Text>
          </Pressable>
          <Pressable onPress={onDelete} hitSlop={10}>
            <Text style={local.delete}>excluir</Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.paper },
  note: { color: COLORS.muted, fontSize: 11, lineHeight: 17, marginTop: 10, marginBottom: 6 },
  card: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 20,
    padding: 16,
    marginBottom: 10
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  cardName: { fontWeight: '800', fontSize: 15, color: COLORS.ink },
  cardMeta: { fontSize: 11, color: COLORS.muted, marginTop: 3 },
  cardBalance: { fontFamily: SERIF, fontSize: 21, fontWeight: '700', color: COLORS.blue },
  progressWrap: { marginTop: 12 },
  track: { height: 7, borderRadius: 99, backgroundColor: '#e5e9e5', overflow: 'hidden' },
  fill: { height: 7, borderRadius: 99, backgroundColor: COLORS.leaf },
  progressText: { fontSize: 10, color: COLORS.muted, marginTop: 6 },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 13,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: COLORS.line
  },
  cardHint: { fontSize: 10, color: COLORS.muted },
  cardButtons: { flexDirection: 'row', gap: 14 },
  action: { fontSize: 11, fontWeight: '800', color: COLORS.leaf },
  delete: { fontSize: 11, fontWeight: '800', color: '#9b706e' }
});
