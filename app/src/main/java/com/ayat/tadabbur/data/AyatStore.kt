package com.ayat.tadabbur.data

import android.content.Context
import android.content.SharedPreferences
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class AyatUserState(
    val themeIndex: Int = 0,
    val fontScale: Float = 1.0f,
    val quranFontSize: Float = 24f,
    val lastReadPage: Int = 1,
    val bookmarkPage: Int = 1,
    val totalXp: Int = 0,
    val streakDays: Int = 0,
    val lastWirdDate: String = "",
    val dailyPagesGoal: Int = 4,
    val pagesReadToday: Int = 0,
    val reflectedIds: Set<String> = emptySet(),
    val favoriteAyahKeys: Set<String> = emptySet(),
    val favoriteHadithIds: Set<String> = emptySet(),
    val answeredQuizIds: Set<String> = emptySet(),
    val reciterId: String = "alafasy",
    val tasbihCount: Int = 0,
    val tasbihTotal: Int = 0,
    val tasbihDhikrIndex: Int = 0,
    val tasbihTarget: Int = 33,
    val notifEnabled: Boolean = false,
    val notifIntervalMinutes: Int = 120,
    val notifHour: Int = 8,
    val notifMinute: Int = 0,
    val quietStartHour: Int = 23,
    val quietEndHour: Int = 6
)

class AyatStore(context: Context) {
    private val prefs: SharedPreferences =
        context.applicationContext.getSharedPreferences("ayat_native_prefs_v1", Context.MODE_PRIVATE)

    private val _state = MutableStateFlow(load())
    val state: StateFlow<AyatUserState> = _state.asStateFlow()

    private fun todayKey(): String =
        SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

    private fun load(): AyatUserState {
        val today = todayKey()
        val storedDate = prefs.getString("pages_date", "") ?: ""
        val pagesToday = if (storedDate == today) prefs.getInt("pages_read_today", 0) else 0
        return AyatUserState(
            themeIndex = prefs.getInt("theme_index", 0).coerceIn(0, 6),
            fontScale = prefs.getFloat("font_scale", 1.0f).coerceIn(0.85f, 1.35f),
            quranFontSize = prefs.getFloat("quran_font_size", 24f).coerceIn(18f, 38f),
            lastReadPage = prefs.getInt("last_read_page", 1).coerceIn(1, 604),
            bookmarkPage = prefs.getInt("bookmark_page", 1).coerceIn(1, 604),
            totalXp = prefs.getInt("total_xp", 0),
            streakDays = prefs.getInt("streak_days", 0),
            lastWirdDate = prefs.getString("last_wird_date", "") ?: "",
            dailyPagesGoal = prefs.getInt("daily_pages_goal", 4).coerceIn(1, 40),
            pagesReadToday = pagesToday,
            reflectedIds = prefs.getStringSet("reflected_ids", emptySet())?.toSet().orEmpty(),
            favoriteAyahKeys = prefs.getStringSet("fav_ayahs", emptySet())?.toSet().orEmpty(),
            favoriteHadithIds = prefs.getStringSet("fav_hadiths", emptySet())?.toSet().orEmpty(),
            answeredQuizIds = prefs.getStringSet("answered_quizzes", emptySet())?.toSet().orEmpty(),
            reciterId = prefs.getString("reciter_id", "alafasy") ?: "alafasy",
            tasbihCount = prefs.getInt("tasbih_count", 0),
            tasbihTotal = prefs.getInt("tasbih_total", 0),
            tasbihDhikrIndex = prefs.getInt("tasbih_dhikr_idx", 0),
            tasbihTarget = prefs.getInt("tasbih_target", 33),
            notifEnabled = prefs.getBoolean("notif_enabled", false),
            notifIntervalMinutes = prefs.getInt("notif_interval_min", 120),
            notifHour = prefs.getInt("notif_hour", 8),
            notifMinute = prefs.getInt("notif_minute", 0),
            quietStartHour = prefs.getInt("quiet_start", 23),
            quietEndHour = prefs.getInt("quiet_end", 6)
        )
    }

