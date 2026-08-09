import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Movement } from '../../src/db/schema';
import { MovementSheet } from '../../src/components/MovementSheet';
import { Empty, Metric, SectionTitle, ripple, styles as ui } from '../../src/components/ui';
import { WaveHeader, waveHeaderButton } from '../../src/components/WaveHeader';
import { normalizePeriod } from '../../src/domain/period';
import { useAction } from '../../src/hooks/useAction';
import { useFinanceView } from '../../src/hooks/useFinanceView';
import { currentMonth, formatLongDate } from '../../src/lib/dates';
import { formatMoney } from '../../src/lib/money';
import { deleteMovement } from '../../src/repo/reserves';
import { COLORS, RADIUS, SHADOW } from '../../src/theme';

export default function ReserveDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const period = useMemo(() => normalizePeriod({ mode: 'month', month: currentMonth() }), []);
  const { view, ready } = useFinanceView(period);
  const { run } = useAction();
  const [sheetOpen, setSheetOpen] = useState(false);

  const reserve = view.reserves.find(item => item.id === id);

  if (!reserve) {
    return (
      <View style={local.screen}>
        <WaveHeader kicker="RESERVA" title="Movimentações" onBack={() => router.back()} />
        {ready ? (
          <Empty title="Reserva não encontrada" text="Ela pode ter sido excluída em outra tela." />
        ) : null}
      </View>
    );
  }

  const confirmDelete = (movement: Movement) =>
    Alert.alert(
      'Excluir movimentação?',
      `${movement.type} de ${formatMoney(movement.value)} em ${formatLongDate(movement.date)}.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => void run(() => deleteMovement(movement.id))
        }
      ]
    );

  return (
    <View style={local.screen}>
      <WaveHeader
        kicker={reserve.category}
        title={reserve.name}
        onBack={() => router.back()}
        right={
          <Pressable style={waveHeaderButton} android_ripple={ripple.amber} onPress={() => setSheetOpen(true)} accessibilityLabel="Nova movimentação">
            <Ionicons name="swap-vertical" size={22} color="#fff" />
          </Pressable>
        }
      />
      <FlatList
        style={local.flex}
        data={reserve.movements}
        keyExtractor={item => item.id}
        contentContainerStyle={[ui.page, { paddingTop: 16, paddingBottom: 40 + insets.bottom }]}
        ListHeaderComponent={
          <View>
            <View style={ui.metricsRow}>
              <Metric label="saldo atual" value={formatMoney(reserve.balance)} color={COLORS.sky} />
              {reserve.goal > 0 ? (
                <Metric
                  label="meta"
                  value={formatMoney(reserve.goal)}
                  hint={`${reserve.progress.toFixed(0)}% alcançado`}
                />
              ) : (
                <Metric label="meta" value="—" hint="sem meta" />
              )}
            </View>

            {reserve.monthlyContribution > 0 ? (
              <Text style={local.note}>
                Aporte programado de {formatMoney(reserve.monthlyContribution)} por mês. É projeção:
                não cria movimentação aqui e só conta no mês em que o saldo livre cobre o valor
                inteiro.
              </Text>
            ) : null}

            <SectionTitle>Histórico</SectionTitle>
          </View>
        }
        renderItem={({ item }) => <MovementRow movement={item} onDelete={() => confirmDelete(item)} />}
        ListEmptyComponent={
          <Empty
            title="Sem movimentações"
            text="Use Mover para adicionar ou retirar dinheiro desta reserva."
          />
        }
      />

      <MovementSheet
        visible={sheetOpen}
        reserveId={reserve.id}
        reserveName={reserve.name}
        balance={reserve.balance}
        onClose={() => setSheetOpen(false)}
      />
    </View>
  );
}

function MovementRow({ movement, onDelete }: { movement: Movement; onDelete: () => void }) {
  const inflow = movement.type === 'Entrada';

  return (
    <View style={local.row}>
      <View style={[local.mark, { backgroundColor: inflow ? 'rgba(86,201,138,0.15)' : 'rgba(255,107,92,0.15)' }]}>
        <Ionicons
          name={inflow ? 'arrow-down' : 'arrow-up'}
          size={16}
          color={inflow ? COLORS.green : COLORS.coral}
        />
      </View>
      <View style={ui.headerText}>
        <Text style={local.rowTitle}>{movement.notes || movement.type}</Text>
        <Text style={local.rowMeta}>{formatLongDate(movement.date)}</Text>
      </View>
      <View style={local.rowEnd}>
        <Text style={[local.rowValue, { color: inflow ? COLORS.green : COLORS.coral }]}>
          {inflow ? '+ ' : '− '}
          {formatMoney(movement.value)}
        </Text>
        <Pressable onPress={onDelete} hitSlop={12}>
          <Text style={local.delete}>excluir</Text>
        </Pressable>
      </View>
    </View>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.paper },
  flex: { flex: 1 },
  note: { color: COLORS.muted, fontSize: 12, lineHeight: 17, marginTop: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    marginBottom: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    ...SHADOW.card
  },
  mark: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontWeight: '700', color: COLORS.ink, fontSize: 15 },
  rowMeta: { fontSize: 12, color: COLORS.muted, marginTop: 3 },
  rowEnd: { alignItems: 'flex-end' },
  rowValue: { fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },
  delete: { fontSize: 11, color: COLORS.muted, marginTop: 6 }
});
