package com.myhub.reminder

import android.annotation.SuppressLint
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import com.myhub.MainActivity
import com.myhub.MyHubApplication
import com.myhub.R
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

/** Mostra o lembrete agendado pelo [AlarmReminderScheduler]. */
class ReminderReceiver : BroadcastReceiver() {
    @SuppressLint("MissingPermission") // checado em canNotify() antes de agendar e de novo aqui.
    override fun onReceive(context: Context, intent: Intent) {
        val manager = NotificationManagerCompat.from(context)
        if (!manager.areNotificationsEnabled()) return
        ensureChannel(context)
        val open = PendingIntent.getActivity(
            context,
            0,
            Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP),
            PendingIntent.FLAG_IMMUTABLE,
        )
        val notification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(0xFF7857F2.toInt())
            .setContentTitle(intent.getStringExtra(EXTRA_TITLE) ?: "Compromisso")
            .setContentText(intent.getStringExtra(EXTRA_BODY).orEmpty())
            .setContentIntent(open)
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .build()
        runCatching { manager.notify(NOTIFICATION_BASE + intent.getIntExtra(EXTRA_ID, 0), notification) }
    }

    companion object {
        const val CHANNEL_ID = "agenda"
        const val EXTRA_ID = "id"
        const val EXTRA_TITLE = "title"
        const val EXTRA_BODY = "body"
        private const val NOTIFICATION_BASE = 1000

        fun ensureChannel(context: Context) {
            val manager = context.getSystemService(NotificationManager::class.java)
            if (manager.getNotificationChannel(CHANNEL_ID) == null) {
                manager.createNotificationChannel(NotificationChannel(CHANNEL_ID, context.getString(R.string.reminder_channel), NotificationManager.IMPORTANCE_HIGH))
            }
        }
    }
}

/** Alarmes não sobrevivem ao reboot: recria a janela de lembretes. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Intent.ACTION_BOOT_COMPLETED) return
        val pending = goAsync()
        val container = (context.applicationContext as MyHubApplication).container
        CoroutineScope(Dispatchers.IO).launch {
            try {
                container.syncReminders.execute()
            } finally {
                pending.finish()
            }
        }
    }
}