    private fun update(block: (AyatUserState) -> AyatUserState) {
        val next = block(_state.value)
        _state.value = next
        val today = todayKey()
        prefs.edit()
            .putInt("theme_index", next.themeIndex)
            .putFloat("font_scale", next.fontScale)
            .putFloat("quran_font_size", next.quranFontSize)
            .putInt("last_read_page", next.lastReadPage)
            .putInt("bookmark_page", next.bookmarkPage)
            .putInt("total_xp", next.totalXp)
            .putInt("streak_days", next.streakDays)
            .putString("last_wird_date", next.lastWirdDate)
            .putInt("daily_pages_goal", next.dailyPagesGoal)
            .putString("pages_date", today)
            .putInt("pages_read_today", next.pagesReadToday)
            .putStringSet("reflected_ids", next.reflectedIds)
            .putStringSet("fav_ayahs", next.favoriteAyahKeys)
            .putStringSet("fav_hadiths", next.favoriteHadithIds)
            .putStringSet("answered_quizzes", next.answeredQuizIds)
            .putString("reciter_id", next.reciterId)
            .putInt("tasbih_count", next.tasbihCount)
            .putInt("tasbih_total", next.tasbihTotal)
            .putInt("tasbih_dhikr_idx", next.tasbihDhikrIndex)
            .putInt("tasbih_target", next.tasbihTarget)
            .putBoolean("notif_enabled", next.notifEnabled)
            .putInt("notif_interval_min", next.notifIntervalMinutes)
            .putInt("notif_hour", next.notifHour)
            .putInt("notif_minute", next.notifMinute)
            .putInt("quiet_start", next.quietStartHour)
            .putInt("quiet_end", next.quietEndHour)
            .apply()
    }

    fun setTheme(index: Int) = update { it.copy(themeIndex = index.coerceIn(0, 6)) }
    fun setFontScale(scale: Float) = update { it.copy(fontScale = scale.coerceIn(0.85f, 1.35f)) }
    fun setQuranFontSize(size: Float) = update { it.copy(quranFontSize = size.coerceIn(18f, 38f)) }
    fun setReciter(id: String) = update { it.copy(reciterId = id) }
    fun setDailyGoal(pages: Int) = update { it.copy(dailyPagesGoal = pages.coerceIn(1, 40)) }

    fun saveLastPage(page: Int) = update { it.copy(lastReadPage = page.coerceIn(1, 604)) }
    fun saveBookmark(page: Int) = update { it.copy(bookmarkPage = page.coerceIn(1, 604)) }

    fun addWirdProgress(pagesDelta: Int = 1) = update { cur ->
        val today = todayKey()
        val newPages = (cur.pagesReadToday + pagesDelta).coerceAtLeast(0)
        val completedNow = cur.lastWirdDate != today && newPages >= cur.dailyPagesGoal
        cur.copy(
            pagesReadToday = newPages,
            lastWirdDate = if (completedNow) today else cur.lastWirdDate,
            streakDays = if (completedNow) cur.streakDays + 1 else cur.streakDays,
            totalXp = cur.totalXp + (if (completedNow) 50 else 5)
        )
    }

    fun markReflected(itemId: String) = update { cur ->
        if (itemId in cur.reflectedIds) cur
        else cur.copy(reflectedIds = cur.reflectedIds + itemId, totalXp = cur.totalXp + 15)
    }

    fun toggleFavoriteAyah(key: String) = update { cur ->
        val next = if (key in cur.favoriteAyahKeys) cur.favoriteAyahKeys - key else cur.favoriteAyahKeys + key
        cur.copy(favoriteAyahKeys = next)
    }

    fun toggleFavoriteHadith(id: String) = update { cur ->
        val next = if (id in cur.favoriteHadithIds) cur.favoriteHadithIds - id else cur.favoriteHadithIds + id
        cur.copy(favoriteHadithIds = next)
    }

    fun markQuizAnswered(questionId: String, earnedXp: Int) = update { cur ->
        if (questionId in cur.answeredQuizIds) cur
        else cur.copy(answeredQuizIds = cur.answeredQuizIds + questionId, totalXp = cur.totalXp + earnedXp)
    }

    fun incrementTasbih() = update { cur ->
        val nextCount = if (cur.tasbihCount + 1 >= cur.tasbihTarget) 0 else cur.tasbihCount + 1
        val completedCycle = nextCount == 0
        cur.copy(
            tasbihCount = nextCount,
            tasbihTotal = cur.tasbihTotal + 1,
            totalXp = cur.totalXp + (if (completedCycle) 10 else 0)
        )
    }

    fun resetTasbih() = update { it.copy(tasbihCount = 0) }
    fun setTasbihDhikr(index: Int) = update { it.copy(tasbihDhikrIndex = index, tasbihCount = 0) }
    fun setTasbihTarget(target: Int) = update { it.copy(tasbihTarget = target.coerceIn(1, 10000), tasbihCount = 0) }

    fun setNotifications(enabled: Boolean, intervalMinutes: Int, hour: Int, minute: Int) = update {
        it.copy(
            notifEnabled = enabled,
            notifIntervalMinutes = intervalMinutes,
            notifHour = hour,
            notifMinute = minute
        )
    }
}
