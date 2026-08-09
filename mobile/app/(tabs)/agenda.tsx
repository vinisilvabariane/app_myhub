import { Ionicons } from '@expo/vector-icons';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AgendaSheet } from '../../src/components/AgendaSheet';
import { Empty, Fab, ripple, styles as ui } from '../../src/components/ui';
import { WaveHeader } from '../../src/components/WaveHeader';
import type { AgendaEvent } from '../../src/db/schema';
import { agendaEventsByDate } from '../../src/domain/agenda';
import { addMonths, daysInMonth, formatLongDate, formatMonthLabel, parseIsoDate, todayIso } from '../../src/lib/dates';
import { hasNotificationPermission, syncAgendaReminders } from '../../src/lib/notifications';
import { agendaQuery } from '../../src/repo/agenda';
import { COLORS, DISPLAY, RADIUS, SHADOW } from '../../src/theme';

const WEEKDAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

export default function AgendaScreen() {
  const insets = useSafeAreaInsets();
  const result = useLiveQuery(agendaQuery);
  const [month, setMonth] = useState(todayIso().slice(0, 7));
  const [selectedDate, setSelectedDate] = useState(todayIso());
  const [editing, setEditing] = useState<AgendaEvent | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const events = result.data ?? [];
  // Se os lembretes já estão ativos, mantê-los em dia quando a agenda muda.
  useEffect(() => {
    void (async () => {
      if (await hasNotificationPermission()) await syncAgendaReminders(events);
    })().catch(() => {});
  }, [events]);
  const eventsByDate = useMemo(() => agendaEventsByDate(events, month), [events, month]);
  const selectedEvents = eventsByDate.get(selectedDate) ?? [];
  const changeMonth = (offset: number) => { const next = addMonths(month, offset); setMonth(next); setSelectedDate(`${next}-01`); };
  const openNew = () => { setEditing(null); setSheetOpen(true); };

  return <View style={styles.screen}>
    <WaveHeader kicker="ORGANIZE SEU TEMPO" title="Agenda" />
    <ScrollView style={styles.flex} contentContainerStyle={[ui.page, { paddingTop: 16, paddingBottom: 100 + insets.bottom }]}>
      <View style={styles.monthNav}><Pressable style={styles.monthButton} onPress={() => changeMonth(-1)} android_ripple={ripple.icon} accessibilityLabel="Mês anterior"><Ionicons name="chevron-back" size={20} color={COLORS.ink} /></Pressable><Text style={styles.monthLabel}>{formatMonthLabel(month)}</Text><Pressable style={styles.monthButton} onPress={() => changeMonth(1)} android_ripple={ripple.icon} accessibilityLabel="Próximo mês"><Ionicons name="chevron-forward" size={20} color={COLORS.ink} /></Pressable></View>
      <View style={styles.weekdays}>{WEEKDAYS.map((day, index) => <Text key={`${day}-${index}`} style={styles.weekday}>{day}</Text>)}</View>
      <View style={styles.calendar}>{buildDays(month).map((date, index) => date ? <Day key={date} date={date} selected={date === selectedDate} today={date === todayIso()} count={(eventsByDate.get(date) ?? []).length} onPress={() => setSelectedDate(date)} /> : <View key={`empty-${index}`} style={styles.day} />)}</View>
      <View style={styles.dayHeader}><View><Text style={styles.dayLabel}>{selectedDate === todayIso() ? 'HOJE' : 'SELECIONADO'}</Text><Text style={styles.dayTitle}>{formatLongDate(selectedDate)}</Text></View><Pressable onPress={openNew}><Text style={styles.addText}>Adicionar</Text></Pressable></View>
      {selectedEvents.length ? selectedEvents.map(event => <Pressable key={event.id} style={styles.event} android_ripple={ripple.dark} onPress={() => { setEditing(event); setSheetOpen(true); }}><Text style={styles.time}>{event.time || 'Dia todo'}</Text><View style={styles.eventBody}><Text style={styles.eventTitle}>{event.title}</Text><Text style={styles.eventMeta}>{event.category}{event.recurrence !== 'Não repete' ? ` · ${event.recurrence.toLowerCase()}` : ''}</Text>{event.notes ? <Text style={styles.eventNotes} numberOfLines={1}>{event.notes}</Text> : null}</View><Ionicons name="chevron-forward" size={18} color={COLORS.muted} /></Pressable>) : <Empty title="Dia livre" text="Nenhum compromisso para esta data." />}
    </ScrollView>
    <Fab onPress={openNew} accessibilityLabel="Novo compromisso" />
    <AgendaSheet visible={sheetOpen} event={editing} initialDate={selectedDate} onClose={() => setSheetOpen(false)} />
  </View>;
}

