import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { styles as ui } from '../../src/components/ui';
import { normalizePeriod } from '../../src/domain/period';
import { useFinanceView } from '../../src/hooks/useFinanceView';
import { useTasksView } from '../../src/hooks/useTasksView';
import { currentMonth, formatMonthLabel, formatRelativeDate } from '../../src/lib/dates';
import { formatMoney } from '../../src/lib/money';
import { COLORS, DISPLAY, RADIUS, SHADOW } from '../../src/theme';

const dayLabel = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long'
}).format(new Date());

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const month = currentMonth();
  const period = useMemo(() => normalizePeriod({ mode: 'month', month }), [month]);
  const { view } = useFinanceView(period);
  const { sections, summary: tasks } = useTasksView('agenda', '');
  const focusTasks = sections.flatMap(section => section.data).slice(0, 3);
  const balance = view.summary.balance;

  return (
    <ScrollView
      style={local.screen}
      contentContainerStyle={[
        ui.page,
        { paddingTop: Math.max(insets.top, 14), paddingBottom: 30 + insets.bottom }
      ]}
    >
      <View style={local.appHeader}>
        <View style={local.appHeaderText}>
          <Text style={local.date}>{dayLabel}</Text>
          <Text style={local.title}>Visão geral</Text>
        </View>
        <Pressable style={local.appHeaderIcon} accessibilityLabel="Notificações">
          <Ionicons name="notifications-outline" size={21} color={COLORS.ink} />
        </Pressable>
      </View>

      <Link href="/finance" asChild>
        <Pressable style={local.balanceCard}>
          <View style={local.balanceTop}>
            <Text style={local.balanceLabel}>Saldo livre · {formatMonthLabel(month)}</Text>
            <View style={local.balanceArrow}>
              <Ionicons name="arrow-forward" size={16} color={COLORS.sunInk} />
            </View>
          </View>
          <Text style={local.balanceValue} numberOfLines={1} adjustsFontSizeToFit>
            {formatMoney(balance)}
          </Text>
          <Text style={local.balanceNote}>
            {balance >= 0 ? 'Disponível depois dos aportes planejados.' : 'Suas saídas passaram das entradas.'}
          </Text>
        </Pressable>
      </Link>

      <View style={local.quickActions}>
        <QuickAction href="/finance" icon="add" label="Lançar" />
        <QuickAction href="/reserves" icon="shield-checkmark-outline" label="Reservas" />
        <QuickAction href="/agenda" icon="calendar-outline" label="Agenda" />
        <QuickAction href="/journal" icon="book-outline" label="Diário" />
      </View>

      <View style={local.moneyStrip}>
        <MoneyItem label="Entradas" value={view.summary.income} color={COLORS.green} />
        <MoneyItem label="Saídas" value={view.summary.expense} color={COLORS.coral} />
        <MoneyItem label="Guardado" value={view.summary.saved} color={COLORS.sky} />
      </View>

      <View style={local.sectionHead}>
        <Text style={local.sectionTitle}>Tarefas em foco</Text>
        <Link href="/tasks" asChild>
          <Pressable hitSlop={10}><Text style={local.seeAll}>ver agenda</Text></Pressable>
        </Link>
      </View>

      <Link href="/tasks" asChild>
        <Pressable style={local.taskPanel}>
          <View style={local.taskSummary}>
            <Text style={local.taskCount}>{tasks.dueToday}</Text>
            <Text style={local.taskCountLabel}>para hoje</Text>
            {tasks.overdue ? <Text style={local.taskAlert}>{tasks.overdue} atrasada(s)</Text> : null}
          </View>
          <View style={local.taskList}>
            {focusTasks.length ? focusTasks.map(task => (
              <View key={task.id} style={local.taskLine}>
                <View style={local.taskDot} />
                <Text style={local.taskTitle} numberOfLines={1}>{task.title}</Text>
                <Text style={local.taskDate}>{formatRelativeDate(task.dueDate)}</Text>
              </View>
            )) : (
              <View style={local.clearDay}>
                <Ionicons name="checkmark-circle" size={22} color={COLORS.green} />
                <Text style={local.clearText}>Tudo em dia. Aproveite o espaço.</Text>
              </View>
            )}
          </View>
        </Pressable>
      </Link>

      <View style={local.privacy}>
        <View style={local.privacyIcon}>
          <Ionicons name="phone-portrait-outline" size={19} color={COLORS.leaf} />
        </View>
        <View style={ui.headerText}>
          <Text style={local.privacyTitle}>Seus dados ficam neste aparelho</Text>
          <Text style={local.privacyText}>Exporte um backup em Ajustes antes de trocar de celular.</Text>
        </View>
      </View>
    </ScrollView>
  );
}

