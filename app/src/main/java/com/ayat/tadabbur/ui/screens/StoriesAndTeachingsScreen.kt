package com.ayat.tadabbur.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoStories
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.School
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.ayat.tadabbur.data.AyatRepository
import com.ayat.tadabbur.data.IslamicTeachingSection
import com.ayat.tadabbur.data.ProphetStory
import com.ayat.tadabbur.ui.components.AyatCard
import com.ayat.tadabbur.ui.components.AyatVerseBox
import com.ayat.tadabbur.ui.components.copyArabicText
import com.ayat.tadabbur.ui.components.shareArabicText
import com.ayat.tadabbur.ui.theme.LocalAyatPalette

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun StoriesAndTeachingsScreen(repository: AyatRepository) {
    val palette = LocalAyatPalette.current
    val context = LocalContext.current

    var tabIndex by remember { mutableIntStateOf(0) }
    var stories by remember { mutableStateOf<List<ProphetStory>>(emptyList()) }
    var teachings by remember { mutableStateOf<List<IslamicTeachingSection>>(emptyList()) }
    var loading by remember { mutableStateOf(true) }
    var activeStory by remember { mutableStateOf<ProphetStory?>(null) }
    var selectedTeachingCategory by remember { mutableStateOf("الكل") }

    LaunchedEffect(Unit) {
        stories = repository.getProphetStories()
        teachings = repository.getIslamicTeachings()
        loading = false
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.bg)
    ) {
        TabRow(
            selectedTabIndex = tabIndex,
            containerColor = palette.surface,
            contentColor = palette.primary
        ) {
            Tab(
                selected = tabIndex == 0,
                onClick = { tabIndex = 0 },
                text = { Text("قصص الأنبياء", fontWeight = FontWeight.Bold) },
                icon = { Icon(Icons.Rounded.AutoStories, contentDescription = null, modifier = Modifier.size(18.dp)) }
            )
            Tab(
                selected = tabIndex == 1,
                onClick = { tabIndex = 1 },
                text = { Text("تعاليم إسلامية", fontWeight = FontWeight.Bold) },
                icon = { Icon(Icons.Rounded.School, contentDescription = null, modifier = Modifier.size(18.dp)) }
            )
        }

        if (loading) {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = palette.primary)
            }
            return@Column
        }

        if (tabIndex == 0) {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(16.dp, 14.dp, 16.dp, 24.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                item {
                    Text(
                        text = "قصص الأنبياء عليهم السلام",
                        style = MaterialTheme.typography.headlineMedium,
                        color = palette.textPrimary
                    )
                    Text(
                        text = "١٦ قصة متكاملة بالعبر المستفادة والأدعية القرآنية — بلا إنترنت",
                        style = MaterialTheme.typography.bodyMedium,
                        color = palette.textSecondary
                    )
                }
                items(stories, key = { it.id }) { story ->
                    AyatCard(onClick = { activeStory = story }) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = story.name,
                                style = MaterialTheme.typography.titleLarge,
                                color = palette.accent,
                                fontWeight = FontWeight.Bold
                            )
                            Surface(
                                shape = RoundedCornerShape(10.dp),
                                color = palette.primary.copy(alpha = 0.14f)
                            ) {
                                Text(
                                    text = story.era,
                                    style = MaterialTheme.typography.labelMedium,
                                    color = palette.primary,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                                )
                            }
                        }
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(story.title, style = MaterialTheme.typography.titleMedium, color = palette.textPrimary)
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = story.story,
                            style = MaterialTheme.typography.bodyMedium,
                            color = palette.textSecondary,
                            maxLines = 3
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(story.quranRef, style = MaterialTheme.typography.labelMedium, color = palette.primary)
                    }
                }
            }
        } else {
            val teachingCats = remember(teachings) { listOf("الكل") + teachings.map { it.category }.distinct() }
            val filteredTeachings = remember(teachings, selectedTeachingCategory) {
                if (selectedTeachingCategory == "الكل") teachings
                else teachings.filter { it.category == selectedTeachingCategory }
            }
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(16.dp, 14.dp, 16.dp, 24.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                item {
                    Text(
                        text = "تعاليم إسلامية وأدعية يومية",
                        style = MaterialTheme.typography.headlineMedium,
                        color = palette.textPrimary
                    )
                    Text(
                        text = "أركان الإسلام والإيمان والفقه الميسّر والأخلاق وأذكار اليوم والليلة",
                        style = MaterialTheme.typography.bodyMedium,
                        color = palette.textSecondary
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        teachingCats.forEach { cat ->
                            FilterChip(
                                selected = cat == selectedTeachingCategory,
                                onClick = { selectedTeachingCategory = cat },
                                label = { Text(cat, fontWeight = FontWeight.Bold) },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = palette.primary,
                                    selectedLabelColor = Color.White,
                                    containerColor = palette.surface
                                )
                            )
                        }
                    }
                }
                items(filteredTeachings, key = { it.id }) { section ->
                    AyatCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(section.category, style = MaterialTheme.typography.labelMedium, color = palette.primary, fontWeight = FontWeight.Bold)
                                Text(section.title, style = MaterialTheme.typography.titleLarge, color = palette.textPrimary)
                                Text(section.subtitle, style = MaterialTheme.typography.bodyMedium, color = palette.textSecondary)
                            }
                            IconButton(onClick = {
                                val text = buildString {
                                    appendLine(section.title)
                                    appendLine()
                                    section.items.forEach {
                                        appendLine("• ${it.heading}: ${it.body}")
                                    }
                                }
                                shareArabicText(context, text)
                            }) {
                                Icon(Icons.Rounded.Share, contentDescription = "مشاركة", tint = palette.accent)
                            }
                        }
                        Spacer(modifier = Modifier.height(10.dp))
                        section.items.forEach { entry ->
                            Surface(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(vertical = 4.dp),
                                shape = RoundedCornerShape(12.dp),
                                color = palette.surfaceElevated,
                                border = BorderStroke(1.dp, palette.border)
                            ) {
                                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                    Text(entry.heading, style = MaterialTheme.typography.titleMedium, color = palette.accent, fontWeight = FontWeight.Bold)
                                    Text(entry.body, style = MaterialTheme.typography.bodyMedium, color = palette.textPrimary)
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    activeStory?.let { story ->
        ModalBottomSheet(
            onDismissRequest = { activeStory = null },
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
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(story.name, style = MaterialTheme.typography.headlineMedium, color = palette.accent)
                        Text("${story.title} • ${story.quranRef}", style = MaterialTheme.typography.labelMedium, color = palette.textSecondary)
                    }
                    Row {
                        IconButton(onClick = { copyArabicText(context, "${story.name}\n${story.story}\n\nالدعاء: ${story.dua}") }) {
                            Icon(Icons.Rounded.ContentCopy, contentDescription = "نسخ", tint = palette.textSecondary)
                        }
                        IconButton(onClick = { shareArabicText(context, "${story.name} — ${story.title}\n\n${story.keyVerse}\n\n${story.story}\n\nالدعاء:\n${story.dua}") }) {
                            Icon(Icons.Rounded.Share, contentDescription = "مشاركة", tint = palette.accent)
                        }
                    }
                }
                AyatVerseBox(text = story.keyVerse, fontSizeSp = 19f)
                DetailBlock("القصة الكاملة", story.story)
                Surface(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(14.dp),
                    color = palette.surfaceElevated,
                    border = BorderStroke(1.dp, palette.border)
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("العِبر والدروس المستفادة", style = MaterialTheme.typography.titleMedium, color = palette.primary, fontWeight = FontWeight.Bold)
                        story.lessons.forEach { lesson ->
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.Top) {
                                Icon(Icons.Rounded.CheckCircle, contentDescription = null, tint = palette.primary, modifier = Modifier.size(18.dp))
                                Text(lesson, style = MaterialTheme.typography.bodyMedium, color = palette.textPrimary)
                            }
                        }
                    }
                }
                DetailBlock("دعاء مأثور من القصة", story.dua)
                Spacer(modifier = Modifier.height(16.dp))
            }
        }
    }
}
