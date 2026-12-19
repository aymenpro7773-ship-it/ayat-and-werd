package com.ayat.tadabbur.ui.screens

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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.FavoriteBorder
import androidx.compose.material.icons.rounded.MenuBook
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ayat.tadabbur.data.ArabicText
import com.ayat.tadabbur.data.AyatRepository
import com.ayat.tadabbur.data.AyatUserState
import com.ayat.tadabbur.data.ContemplationItem
import com.ayat.tadabbur.data.LifeSituationGuide
import com.ayat.tadabbur.ui.components.AyatCard
import com.ayat.tadabbur.ui.components.AyatVerseBox
import com.ayat.tadabbur.ui.components.copyArabicText
import com.ayat.tadabbur.ui.components.shareArabicText
import com.ayat.tadabbur.ui.theme.LocalAyatPalette

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TodayScreen(
    repository: AyatRepository,
    userState: AyatUserState,
    onMarkReflected: (String) -> Unit,
    onPlayAyah: (Int, Int, String) -> Unit,
    onNavigateTab: (Int) -> Unit
) {
    val palette = LocalAyatPalette.current
    val context = LocalContext.current

    var categories by remember { mutableStateOf<List<String>>(emptyList()) }
    var items by remember { mutableStateOf<List<ContemplationItem>>(emptyList()) }
    var wisdomGuides by remember { mutableStateOf<List<LifeSituationGuide>>(emptyList()) }
    var loading by remember { mutableStateOf(true) }
    var selectedCategory by remember { mutableStateOf("الكل") }
    var activeItem by remember { mutableStateOf<ContemplationItem?>(null) }
    var activeWisdom by remember { mutableStateOf<LifeSituationGuide?>(null) }

    LaunchedEffect(Unit) {
        val (cats, list) = repository.getContemplation()
        categories = listOf("الكل") + cats
        items = list
        wisdomGuides = repository.getWisdomGuides()
        loading = false
    }

    val filtered = remember(items, selectedCategory) {
        if (selectedCategory == "الكل") items else items.filter { it.category == selectedCategory }
    }

    if (loading) {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            CircularProgressIndicator(color = palette.primary)
        }
        return
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.bg),
        contentPadding = PaddingValues(16.dp, 14.dp, 16.dp, 28.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(22.dp),
                color = Color.Transparent
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(
                            Brush.linearGradient(
                                listOf(
                                    palette.primary.copy(alpha = 0.24f),
                                    palette.surfaceElevated,
                                    palette.accent.copy(alpha = 0.16f)
                                )
                            )
                        )
                        .padding(18.dp)
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = "آيات — تدبّر في لحظة",
                                    style = MaterialTheme.typography.headlineMedium,
                                    color = palette.textPrimary
                                )
                                Text(
                                    text = "قصص تشبيهية وتفسير وأقوال علماء بلا إنترنت",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = palette.textSecondary
                                )
                            }
                            Surface(
                                shape = RoundedCornerShape(14.dp),
                                color = palette.accent.copy(alpha = 0.2f),
                                border = BorderStroke(1.dp, palette.accent.copy(alpha = 0.5f))
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                                ) {
                                    Icon(
                                        Icons.Rounded.Star,
                                        contentDescription = null,
                                        tint = palette.accent,
                                        modifier = Modifier.size(16.dp)
                                    )
                                    Text(
                                        text = "${ArabicText.toArabicDigits(userState.totalXp)} نقطة",
                                        style = MaterialTheme.typography.labelMedium,
                                        fontWeight = FontWeight.Bold,
                                        color = palette.accent
                                    )
                                }
                            }
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            QuickPill("المصحف", Modifier.weight(1f), palette.primary) { onNavigateTab(1) }
                            QuickPill("الحديث", Modifier.weight(1f), palette.accent) { onNavigateTab(2) }
                            QuickPill("الأنبياء", Modifier.weight(1f), palette.primary) { onNavigateTab(3) }
                            QuickPill("الورد", Modifier.weight(1f), palette.accent) { onNavigateTab(4) }
                        }
                    }
                }
            }
        }

        if (wisdomGuides.isNotEmpty()) {
            item {
                Text(
                    text = "القرآن يغنينا — حسب حالتك اليوم",
                    style = MaterialTheme.typography.titleLarge,
                    color = palette.textPrimary
                )
            }
            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    wisdomGuides.forEach { guide ->
                        Surface(
                            modifier = Modifier
                                .width(220.dp)
                                .clickable { activeWisdom = guide },
                            shape = RoundedCornerShape(16.dp),
                            color = palette.surface,
                            border = BorderStroke(1.dp, palette.accent.copy(alpha = 0.35f))
                        ) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Icon(
                                        Icons.Rounded.FavoriteBorder,
                                        contentDescription = null,
                                        tint = palette.accent,
                                        modifier = Modifier.size(16.dp)
                                    )
                                    Text(
                                        text = guide.stateLabel,
                                        style = MaterialTheme.typography.labelMedium,
                                        fontWeight = FontWeight.Bold,
                                        color = palette.accent
                                    )
                                }
                                Text(
                                    text = guide.headline,
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = palette.textPrimary,
                                    maxLines = 2
                                )
                                Text(
                                    text = "${guide.surahName} • آية ${ArabicText.toArabicDigits(guide.ayahNumber)}",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = palette.textSecondary
                                )
                            }
                        }
                    }
                }
            }
        }

        item {
            Text(
                text = "وقفات التدبّر اليومي (${ArabicText.toArabicDigits(filtered.size)})",
                style = MaterialTheme.typography.titleLarge,
                color = palette.textPrimary
            )
            Spacer(modifier = Modifier.height(6.dp))
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                categories.forEach { cat ->
                    val selected = cat == selectedCategory
                    FilterChip(
                        selected = selected,
                        onClick = { selectedCategory = cat },
                        label = { Text(cat, fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = palette.primary,
                            selectedLabelColor = Color.White,
                            containerColor = palette.surface,
                            labelColor = palette.textSecondary
                        )
                    )
                }
            }
        }

        items(filtered, key = { it.id }) { item ->
            val reflected = item.id in userState.reflectedIds
            AyatCard(onClick = { activeItem = item }) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Surface(
                        shape = RoundedCornerShape(10.dp),
                        color = palette.primary.copy(alpha = 0.14f)
                    ) {
                        Text(
                            text = item.category,
                            style = MaterialTheme.typography.labelMedium,
                            color = palette.primary,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                        )
                    }
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        if (reflected) {
                            Icon(
                                Icons.Rounded.CheckCircle,
                                contentDescription = "تم التدبّر",
                                tint = palette.success,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                        Text(
                            text = "${item.surahName} : ${ArabicText.toArabicDigits(item.ayahNumber)}",
                            style = MaterialTheme.typography.labelMedium,
                            color = palette.textSecondary
                        )
                    }
                }
                Spacer(modifier = Modifier.height(10.dp))
                AyatVerseBox(text = item.quranText, fontSizeSp = 19f)
                Spacer(modifier = Modifier.height(10.dp))
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Icon(
                        Icons.Rounded.AutoAwesome,
                        contentDescription = null,
                        tint = palette.accent,
                        modifier = Modifier.size(18.dp)
                    )
                    Text(
                        text = item.storyTitle,
                        style = MaterialTheme.typography.titleMedium,
                        color = palette.textPrimary,
                        fontWeight = FontWeight.Bold
                    )
                }
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = item.storyHook,
                    style = MaterialTheme.typography.bodyMedium,
                    color = palette.textSecondary,
                    maxLines = 2
                )
            }
        }
    }

    activeItem?.let { item ->
        val reflected = item.id in userState.reflectedIds
        ModalBottomSheet(
            onDismissRequest = { activeItem = null },
            sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
            containerColor = palette.surface
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 18.dp, vertical = 8.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(
                    text = item.storyTitle,
                    style = MaterialTheme.typography.titleLarge,
                    color = palette.textPrimary
                )
                Text(
                    text = "${item.surahName} • الآية ${ArabicText.toArabicDigits(item.ayahNumber)}",
                    style = MaterialTheme.typography.labelMedium,
                    color = palette.accent
                )
                AyatVerseBox(text = item.quranText, fontSizeSp = 21f)
                DetailBlock("القصة التشبيهية", item.storyHook)
                DetailBlock("التفسير المبسط", item.simplifiedTafsir)
                DetailBlock("من أقوال العلماء (${item.scholarName})", "«${item.scholarQuote}»")
                DetailBlock("خطوة عملية اليوم", item.practicalAction)
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(
                        onClick = {
                            onMarkReflected(item.id)
                            activeItem = null
                        },
                        modifier = Modifier.weight(1f),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = if (reflected) palette.success else palette.primary,
                            contentColor = Color.White
                        )
                    ) {
                        Icon(Icons.Rounded.CheckCircle, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(if (reflected) "تم التدبّر" else "أتممت التدبّر (+15)")
                    }
                    OutlinedButton(
                        onClick = {
                            onPlayAyah(item.surahNumber, item.ayahNumber, "${item.surahName} - آية ${item.ayahNumber}")
                        }
                    ) {
                        Icon(Icons.Rounded.PlayArrow, contentDescription = "استماع", tint = palette.accent)
                    }
                }
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.Center) {
                    IconButton(onClick = { copyArabicText(context, "${item.quranText}\n\n${item.simplifiedTafsir}") }) {
                        Icon(Icons.Rounded.ContentCopy, contentDescription = "نسخ", tint = palette.textSecondary)
                    }
                    IconButton(onClick = { shareArabicText(context, "${item.storyTitle}\n\n﴿${item.quranText}﴾\n\n${item.simplifiedTafsir}\n\n${item.practicalAction}") }) {
                        Icon(Icons.Rounded.Share, contentDescription = "مشاركة", tint = palette.textSecondary)
                    }
                }
                Spacer(modifier = Modifier.height(16.dp))
            }
        }
    }

    activeWisdom?.let { guide ->
        ModalBottomSheet(
            onDismissRequest = { activeWisdom = null },
            sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
            containerColor = palette.surface
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 18.dp, vertical = 8.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(guide.stateLabel, style = MaterialTheme.typography.labelMedium, color = palette.accent, fontWeight = FontWeight.Bold)
                Text(guide.headline, style = MaterialTheme.typography.titleLarge, color = palette.textPrimary)
                AyatVerseBox(text = guide.quranText, fontSizeSp = 21f)
                DetailBlock(guide.similarStoryTitle, guide.similarStory)
                DetailBlock("الهداية القرآنية", guide.wisdomExplanation)
                DetailBlock("خطوة الشفاء اليومية", guide.dailyRemedyStep)
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(
                        onClick = {
                            onPlayAyah(guide.surahNumber, guide.ayahNumber, "${guide.surahName} - آية ${guide.ayahNumber}")
                        },
                        modifier = Modifier.weight(1f),
                        colors = ButtonDefaults.buttonColors(containerColor = palette.primary, contentColor = Color.White)
                    ) {
                        Icon(Icons.Rounded.MenuBook, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("استماع للآية")
                    }
                    OutlinedButton(onClick = { shareArabicText(context, "${guide.stateLabel}\n﴿${guide.quranText}﴾\n\n${guide.wisdomExplanation}") }) {
                        Icon(Icons.Rounded.Share, contentDescription = "مشاركة", tint = palette.accent)
                    }
                }
                Spacer(modifier = Modifier.height(16.dp))
            }
        }
    }
}

@Composable
private fun QuickPill(label: String, modifier: Modifier, color: Color, onClick: () -> Unit) {
    Surface(
        modifier = modifier
            .clip(RoundedCornerShape(12.dp))
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(12.dp),
        color = color.copy(alpha = 0.16f),
        border = BorderStroke(1.dp, color.copy(alpha = 0.35f))
    ) {
        Box(modifier = Modifier.padding(vertical = 9.dp), contentAlignment = Alignment.Center) {
            Text(
                text = label,
                style = MaterialTheme.typography.labelMedium,
                fontWeight = FontWeight.Bold,
                color = color,
                fontSize = 12.5.sp
            )
        }
    }
}

@Composable
fun DetailBlock(title: String, body: String) {
    val palette = LocalAyatPalette.current
    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(14.dp),
        color = palette.surfaceElevated,
        border = BorderStroke(1.dp, palette.border)
    ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text(
                text = title,
                style = MaterialTheme.typography.titleMedium,
                color = palette.accent,
                fontWeight = FontWeight.Bold
            )
            Text(
                text = body,
                style = MaterialTheme.typography.bodyLarge,
                color = palette.textPrimary
            )
        }
    }
}
