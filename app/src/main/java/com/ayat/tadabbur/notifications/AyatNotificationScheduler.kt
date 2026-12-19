package com.ayat.tadabbur.notifications

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.ayat.tadabbur.MainActivity
import com.ayat.tadabbur.R
import java.util.Calendar

object AyatNotificationScheduler {
    const val CHANNEL_ID = "ayat_daily_reminder_v1"
    private const val REQUEST_CODE_ALARM = 4201
    private const val NOTIF_ID_BASE = 7100

    private val reminders = listOf(
        Pair("تدبّر آية اليوم", "﴿فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا﴾ — افتح آيات لقصتها وتفسيرها."),
        Pair("موعد وردك اليومي", "﴿وَقُرْآنَ الْفَجْرِ إِنَّ قُرْآنَ الْفَجْرِ كَانَ مَشْهُودًا﴾ — دقائق قليلة تبارك يومك كله."),
        Pair("سكينة لقلبك", "﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾ — خذ نفساً عميقاً واذكر الله الآن."),
        Pair("أحسن الحديث", "﴿وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا﴾ — تابع قراءة المصحف والتفسير الميسّر بلا إنترنت."),
        Pair("حديث صحيح وتذكير", "«أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ» — لا تترك وردك اليوم.")
    )

    fun createChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val channel = NotificationChannel(
                CHANNEL_ID,
                context.getString(R.string.notif_channel_name),
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = context.getString(R.string.notif_channel_desc)
                enableVibration(true)
            }
            manager.createNotificationChannel(channel)
        }
    }

    fun showNow(context: Context, customTitle: String? = null, customBody: String? = null) {
        createChannel(context)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val granted = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) return
        }

        val prefs = context.getSharedPreferences("ayat_native_prefs_v1", Context.MODE_PRIVATE)
        val idx = prefs.getInt("notif_cursor", 0)
        val picked = reminders[idx % reminders.size]
        prefs.edit().putInt("notif_cursor", (idx + 1) % reminders.size).apply()

        val title = customTitle ?: picked.first
        val body = customBody ?: picked.second

        val openIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val piFlags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        val contentPending = PendingIntent.getActivity(context, 100, openIntent, piFlags)

        val notif = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_ayat)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(contentPending)
            .build()

        try {
            NotificationManagerCompat.from(context).notify(NOTIF_ID_BASE + (idx % 3), notif)
        } catch (_: SecurityException) {
        }
    }

    fun schedule(context: Context, intervalMinutes: Int, startHour: Int, startMinute: Int) {
        createChannel(context)
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val intent = Intent(context, DailyReminderReceiver::class.java)
        val piFlags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        val pending = PendingIntent.getBroadcast(context, REQUEST_CODE_ALARM, intent, piFlags)

        val cal = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, startHour.coerceIn(0, 23))
            set(Calendar.MINUTE, startMinute.coerceIn(0, 59))
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
            if (timeInMillis <= System.currentTimeMillis()) {
                add(Calendar.DAY_OF_YEAR, 1)
            }
        }
        val safeIntervalMs = (intervalMinutes.coerceAtLeast(15) * 60_000L)
        alarmManager.setInexactRepeating(
            AlarmManager.RTC_WAKEUP,
            cal.timeInMillis,
            safeIntervalMs,
            pending
        )
    }

    fun cancel(context: Context) {
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val intent = Intent(context, DailyReminderReceiver::class.java)
        val piFlags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        val pending = PendingIntent.getBroadcast(context, REQUEST_CODE_ALARM, intent, piFlags)
        alarmManager.cancel(pending)
    }
}

class DailyReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val prefs = context.getSharedPreferences("ayat_native_prefs_v1", Context.MODE_PRIVATE)
        if (!prefs.getBoolean("notif_enabled", false)) return

        val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        val quietStart = prefs.getInt("quiet_start", 23)
        val quietEnd = prefs.getInt("quiet_end", 6)
        val inQuiet = if (quietStart > quietEnd) {
            hour >= quietStart || hour < quietEnd
        } else {
            hour in quietStart until quietEnd
        }
        if (inQuiet) return

        AyatNotificationScheduler.showNow(context)
    }
}

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return
        if (action == Intent.ACTION_BOOT_COMPLETED || action == Intent.ACTION_MY_PACKAGE_REPLACED) {
            val prefs = context.getSharedPreferences("ayat_native_prefs_v1", Context.MODE_PRIVATE)
            if (prefs.getBoolean("notif_enabled", false)) {
                AyatNotificationScheduler.schedule(
                    context = context,
                    intervalMinutes = prefs.getInt("notif_interval_min", 120),
                    startHour = prefs.getInt("notif_hour", 8),
                    startMinute = prefs.getInt("notif_minute", 0)
                )
            }
        }
    }
}
