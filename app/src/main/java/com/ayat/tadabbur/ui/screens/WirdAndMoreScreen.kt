package com.ayat.tadabbur.ui.screens

import android.widget.Toast
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.Palette
import androidx.compose.material.icons.rounded.Quiz
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Remove
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.TouchApp
import androidx.compose.material.icons.rounded.TrendingUp
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ayat.tadabbur.data.ArabicText
import com.ayat.tadabbur.data.AyatRepository
import com.ayat.tadabbur.data.AyatUserState
import com.ayat.tadabbur.data.QuizQuestion
import com.ayat.tadabbur.data.ReciterInfo
import com.ayat.tadabbur.ui.components.AyatCard
import com.ayat.tadabbur.ui.components.AyatProgressRing
import com.ayat.tadabbur.ui.theme.AYAT_THEMES
import com.ayat.tadabbur.ui.theme.LocalAyatPalette

private val TASBIH_DHIKRS = listOf(
    "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
    "الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ",
    "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ",
    "اللَّهُ أَكْبَرُ",
    "أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ وَأَتُوبُ إِلَيْهِ",
    "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ"
)

@Composable
fun WirdAndMoreScreen(
    repository: AyatRepository,
    userState: AyatUserState,
    onAddWirdPage: (Int) -> Unit,
    onSetDailyGoal: (Int) -> Unit,
    onIncrementTasbih: () -> Unit,
    onResetTasbih: () -> Unit,
    onSelectDhikr: (Int) -> Unit,
    onSelectTarget: (Int) -> Unit,
    onQuizAnswered: (String, Int) -> Unit,
    onSetTheme: (Int) -> Unit,
    onSetFontScale: (Float) -> Unit,
    onSetQuranFontSize: (Float) -> Unit,
    onSelectReciter: (String) -> Unit,
    onToggleNotifications: (Boolean, Int, Int, Int) -> Unit,
    onTestNotification: () -> Unit
) {
    val palette = LocalAyatPalette.current
    val haptic = LocalHapticFeedback.current
    val context = LocalContext.current

    var subTab by remember { mutableIntStateOf(0) }
    var questions by remember { mutableStateOf<List<QuizQuestion>>(emptyList()) }
    var reciters by remember { mutableStateOf<List<ReciterInfo>>(emptyList()) }
    var quizIndex by remember { mutableIntStateOf(0) }
    var selectedOption by remember { mutableStateOf<Int?>(null) }

    LaunchedEffect(Unit) {
        questions = repository.getQuizzes().second
        reciters = repository.getReciters()
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.bg)
    ) {
        TabRow(
            selectedTabIndex = subTab,
            containerColor = palette.surface,
            contentColor = palette.primary
        ) {
            Tab(selected = subTab == 0, onClick = { subTab = 0 }, text = { Text("الورد") }, icon = { Icon(Icons.Rounded.TrendingUp, null, modifier = Modifier.size(18.dp)) })
            Tab(selected = subTab == 1, onClick = { subTab = 1 }, text = { Text("المسبحة") }, icon = { Icon(Icons.Rounded.TouchApp, null, modifier = Modifier.size(18.dp)) })
            Tab(selected = subTab == 2, onClick = { subTab = 2 }, text = { Text("المسابقة") }, icon = { Icon(Icons.Rounded.Quiz, null, modifier = Modifier.size(18.dp)) })
            Tab(selected = subTab == 3, onClick = { subTab = 3 }, text = { Text("الإعدادات") }, icon = { Icon(Icons.Rounded.Settings, null, modifier = Modifier.size(18.dp)) })
        }

        when (subTab) {
            0 -> {
                // Daily Wird & Stats
                val progress = if (userState.dailyPagesGoal > 0) {
                    userState.pagesReadToday.toFloat() / userState.dailyPagesGoal.toFloat()
                } else 0f
                val level = (userState.totalXp / 150) + 1
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp, 14.dp, 16.dp, 24.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    item {
                        AyatCard {
                            Column(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                Text("الورد القرآني اليومي", style = MaterialTheme.typography.titleLarge, color = palette.textPrimary)
                                AyatProgressRing(progress = progress, size = 148.dp, strokeWidth = 12.dp) {
                                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                        Text(
                                            text = "${ArabicText.toArabicDigits(userState.pagesReadToday)} / ${ArabicText.toArabicDigits(userState.dailyPagesGoal)}",
                                            style = MaterialTheme.typography.headlineMedium,
                                            color = palette.accent
                                        )
                                        Text("صفحة اليوم", style = MaterialTheme.typography.labelMedium, color = palette.textSecondary)
                                    }
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                    Button(
                                        onClick = {
                                            haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                            onAddWirdPage(1)
                                        },
                                        colors = ButtonDefaults.buttonColors(containerColor = palette.primary, contentColor = Color.White)
                                    ) {
                                        Icon(Icons.Rounded.Add, null, modifier = Modifier.size(18.dp))
                                        Spacer(modifier = Modifier.width(4.dp))
                                        Text("سجّل صفحة")
                                    }
                                    OutlinedButton(onClick = { onAddWirdPage(4) }) {
                                        Text("+٤ صفحات (ربع)")
                                    }
                                }
                            }
                        }
                    }

                    item {
                        AyatCard {
                            Text("هدف الصفحات اليومي", style = MaterialTheme.typography.titleMedium, color = palette.textPrimary)
                            Spacer(modifier = Modifier.height(8.dp))
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                IconButton(onClick = { onSetDailyGoal(userState.dailyPagesGoal - 1) }) {
                                    Icon(Icons.Rounded.Remove, contentDescription = "نقصان", tint = palette.accent)
                                }
                                Text(
                                    text = "${ArabicText.toArabicDigits(userState.dailyPagesGoal)} صفحات يومياً",
                                    style = MaterialTheme.typography.titleLarge,
                                    color = palette.accent
                                )
                                IconButton(onClick = { onSetDailyGoal(userState.dailyPagesGoal + 1) }) {
                                    Icon(Icons.Rounded.Add, contentDescription = "زيادة", tint = palette.accent)
                                }
                            }
                        }
                    }

                    item {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            StatCard("النقاط", ArabicText.toArabicDigits(userState.totalXp), palette.accent, Modifier.weight(1f))
                            StatCard("الاستمرارية", "${ArabicText.toArabicDigits(userState.streakDays)} يوم", palette.primary, Modifier.weight(1f))
                            StatCard("المستوى", ArabicText.toArabicDigits(level), palette.accent, Modifier.weight(1f))
                        }
                    }

                    item {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            StatCard("تأملات مكتملة", ArabicText.toArabicDigits(userState.reflectedIds.size), palette.primary, Modifier.weight(1f))
                            StatCard("إجمالي التسبيح", ArabicText.toArabicDigits(userState.tasbihTotal), palette.accent, Modifier.weight(1f))
                        }
                    }
                }
            }

            1 -> {
                // Interactive Smart Tasbih
                val activeDhikr = TASBIH_DHIKRS.getOrElse(userState.tasbihDhikrIndex) { TASBIH_DHIKRS[0] }
                val progress = if (userState.tasbihTarget > 0) {
                    userState.tasbihCount.toFloat() / userState.tasbihTarget.toFloat()
                } else 0f
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(16.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        TASBIH_DHIKRS.forEachIndexed { idx, dhikr ->
                            FilterChip(
                                selected = idx == userState.tasbihDhikrIndex,
                                onClick = { onSelectDhikr(idx) },
                                label = { Text(dhikr, maxLines = 1) },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = palette.primary,
                                    selectedLabelColor = Color.White,
                                    containerColor = palette.surface
                                )
                            )
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf(33, 99, 100, 1000).forEach { target ->
                            FilterChip(
                                selected = userState.tasbihTarget == target,
                                onClick = { onSelectTarget(target) },
                                label = { Text(ArabicText.toArabicDigits(target)) },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = palette.accent,
                                    selectedLabelColor = Color(0xFF1A1408)
                                )
                            )
                        }
                    }

                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = activeDhikr,
                        style = MaterialTheme.typography.titleLarge,
                        color = palette.textPrimary,
                        textAlign = TextAlign.Center
                    )

                    Box(
                        modifier = Modifier
                            .size(210.dp)
                            .clip(CircleShape)
                            .background(palette.surface)
                            .clickable {
                                haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                                onIncrementTasbih()
                            },
                        contentAlignment = Alignment.Center
                    ) {
                        AyatProgressRing(progress = progress, size = 200.dp, strokeWidth = 14.dp) {
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Text(
                                    text = ArabicText.toArabicDigits(userState.tasbihCount),
                                    fontSize = 48.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = palette.accent
                                )
                                Text(
                                    text = "من ${ArabicText.toArabicDigits(userState.tasbihTarget)} • اضغط للتسبيح",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = palette.textSecondary
                                )
                            }
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        OutlinedButton(onClick = onResetTasbih) {
                            Icon(Icons.Rounded.Refresh, null, modifier = Modifier.size(18.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("تصفير")
                        }
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = palette.surfaceElevated,
                            border = BorderStroke(1.dp, palette.border)
                        ) {
                            Text(
                                text = "الإجمالي: ${ArabicText.toArabicDigits(userState.tasbihTotal)}",
                                style = MaterialTheme.typography.titleMedium,
                                color = palette.primary,
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp)
                            )
                        }
                    }
                }
            }

            2 -> {
                // Islamic & Quranic Quizzes
                if (questions.isEmpty()) {
                    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        Text("لا توجد أسئلة متاحة حالياً.", color = palette.textSecondary)
                    }
                } else {
                    val q = questions[quizIndex % questions.size]
                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(16.dp, 14.dp, 16.dp, 24.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            AyatCard {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = "السؤال ${ArabicText.toArabicDigits((quizIndex % questions.size) + 1)} من ${ArabicText.toArabicDigits(questions.size)}",
                                        style = MaterialTheme.typography.labelMedium,
                                        color = palette.accent,
                                        fontWeight = FontWeight.Bold
                                    )
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                        Icon(Icons.Rounded.Star, null, tint = palette.accent, modifier = Modifier.size(16.dp))
                                        Text("+${ArabicText.toArabicDigits(q.xpReward)}", color = palette.accent, fontWeight = FontWeight.Bold)
                                    }
                                }
                                Spacer(modifier = Modifier.height(10.dp))
                                Text(q.question, style = MaterialTheme.typography.titleLarge, color = palette.textPrimary)
                                Spacer(modifier = Modifier.height(12.dp))
                                q.options.forEachIndexed { idx, opt ->
                                    val chosen = selectedOption
                                    val bgColor = when {
                                        chosen == null -> palette.surfaceElevated
                                        idx == q.correctIndex -> palette.success.copy(alpha = 0.25f)
                                        idx == chosen -> Color(0xFFE06C65).copy(alpha = 0.25f)
                                        else -> palette.surfaceElevated
                                    }
                                    val borderCol = when {
                                        chosen == null -> palette.border
                                        idx == q.correctIndex -> palette.success
                                        idx == chosen -> Color(0xFFE06C65)
                                        else -> palette.border
                                    }
                                    Surface(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .padding(vertical = 4.dp)
                                            .clickable(enabled = chosen == null) {
                                                selectedOption = idx
                                                if (idx == q.correctIndex) {
                                                    onQuizAnswered(q.id, q.xpReward)
                                                }
                                            },
                                        shape = RoundedCornerShape(12.dp),
                                        color = bgColor,
                                        border = BorderStroke(1.dp, borderCol)
                                    ) {
                                        Text(
                                            text = opt,
                                            style = MaterialTheme.typography.bodyLarge,
                                            color = palette.textPrimary,
                                            modifier = Modifier.padding(14.dp)
                                        )
                                    }
                                }
                                if (selectedOption != null) {
                                    Spacer(modifier = Modifier.height(10.dp))
                                    DetailBlock(
                                        title = if (selectedOption == q.correctIndex) "إجابة صحيحة! أحسنت" else "الإجابة الصحيحة موضّحة أدناه",
                                        body = q.explanation
                                    )
                                    Spacer(modifier = Modifier.height(10.dp))
                                    Button(
                                        onClick = {
                                            selectedOption = null
                                            quizIndex = (quizIndex + 1) % questions.size
                                        },
                                        modifier = Modifier.fillMaxWidth(),
                                        colors = ButtonDefaults.buttonColors(containerColor = palette.primary, contentColor = Color.White)
                                    ) {
                                        Text("السؤال التالي")
                                    }
                                }
                            }
                        }
                    }
                }
            }

            3 -> {
                // Settings: 7 Themes, Font Sizes, Native Notifications, 10 Reciters
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp, 14.dp, 16.dp, 28.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        AyatCard {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Icon(Icons.Rounded.Palette, null, tint = palette.accent)
                                Text("الثيمات الإسلامية (٧)", style = MaterialTheme.typography.titleMedium, color = palette.textPrimary, fontWeight = FontWeight.Bold)
                            }
                            Spacer(modifier = Modifier.height(10.dp))
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .horizontalScroll(rememberScrollState()),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                AYAT_THEMES.forEachIndexed { idx, theme ->
                                    val active = idx == userState.themeIndex
                                    Surface(
                                        modifier = Modifier.clickable { onSetTheme(idx) },
                                        shape = RoundedCornerShape(12.dp),
                                        color = theme.surface,
                                        border = BorderStroke(if (active) 2.5.dp else 1.dp, if (active) palette.accent else theme.border)
                                    ) {
                                        Row(
                                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                                        ) {
                                            Box(
                                                modifier = Modifier
                                                    .size(16.dp)
                                                    .clip(CircleShape)
                                                    .background(theme.primary)
                                            )
                                            Text(theme.name, color = theme.textPrimary, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                                        }
                                    }
                                }
                            }
                        }
                    }

                    item {
                        AyatCard {
                            Text("حجم خط التطبيق (${(userState.fontScale * 100).toInt()}%)", style = MaterialTheme.typography.titleMedium, color = palette.textPrimary)
                            Slider(
                                value = userState.fontScale,
                                onValueChange = onSetFontScale,
                                valueRange = 0.85f..1.3f,
                                colors = SliderDefaults.colors(thumbColor = palette.accent, activeTrackColor = palette.primary)
                            )
                            Spacer(modifier = Modifier.height(6.dp))
                            Text("حجم خط المصحف (${userState.quranFontSize.toInt()} sp)", style = MaterialTheme.typography.titleMedium, color = palette.textPrimary)
                            Slider(
                                value = userState.quranFontSize,
                                onValueChange = onSetQuranFontSize,
                                valueRange = 18f..36f,
                                colors = SliderDefaults.colors(thumbColor = palette.accent, activeTrackColor = palette.primary)
                            )
                        }
                    }

                    item {
                        AyatCard {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Icon(Icons.Rounded.NotificationsActive, null, tint = palette.accent)
                                    Column {
                                        Text("إشعارات التدبّر والورد", style = MaterialTheme.typography.titleMedium, color = palette.textPrimary, fontWeight = FontWeight.Bold)
                                        Text("تنبيهات أندرويد أصلية بدون إنترنت", style = MaterialTheme.typography.labelMedium, color = palette.textSecondary)
                                    }
                                }
                                Switch(
                                    checked = userState.notifEnabled,
                                    onCheckedChange = { enabled ->
                                        onToggleNotifications(enabled, userState.notifIntervalMinutes, userState.notifHour, userState.notifMinute)
                                    }
                                )
                            }
                            Spacer(modifier = Modifier.height(8.dp))
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                listOf(60 to "كل ساعة", 120 to "كل ساعتين", 240 to "كل ٤ ساعات", 720 to "مرتين يومياً").forEach { (mins, label) ->
                                    FilterChip(
                                        selected = userState.notifIntervalMinutes == mins,
                                        onClick = {
                                            onToggleNotifications(userState.notifEnabled, mins, userState.notifHour, userState.notifMinute)
                                        },
                                        label = { Text(label) }
                                    )
                                }
                            }
                            Spacer(modifier = Modifier.height(8.dp))
                            OutlinedButton(
                                onClick = {
                                    onTestNotification()
                                    Toast.makeText(context, "تم إرسال إشعار تجريبي", Toast.LENGTH_SHORT).show()
                                },
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Text("تجربة الإشعار الآن")
                            }
                        }
                    }

                    item {
                        AyatCard {
                            Text("القارئ المفضّل للتلاوة", style = MaterialTheme.typography.titleMedium, color = palette.textPrimary, fontWeight = FontWeight.Bold)
                            Spacer(modifier = Modifier.height(8.dp))
                            reciters.forEach { r ->
                                val active = r.id == userState.reciterId
                                Surface(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(vertical = 3.dp)
                                        .clickable { onSelectReciter(r.id) },
                                    shape = RoundedCornerShape(12.dp),
                                    color = if (active) palette.primary.copy(alpha = 0.16f) else palette.surfaceElevated,
                                    border = BorderStroke(1.dp, if (active) palette.primary else palette.border)
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(r.name, style = MaterialTheme.typography.titleMedium, color = palette.textPrimary)
                                            Text(r.style, style = MaterialTheme.typography.labelMedium, color = palette.textSecondary)
                                        }
                                        if (active) Icon(Icons.Rounded.CheckCircle, null, tint = palette.primary)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun StatCard(label: String, value: String, color: Color, modifier: Modifier) {
    val palette = LocalAyatPalette.current
    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(16.dp),
        color = palette.surface,
        border = BorderStroke(1.dp, color.copy(alpha = 0.35f))
    ) {
        Column(
            modifier = Modifier.padding(vertical = 14.dp, horizontal = 10.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            Text(value, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = color)
            Text(label, style = MaterialTheme.typography.labelMedium, color = palette.textSecondary)
        }
    }
}