function MoneyItem({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={local.moneyItem}>
      <Text style={local.moneyLabel}>{label}</Text>
      <Text style={[local.moneyValue, { color }]} numberOfLines={1} adjustsFontSizeToFit>{formatMoney(value)}</Text>
    </View>
  );
}

function QuickAction({ href, icon, label }: { href: '/finance' | '/reserves' | '/agenda' | '/journal'; icon: keyof typeof Ionicons.glyphMap; label: string }) {
  return (
    <Link href={href} asChild>
      <Pressable style={local.quickAction}>
        <View style={local.quickActionIcon}><Ionicons name={icon} size={22} color={COLORS.pine} /></View>
        <Text style={local.quickActionLabel}>{label}</Text>
      </Pressable>
    </Link>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.paper },
  appHeader: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, marginBottom: 16 },
  appHeaderText: { flex: 1 },
  appHeaderIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.card },
  date: { fontSize: 12, fontWeight: '600', color: COLORS.muted, textTransform: 'capitalize' },
  title: { fontFamily: DISPLAY, fontSize: 30, lineHeight: 35, fontWeight: '800', letterSpacing: -0.6, color: COLORS.ink, marginTop: 3 },
  balanceCard: {
    backgroundColor: COLORS.sun,
    borderRadius: RADIUS.xl,
    padding: 22,
    marginBottom: 18,
    ...SHADOW.raised
  },
  balanceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  balanceLabel: { fontSize: 13, fontWeight: '700', color: COLORS.sunInk, opacity: 0.85 },
  balanceArrow: { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(58,46,5,0.14)', alignItems: 'center', justifyContent: 'center' },
  balanceValue: { fontFamily: DISPLAY, fontSize: 40, lineHeight: 46, fontWeight: '800', letterSpacing: -1.4, color: COLORS.sunInk, marginTop: 12 },
  balanceNote: { color: COLORS.sunInk, fontSize: 12, marginTop: 8, opacity: 0.8 },
  quickActions: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 22 },
  quickAction: { alignItems: 'center', gap: 8, flex: 1 },
  quickActionIcon: { width: 56, height: 56, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.leaf },
  quickActionLabel: { color: COLORS.ink, fontSize: 12, fontWeight: '700' },
  moneyStrip: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  moneyItem: { flex: 1, backgroundColor: COLORS.card, borderRadius: RADIUS.md, paddingVertical: 14, paddingHorizontal: 14, ...SHADOW.card },
  moneyLabel: { color: COLORS.muted, fontSize: 11, fontWeight: '600' },
  moneyValue: { fontSize: 16, fontWeight: '800', marginTop: 6, fontVariant: ['tabular-nums'] },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, marginBottom: 11 },
  sectionTitle: { fontFamily: DISPLAY, color: COLORS.ink, fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
  seeAll: { color: COLORS.leaf, fontSize: 13, fontWeight: '700' },
  taskPanel: { flexDirection: 'row', backgroundColor: COLORS.card, borderRadius: RADIUS.lg, padding: 16, marginBottom: 20, ...SHADOW.card },
  taskSummary: { width: 84, borderRightWidth: 1, borderRightColor: COLORS.line, justifyContent: 'center' },
  taskCount: { fontFamily: DISPLAY, fontSize: 32, fontWeight: '800', letterSpacing: -1, color: COLORS.ink },
  taskCountLabel: { fontSize: 11, color: COLORS.muted, fontWeight: '600' },
  taskAlert: { color: COLORS.coral, fontSize: 10, fontWeight: '800', marginTop: 6 },
  taskList: { flex: 1, paddingLeft: 16, gap: 12, justifyContent: 'center' },
  taskLine: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  taskDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.leaf },
  taskTitle: { flex: 1, color: COLORS.ink, fontSize: 13, fontWeight: '600' },
  taskDate: { color: COLORS.muted, fontSize: 10, fontWeight: '600' },
  clearDay: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  clearText: { flex: 1, color: COLORS.muted, fontSize: 13, lineHeight: 18 },
  privacy: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: COLORS.card, borderRadius: RADIUS.lg, padding: 16 },
  privacyIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: COLORS.sand, alignItems: 'center', justifyContent: 'center' },
  privacyTitle: { color: COLORS.ink, fontSize: 13, fontWeight: '800' },
  privacyText: { color: COLORS.muted, fontSize: 12, lineHeight: 16, marginTop: 3 }
});
