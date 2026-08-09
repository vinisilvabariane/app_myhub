import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card, Empty, PrimaryButton, styles as ui } from '../src/components/ui';
import { WaveHeader } from '../src/components/WaveHeader';
import { useToast } from '../src/components/Toast';
import { agendaEventsByDate, type AgendaOccurrence } from '../src/domain/agenda';
import { addDays, addMonths, currentMonth, formatLongDate, todayIso } from '../src/lib/dates';
import { ensureNotificationPermission, hasNotificationPermission, syncAgendaReminders } from '../src/lib/notifications';
import { agendaQuery } from '../src/repo/agenda';
import { COLORS, DISPLAY, RADIUS, SHADOW } from '../src/theme';

const WINDOW_DAYS = 30;

export default function NotificationsScreen() {
  const router = useRouter();
  const toast = useToast();
  const result = useLiveQuery(agendaQuery);
  const events = result.data ?? [];
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [working, setWorking] = useState(false);

  useEffect(() => {
    hasNotificationPermission().then(setEnabled);
  }, []);

  // Mantém os lembretes sincronizados enquanto ativos: qualquer mudança na agenda reagenda.
  useEffect(() => {
    if (enabled) void syncAgendaReminders(events).catch(() => {});
  }, [enabled, events]);

  const upcoming = useMemo(() => {
    const today = todayIso();
    const limit = addDays(today, WINDOW_DAYS);
    const groups: { date: string; items: AgendaOccurrence[] }[] = [];
    for (let month = currentMonth(); month <= limit.slice(0, 7); month = addMonths(month, 1)) {
      for (const [date, items] of agendaEventsByDate(events, month)) {
        if (date < today || date > limit) continue;
        groups.push({ date, items });
      }
    }
    return groups.sort((a, b) => a.date.localeCompare(b.date));
  }, [events]);

  const enable = async () => {
    setWorking(true);
    try {
      const ok = await ensureNotificationPermission();
      setEnabled(ok);
      if (ok) {
        const count = await syncAgendaReminders(events);
        toast(count ? `Lembretes ativados para ${count} compromisso(s).` : 'Lembretes ativados.');
      } else {
        toast('Permita as notificações nas configurações do aparelho.');
      }
    } catch {
      toast('Não foi possível ativar os lembretes.');
    } finally {
      setWorking(false);
    }
  };

  return (
    <View style={local.screen}>
      <WaveHeader kicker="LEMBRETES" title="Notificações" onBack={() => router.back()} />
      <ScrollView style={local.flex} contentContainerStyle={[ui.page, { paddingTop: 16, paddingBottom: 40 }]}>
        <Card>
          <View style={local.lead}>
            <View style={local.leadIcon}>
              <Ionicons name={enabled ? 'notifications' : 'notifications-off-outline'} size={20} color={COLORS.leaf} />
            </View>
            <View style={ui.headerText}>
              <Text style={local.leadTitle}>Lembretes de compromissos</Text>
              <Text style={local.leadText}>
                {enabled
                  ? 'Ativados. Você é avisado na hora de cada compromisso (os sem horário avisam às 9h).'
                  : 'Receba um aviso no aparelho na hora de cada compromisso da agenda.'}
              </Text>
            </View>
          </View>
          {enabled ? (
            <View style={local.status}>
              <Ionicons name="checkmark-circle" size={18} color={COLORS.green} />
              <Text style={local.statusText}>Sincronizado com os próximos {WINDOW_DAYS} dias</Text>
            </View>
          ) : (
            <PrimaryButton label={working ? 'Ativando…' : 'Ativar lembretes'} onPress={enable} disabled={working} />
          )}
        </Card>

        <Text style={local.section}>Próximos {WINDOW_DAYS} dias</Text>
        {upcoming.length ? (
          upcoming.map(group => (
            <View key={group.date} style={local.group}>
              <Text style={local.groupDate}>{formatLongDate(group.date)}</Text>
              {group.items.map(item => (
                <View key={`${item.id}-${item.occurrenceDate}`} style={local.event}>
                  <Text style={local.time}>{item.time || 'Dia todo'}</Text>
                  <View style={ui.headerText}>
                    <Text style={local.eventTitle} numberOfLines={1}>{item.title}</Text>
                    <Text style={local.eventMeta}>
                      {item.category}
                      {item.recurrence !== 'Não repete' ? ` · ${item.recurrence.toLowerCase()}` : ''}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          ))
        ) : (
          <Empty title="Nada à vista" text="Seus próximos compromissos aparecem aqui para virar lembrete." />
        )}
      </ScrollView>
    </View>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.paper },
  flex: { flex: 1 },
  lead: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginBottom: 14 },
  leadIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: COLORS.sand, alignItems: 'center', justifyContent: 'center' },
  leadTitle: { color: COLORS.ink, fontSize: 15, fontWeight: '800' },
  leadText: { color: COLORS.muted, fontSize: 12, lineHeight: 18, marginTop: 4 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: COLORS.sand, borderRadius: RADIUS.md, padding: 13 },
  statusText: { color: COLORS.ink, fontSize: 13, fontWeight: '600' },
  section: { fontFamily: DISPLAY, color: COLORS.ink, fontSize: 19, fontWeight: '800', letterSpacing: -0.3, marginTop: 20, marginBottom: 12 },
  group: { marginBottom: 8 },
  groupDate: { color: COLORS.leaf, fontSize: 12, fontWeight: '800', letterSpacing: 0.3, textTransform: 'capitalize', marginBottom: 8 },
  event: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: COLORS.card, borderRadius: RADIUS.md, padding: 14, marginBottom: 8, ...SHADOW.card },
  time: { width: 62, color: COLORS.leaf, fontSize: 12, fontWeight: '800' },
  eventTitle: { color: COLORS.ink, fontSize: 15, fontWeight: '700' },
  eventMeta: { color: COLORS.muted, fontSize: 11, fontWeight: '600', marginTop: 3 }
});
