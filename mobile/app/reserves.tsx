import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Reserve } from '../src/db/schema';
import { Ionicons } from '@expo/vector-icons';
import { ReserveSheet } from '../src/components/ReserveSheet';
import { Empty, Metric, ripple, styles as ui } from '../src/components/ui';
import { WaveHeader, waveHeaderButton } from '../src/components/WaveHeader';
import type { ReserveWithBalance } from '../src/domain/finance';
import { normalizePeriod } from '../src/domain/period';
import { useAction } from '../src/hooks/useAction';
import { useFinanceView } from '../src/hooks/useFinanceView';
import { currentMonth } from '../src/lib/dates';
import { formatMoney } from '../src/lib/money';
import { deleteReserve } from '../src/repo/reserves';
import { COLORS, DISPLAY, RADIUS, SHADOW } from '../src/theme';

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

  const openNew = () => {
    setEditing(null);
    setSheetOpen(true);
  };

  return (
    <View style={local.screen}>
      <WaveHeader
        kicker="DINHEIRO PROTEGIDO"
        title="Reservas"
        onBack={() => router.back()}
        right={
          <Pressable style={waveHeaderButton} android_ripple={ripple.amber} onPress={openNew} accessibilityLabel="Nova reserva">
            <Ionicons name="add" size={24} color="#fff" />
          </Pressable>
        }
      />
      <FlatList
        style={local.flex}
        data={view.reserves}
        keyExtractor={item => item.id}
        contentContainerStyle={[ui.page, { paddingTop: 16, paddingBottom: 40 + insets.bottom }]}
        ListHeaderComponent={
          <View>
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
  flex: { flex: 1 },
  note: { color: COLORS.muted, fontSize: 12, lineHeight: 17, marginTop: 12, marginBottom: 8 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginBottom: 12,
    ...SHADOW.card
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  cardName: { fontWeight: '800', fontSize: 16, color: COLORS.ink },
  cardMeta: { fontSize: 12, color: COLORS.muted, marginTop: 3 },
  cardBalance: { fontFamily: DISPLAY, fontSize: 22, fontWeight: '800', letterSpacing: -0.5, color: COLORS.sky },
  progressWrap: { marginTop: 14 },
  track: { height: 8, borderRadius: 4, backgroundColor: COLORS.sand, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: COLORS.leaf },
  progressText: { fontSize: 11, color: COLORS.muted, marginTop: 7 },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 13,
    borderTopWidth: 1,
    borderTopColor: COLORS.line
  },
  cardHint: { fontSize: 11, color: COLORS.muted },
  cardButtons: { flexDirection: 'row', gap: 16 },
  action: { fontSize: 12, fontWeight: '800', color: COLORS.leaf },
  delete: { fontSize: 12, fontWeight: '800', color: COLORS.coral }
});
