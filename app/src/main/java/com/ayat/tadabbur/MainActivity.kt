package com.ayat.tadabbur

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.AutoStories
import androidx.compose.material.icons.rounded.Forum
import androidx.compose.material.icons.rounded.MenuBook
import androidx.compose.material.icons.rounded.TrendingUp
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import com.ayat.tadabbur.audio.AyatAudioPlayer
import com.ayat.tadabbur.data.AyatRepository
import com.ayat.tadabbur.data.AyatStore
import com.ayat.tadabbur.data.ReciterInfo
import com.ayat.tadabbur.notifications.AyatNotificationScheduler
import com.ayat.tadabbur.ui.components.MiniAudioPlayerBar
import com.ayat.tadabbur.ui.screens.HadithScreen
import com.ayat.tadabbur.ui.screens.MushafScreen
import com.ayat.tadabbur.ui.screens.StoriesAndTeachingsScreen
import com.ayat.tadabbur.ui.screens.TodayScreen
import com.ayat.tadabbur.ui.screens.WirdAndMoreScreen
import com.ayat.tadabbur.ui.theme.AYAT_THEMES
import com.ayat.tadabbur.ui.theme.AyatTheme
import com.ayat.tadabbur.ui.theme.LocalAyatPalette

class MainActivity : ComponentActivity() {
    private lateinit var repository: AyatRepository
    private lateinit var store: AyatStore
    private lateinit var audioPlayer: AyatAudioPlayer

    private val notifPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            val st = store.state.value
            if (st.notifEnabled) {
                AyatNotificationScheduler.schedule(this, st.notifIntervalMinutes, st.notifHour, st.notifMinute)
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        repository = AyatRepository(applicationContext)
        store = AyatStore(applicationContext)
        audioPlayer = AyatAudioPlayer()

        setContent {
            val userState by store.state.collectAsState()
            val audioState by audioPlayer.state.collectAsState()
            var selectedTab by rememberSaveable { mutableIntStateOf(0) }
            var reciters by remember { mutableStateOf<List<ReciterInfo>>(emptyList()) }

            LaunchedEffect(Unit) {
                reciters = repository.getReciters()
            }

            val activePalette = AYAT_THEMES.getOrElse(userState.themeIndex) { AYAT_THEMES[0] }
            LaunchedEffect(userState.themeIndex) {
                window.statusBarColor = activePalette.surface.toArgb()
                window.navigationBarColor = activePalette.surface.toArgb()
                val controller = WindowCompat.getInsetsController(window, window.decorView)
                controller.isAppearanceLightStatusBars = !activePalette.isDark
                controller.isAppearanceLightNavigationBars = !activePalette.isDark
            }

            AyatTheme(themeIndex = userState.themeIndex, fontScale = userState.fontScale) {
                val palette = LocalAyatPalette.current
                val currentReciter = reciters.find { it.id == userState.reciterId } ?: reciters.firstOrNull()

                val playAyah: (Int, Int, String) -> Unit = { surah, ayah, label ->
                    val r = currentReciter
                    if (r != null) {
                        audioPlayer.play(r.getAyahUrl(surah, ayah), label, r.name)
                    }
                }
                val playSurah: (Int, String) -> Unit = { surah, label ->
                    val r = currentReciter
                    if (r != null) {
                        audioPlayer.play(r.getSurahUrl(surah), label, r.name)
                    }
                }

                Scaffold(
                    containerColor = palette.bg,
                    bottomBar = {
                        Column {
                            MiniAudioPlayerBar(
                                audioState = audioState,
                                onTogglePause = { audioPlayer.togglePause() },
                                onStop = { audioPlayer.stop() }
                            )
                            NavigationBar(
                                containerColor = palette.surface,
                                tonalElevation = 4.dp
                            ) {
                                val navItems = listOf(
                                    Triple("اليوم", Icons.Rounded.AutoAwesome, 0),
                                    Triple("المصحف", Icons.Rounded.MenuBook, 1),
                                    Triple("الحديث", Icons.Rounded.Forum, 2),
                                    Triple("القصص", Icons.Rounded.AutoStories, 3),
                                    Triple("الورد", Icons.Rounded.TrendingUp, 4)
                                )
                                navItems.forEach { (label, icon, idx) ->
                                    NavigationBarItem(
                                        selected = selectedTab == idx,
                                        onClick = { selectedTab = idx },
                                        icon = { Icon(icon, contentDescription = label) },
                                        label = {
                                            Text(
                                                text = label,
                                                fontWeight = if (selectedTab == idx) FontWeight.Bold else FontWeight.Normal
                                            )
                                        },
                                        colors = NavigationBarItemDefaults.colors(
                                            selectedIconColor = palette.primary,
                                            selectedTextColor = palette.primary,
                                            indicatorColor = palette.primary.copy(alpha = 0.16f),
                                            unselectedIconColor = palette.textSecondary,
                                            unselectedTextColor = palette.textSecondary
                                        )
                                    )
                                }
                            }
                        }
                    }
                ) { innerPadding ->
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(innerPadding)
                    ) {
                        when (selectedTab) {
                            0 -> TodayScreen(
                                repository = repository,
                                userState = userState,
                                onMarkReflected = { store.markReflected(it) },
                                onPlayAyah = playAyah,
                                onNavigateTab = { selectedTab = it }
                            )
                            1 -> MushafScreen(
                                repository = repository,
                                userState = userState,
                                onSaveLastPage = { store.saveLastPage(it) },
                                onSaveBookmark = { store.saveBookmark(it) },
                                onToggleFavoriteAyah = { store.toggleFavoriteAyah(it) },
                                onPlayAyah = playAyah,
                                onPlaySurah = playSurah
                            )
                            2 -> HadithScreen(
                                repository = repository,
                                userState = userState,
                                onToggleFavoriteHadith = { store.toggleFavoriteHadith(it) }
                            )
                            3 -> StoriesAndTeachingsScreen(repository = repository)
                            4 -> WirdAndMoreScreen(
                                repository = repository,
                                userState = userState,
                                onAddWirdPage = { store.addWirdProgress(it) },
                                onSetDailyGoal = { store.setDailyGoal(it) },
                                onIncrementTasbih = { store.incrementTasbih() },
                                onResetTasbih = { store.resetTasbih() },
                                onSelectDhikr = { store.setTasbihDhikr(it) },
                                onSelectTarget = { store.setTasbihTarget(it) },
                                onQuizAnswered = { id, xp -> store.markQuizAnswered(id, xp) },
                                onSetTheme = { store.setTheme(it) },
                                onSetFontScale = { store.setFontScale(it) },
                                onSetQuranFontSize = { store.setQuranFontSize(it) },
                                onSelectReciter = { store.setReciter(it) },
                                onToggleNotifications = { enabled, mins, hour, minute ->
                                    store.setNotifications(enabled, mins, hour, minute)
                                    if (enabled) {
                                        ensureNotificationPermission()
                                        AyatNotificationScheduler.schedule(this@MainActivity, mins, hour, minute)
                                    } else {
                                        AyatNotificationScheduler.cancel(this@MainActivity)
                                    }
                                },
                                onTestNotification = {
                                    ensureNotificationPermission()
                                    AyatNotificationScheduler.showNow(
                                        this@MainActivity,
                                        "آيات — تدبّر في لحظة",
                                        "الإشعارات الأصلية تعمل بنجاح! ﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾"
                                    )
                                }
                            )
                        }
                    }
                }
            }
        }
    }

    private fun ensureNotificationPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val granted = ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) {
                notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
        }
    }

    override fun onDestroy() {
        audioPlayer.stop()
        super.onDestroy()
    }
}
