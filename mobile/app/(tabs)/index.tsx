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
import { COLORS, SERIF } from '../../src/theme';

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
      <Text style={local.date}>{dayLabel}</Text>
      <Text style={local.title}>Seu painel pessoal.</Text>
      <Text style={local.subtitle}>Dinheiro e rotina, sem ruído e sem sair do aparelho.</Text>

      <Link href="/finance" asChild>
        <Pressable style={local.balanceCard}>
          <View style={local.balanceTop}>
            <Text style={local.balanceLabel}>SALDO LIVRE · {formatMonthLabel(month).toUpperCase()}</Text>
            <Ionicons name="arrow-forward" size={18} color={COLORS.mint} />
          </View>
          <Text style={local.balanceValue} numberOfLines={1} adjustsFontSizeToFit>
            {formatMoney(balance)}
          </Text>
          <Text style={local.balanceNote}>
            {balance >= 0 ? 'Disponível depois dos aportes planejados.' : 'Suas saídas passaram das entradas.'}
          </Text>
        </Pressable>
      </Link>

      <View style={local.moneyStrip}>
        <MoneyItem label="Entradas" value={view.summary.income} color={COLORS.leaf} />
        <View style={local.divider} />
        <MoneyItem label="Saídas" value={view.summary.expense} color={COLORS.coral} />
        <View style={local.divider} />
        <MoneyItem label="Guardado" value={view.summary.saved} color={COLORS.blue} />
      </View>

      <View style={local.sectionHead}>
        <View>
          <Text style={local.sectionEyebrow}>RITMO DO DIA</Text>
          <Text style={local.sectionTitle}>Tarefas em foco</Text>
        </View>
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
                <Ionicons name="checkmark-circle" size={24} color={COLORS.leaf} />
                <Text style={local.clearText}>Tudo em dia. Aproveite o espaço.</Text>
              </View>
            )}
          </View>
        </Pressable>
      </Link>

      <Text style={local.sectionEyebrow}>ATALHOS</Text>
      <View style={local.shortcuts}>
        <Shortcut href="/finance" icon="wallet-outline" label="Finanças" />
        <Shortcut href="/reserves" icon="shield-checkmark-outline" label="Reservas" />
        <Shortcut href="/analytics" icon="stats-chart-outline" label="Análises" />
      </View>

      <View style={local.privacy}>
        <Ionicons name="phone-portrait-outline" size={20} color={COLORS.leaf} />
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

function Shortcut({ href, icon, label }: { href: '/finance' | '/reserves' | '/analytics'; icon: keyof typeof Ionicons.glyphMap; label: string }) {
  return (
    <Link href={href} asChild>
      <Pressable style={local.shortcut}>
        <View style={local.shortcutIcon}><Ionicons name={icon} size={20} color={COLORS.pine} /></View>
        <Text style={local.shortcutLabel}>{label}</Text>
      </Pressable>
    </Link>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.paper },
  date: { fontSize: 11, fontWeight: '900', letterSpacing: 0.8, color: COLORS.leaf, textTransform: 'uppercase' },
  title: { fontFamily: SERIF, fontSize: 34, lineHeight: 40, fontWeight: '700', letterSpacing: -1.3, color: COLORS.ink, marginTop: 5 },
  subtitle: { color: COLORS.muted, fontSize: 13, lineHeight: 19, marginTop: 4, marginBottom: 18 },
  balanceCard: { backgroundColor: COLORS.pine, borderRadius: 24, padding: 20, marginBottom: 10 },
  balanceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  balanceLabel: { fontSize: 9, fontWeight: '900', letterSpacing: 1.15, color: COLORS.mint },
  balanceValue: { fontFamily: SERIF, fontSize: 38, lineHeight: 45, fontWeight: '700', letterSpacing: -1.4, color: '#fff', marginTop: 9 },
  balanceNote: { color: '#D7E9E4', fontSize: 11, marginTop: 7 },
  moneyStrip: { flexDirection: 'row', alignItems: 'stretch', backgroundColor: COLORS.card, borderRadius: 18, paddingVertical: 15, marginBottom: 22, borderWidth: 1, borderColor: COLORS.line },
  moneyItem: { flex: 1, paddingHorizontal: 10 },
  moneyLabel: { color: COLORS.muted, fontSize: 9, fontWeight: '800' },
  moneyValue: { fontSize: 13, fontWeight: '900', marginTop: 5, fontVariant: ['tabular-nums'] },
  divider: { width: 1, backgroundColor: COLORS.line },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 9 },
  sectionEyebrow: { fontSize: 9, fontWeight: '900', letterSpacing: 1.2, color: COLORS.leaf, marginTop: 16 },
  sectionTitle: { fontFamily: SERIF, color: COLORS.ink, fontSize: 22, fontWeight: '700', marginTop: 3 },
  seeAll: { color: COLORS.leaf, fontSize: 11, fontWeight: '900', paddingBottom: 3 },
  taskPanel: { flexDirection: 'row', backgroundColor: COLORS.card, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: COLORS.line, marginBottom: 8 },
  taskSummary: { width: 82, borderRightWidth: 1, borderRightColor: COLORS.line, justifyContent: 'center' },
  taskCount: { fontFamily: SERIF, fontSize: 30, fontWeight: '700', color: COLORS.ink },
  taskCountLabel: { fontSize: 10, color: COLORS.muted, fontWeight: '800' },
  taskAlert: { color: COLORS.coral, fontSize: 9, fontWeight: '900', marginTop: 6 },
  taskList: { flex: 1, paddingLeft: 14, gap: 10, justifyContent: 'center' },
  taskLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  taskDot: { width: 8, height: 8, borderRadius: 3, borderWidth: 1.5, borderColor: COLORS.leaf },
  taskTitle: { flex: 1, color: COLORS.ink, fontSize: 12, fontWeight: '700' },
  taskDate: { color: COLORS.muted, fontSize: 9, fontWeight: '800' },
  clearDay: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  clearText: { flex: 1, color: COLORS.muted, fontSize: 12, lineHeight: 17 },
  shortcuts: { flexDirection: 'row', gap: 9, marginTop: 9 },
  shortcut: { flex: 1, minHeight: 88, backgroundColor: COLORS.card, borderRadius: 18, padding: 12, borderWidth: 1, borderColor: COLORS.line, justifyContent: 'space-between' },
  shortcutIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: COLORS.sand, alignItems: 'center', justifyContent: 'center' },
  shortcutLabel: { color: COLORS.ink, fontSize: 11, fontWeight: '900' },
  privacy: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, backgroundColor: COLORS.sand, borderRadius: 18, padding: 16, marginTop: 20 },
  privacyTitle: { color: COLORS.ink, fontSize: 12, fontWeight: '900' },
  privacyText: { color: COLORS.muted, fontSize: 11, lineHeight: 16, marginTop: 3 }
});