function Day({ date, selected, today, count, onPress }: { date: string; selected: boolean; today: boolean; count: number; onPress: () => void }) { return <Pressable style={styles.day} onPress={onPress}><View style={[styles.dayInner, selected && styles.daySelected, today && !selected && styles.dayTodayRing]}><Text style={[styles.dayNumber, selected && styles.dayNumberSelected, today && !selected && styles.dayToday]}>{date.slice(-2)}</Text></View>{count ? <View style={[styles.dot, selected && styles.dotSelected]} /> : <View style={styles.dotSpace} />}</Pressable>; }
function buildDays(month: string): Array<string | null> { const first = parseIsoDate(`${month}-01`).getDay(); return [...Array(first).fill(null), ...Array.from({ length: daysInMonth(month) }, (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`)]; }

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.paper },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  kicker: { color: COLORS.muted, fontSize: 12, fontWeight: '600' },
  title: { color: COLORS.ink, fontFamily: DISPLAY, fontSize: 32, fontWeight: '800', letterSpacing: -0.6, marginTop: 3 },
  add: { width: 50, height: 50, borderRadius: 25, backgroundColor: COLORS.leaf, alignItems: 'center', justifyContent: 'center' },
  monthNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14 },
  monthButton: { width: 42, height: 42, borderRadius: 21, backgroundColor: COLORS.card, alignItems: 'center', justifyContent: 'center' },
  monthLabel: { color: COLORS.ink, fontFamily: DISPLAY, fontSize: 18, fontWeight: '800', letterSpacing: -0.3, textTransform: 'capitalize' },
  weekdays: { flexDirection: 'row', marginBottom: 6 },
  weekday: { width: '14.285%', color: COLORS.muted, fontSize: 11, fontWeight: '700', textAlign: 'center' },
  calendar: { flexDirection: 'row', flexWrap: 'wrap' },
  day: { width: '14.285%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  dayInner: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  daySelected: { backgroundColor: COLORS.leaf },
  dayTodayRing: { borderWidth: 1.5, borderColor: COLORS.leaf },
  dayNumber: { color: COLORS.ink, fontSize: 14, fontWeight: '700' },
  dayNumberSelected: { color: COLORS.pine, fontWeight: '800' },
  dayToday: { color: COLORS.leaf },
  dot: { width: 5, height: 5, borderRadius: 2.5, marginTop: 3, backgroundColor: COLORS.leaf },
  dotSelected: { backgroundColor: COLORS.leaf },
  dotSpace: { height: 8 },
  dayHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 22, marginBottom: 10 },
  dayLabel: { color: COLORS.leaf, fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },
  dayTitle: { color: COLORS.ink, fontFamily: DISPLAY, fontSize: 21, fontWeight: '800', letterSpacing: -0.3, marginTop: 3 },
  addText: { color: COLORS.leaf, fontSize: 13, fontWeight: '700' },
  event: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: COLORS.card, borderRadius: RADIUS.md, padding: 15, marginBottom: 10, overflow: 'hidden', ...SHADOW.card },
  time: { width: 60, color: COLORS.leaf, fontSize: 12, fontWeight: '800' },
  eventBody: { flex: 1 },
  eventTitle: { color: COLORS.ink, fontSize: 15, fontWeight: '700' },
  eventMeta: { color: COLORS.muted, fontSize: 11, fontWeight: '600', marginTop: 3 },
  eventNotes: { color: COLORS.muted, fontSize: 12, marginTop: 3 }
});
