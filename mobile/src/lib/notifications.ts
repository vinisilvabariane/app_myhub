import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { AgendaEvent } from '../db/schema';
import { agendaOccurrencesForMonth } from '../domain/agenda';
import { addMonths, currentMonth, parseIsoDate, todayIso } from './dates';

/**
 * Lembretes locais dos compromissos da Agenda.
 *
 * Sem servidor: usa notificações agendadas no próprio aparelho (`expo-notifications`).
 * O modelo é "cancela tudo e reagenda a janela": a cada sincronização apagamos os
 * lembretes antigos e recriamos os das próximas semanas, então editar/remover um
 * compromisso nunca deixa um lembrete órfão.
 */

const CHANNEL_ID = 'agenda';
const DEFAULT_TIME = '09:00';
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false
  })
});

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Lembretes da agenda',
    importance: Notifications.AndroidImportance.HIGH
  });
}

export async function hasNotificationPermission(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

/** Pede permissão (uma vez) e prepara o canal do Android. Devolve se ficou autorizado. */
export async function ensureNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  let granted = current.granted;
  if (!granted && current.canAskAgain) {
    granted = (await Notifications.requestPermissionsAsync()).granted;
  }
  if (granted) await ensureAndroidChannel();
  return granted;
}

/**
 * Reagenda os lembretes para os próximos `days` dias. Cada ocorrência (inclusive as
 * recorrentes) vira uma notificação na data/horário do compromisso — eventos sem horário
 * avisam de manhã (09:00). Retorna quantos lembretes ficaram agendados.
 */
export async function syncAgendaReminders(events: readonly AgendaEvent[], days = 30): Promise<number> {
  await Notifications.cancelAllScheduledNotificationsAsync();

  const today = todayIso();
  const now = Date.now();
  const limitMs = now + days * 24 * 60 * 60 * 1000;
  const lastMonth = addMonths(currentMonth(), 2);
  let scheduled = 0;

  for (const event of events) {
    for (let month = currentMonth(); month <= lastMonth; month = addMonths(month, 1)) {
      for (const date of agendaOccurrencesForMonth(event, month)) {
        if (date < today) continue;
        const time = TIME_RE.test(event.time) ? event.time : DEFAULT_TIME;
        const [hour, minute] = time.split(':').map(Number);
        const when = parseIsoDate(date);
        when.setHours(hour, minute, 0, 0);
        const ms = when.getTime();
        if (ms <= now || ms > limitMs) continue;

        await Notifications.scheduleNotificationAsync({
          content: {
            title: event.title,
            body: event.time ? `Hoje às ${event.time} · ${event.category}` : `Compromisso de hoje · ${event.category}`
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: CHANNEL_ID }
        });
        scheduled += 1;
      }
    }
  }
  return scheduled;
}
