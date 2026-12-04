package com.myhub.reminder

import android.Manifest
import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.myhub.core.domain.contract.IReminderScheduler
import com.myhub.core.domain.policy.AgendaPolicy
import com.myhub.core.model.agenda.AgendaEvent
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId

/**
 * Lembretes com AlarmManager. Modelo "cancela tudo e reagenda a janela": guardamos quantos
 * alarmes foram criados para cancelá-los na próxima sincronização. Compromissos sem horário
 * avisam às 9h.
 */
class AlarmReminderScheduler(context: Context) : IReminderScheduler {
    private val context = context.applicationContext
    private val alarms = context.getSystemService(AlarmManager::class.java)
    private val prefs = context.getSharedPreferences("reminders", Context.MODE_PRIVATE)

    override fun canNotify(): Boolean {
        val permitted = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
        return permitted && NotificationManagerCompat.from(context).areNotificationsEnabled()
    }

    @Synchronized
    override fun reschedule(events: List<AgendaEvent>, days: Int): Int {
        repeat(prefs.getInt(KEY_COUNT, 0)) { code -> alarms.cancel(pending(code, Intent(context, ReminderReceiver::class.java))) }

        val zone = ZoneId.systemDefault()
        val now = System.currentTimeMillis()
        var code = 0
        for ((date, occurrences) in AgendaPolicy.upcoming(events, LocalDate.now(), days)) {
            for (occurrence in occurrences) {
                val event = occurrence.event
                val at = date.atTime(event.time ?: DEFAULT_TIME).atZone(zone).toInstant().toEpochMilli()
                if (at <= now) continue
                val body = if (event.time != null) "Hoje às ${event.time} · ${event.category.label}" else "Compromisso de hoje · ${event.category.label}"
                val intent = Intent(context, ReminderReceiver::class.java)
                    .putExtra(ReminderReceiver.EXTRA_ID, code)
                    .putExtra(ReminderReceiver.EXTRA_TITLE, event.title)
                    .putExtra(ReminderReceiver.EXTRA_BODY, body)
                // Inexato de propósito: não exige a permissão de alarme exato e o Doze ainda entrega.
                alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending(code, intent))
                code++
            }
        }
        prefs.edit().putInt(KEY_COUNT, code).apply()
        return code
    }

    private fun pending(code: Int, intent: Intent): PendingIntent =
        PendingIntent.getBroadcast(context, code, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)

    private companion object {
        const val KEY_COUNT = "scheduled_count"
        val DEFAULT_TIME: LocalTime = LocalTime.of(9, 0)
    }
}
