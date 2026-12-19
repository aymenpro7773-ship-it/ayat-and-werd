package com.ayat.tadabbur.ui.screens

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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.FavoriteBorder
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.ayat.tadabbur.data.ArabicText
import com.ayat.tadabbur.data.AyatRepository
import com.ayat.tadabbur.data.AyatUserState
import com.ayat.tadabbur.data.HadithCollection
import com.ayat.tadabbur.ui.components.AyatCard
import com.ayat.tadabbur.ui.components.copyArabicText
import com.ayat.tadabbur.ui.components.shareArabicText
import com.ayat.tadabbur.ui.theme.LocalAyatPalette

@Composable
fun HadithScreen(
    repository: AyatRepository,
    userState: AyatUserState,
    onToggleFavoriteHadith: (String) -> Unit
) {
    val palette = LocalAyatPalette.current
    val context = LocalContext.current

    var selectedId by remember { mutableStateOf("nawawi") }
    var collection by remember { mutableStateOf<HadithCollection?>(null) }
    var loading by remember { mutableStateOf(true) }
    var query by remember { mutableStateOf("") }
    var onlyFavorites by remember { mutableStateOf(false) }
    var visibleLimit by remember { mutableIntStateOf(60) }

    LaunchedEffect(selectedId) {
        loading = true
        visibleLimit = 60
        collection = repository.getHadithCollection(selectedId)
        loading = false
    }

    val col = collection
    val filtered = remember(col, query, onlyFavorites, userState.favoriteHadithIds) {
        val list = col?.hadiths.orEmpty()
        val norm = ArabicText.normalize(query)
        list.filter { h ->
            val key = "${h.collectionId}:${h.number}"
            val favOk = !onlyFavorites || key in userState.favoriteHadithIds
            val qOk = norm.isEmpty() || ArabicText.normalize(h.text).contains(norm) || h.number.toString() == norm
            favOk && qOk
        }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.bg),
        contentPadding = PaddingValues(16.dp, 14.dp, 16.dp, 24.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            Text("مكتبة الحديث الشريف", style = MaterialTheme.typography.headlineMedium, color = palette.textPrimary)
            Text("تعمل 100% بدون إنترنت مع البحث السريع والمفضلة", style = MaterialTheme.typography.bodyMedium, color = palette.textSecondary)
            Spacer(modifier = Modifier.height(8.dp))
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                listOf(
                    "nawawi" to "الأربعون النووية (٤٢)",
                    "qudsi" to "الأحاديث القدسية (٤٠)",
                    "bukhari" to "صحيح البخاري (٧٥٨٠)"
                ).forEach { (id, label) ->
                    FilterChip(
                        selected = selectedId == id && !onlyFavorites,
                        onClick = {
                            onlyFavorites = false
                            selectedId = id
                        },
                        label = { Text(label, fontWeight = FontWeight.Bold) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = palette.primary,
                            selectedLabelColor = Color.White,
                            containerColor = palette.surface
                        )
                    )
                }
                FilterChip(
                    selected = onlyFavorites,
                    onClick = { onlyFavorites = !onlyFavorites },
                    label = { Text("المفضلة") },
                    colors = FilterChipDefaults.filterChipColors(
                        selectedContainerColor = palette.accent,
                        selectedLabelColor = Color(0xFF1A1408),
                        containerColor = palette.surface
                    )
                )
            }
            Spacer(modifier = Modifier.height(8.dp))
            OutlinedTextField(
                value = query,
                onValueChange = {
                    query = it
                    visibleLimit = 60
                },
                modifier = Modifier.fillMaxWidth(),
                singleLine = true,
                placeholder = { Text("ابحث في نص الحديث أو رقمه...") },
                leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null, tint = palette.primary) },
                shape = RoundedCornerShape(14.dp)
            )
        }

        if (loading) {
            item {
                Box(modifier = Modifier.fillMaxWidth().padding(32.dp), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = palette.primary)
                }
            }
        } else {
            item {
                Text(
                    text = "${col?.title ?: ""} • عرض ${ArabicText.toArabicDigits(minOf(visibleLimit, filtered.size))} من ${ArabicText.toArabicDigits(filtered.size)}",
                    style = MaterialTheme.typography.labelMedium,
                    color = palette.accent
                )
            }
            items(filtered.take(visibleLimit), key = { "${it.collectionId}:${it.number}" }) { h ->
                val key = "${h.collectionId}:${h.number}"
                val fav = key in userState.favoriteHadithIds
                AyatCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Surface(
                            shape = RoundedCornerShape(10.dp),
                            color = palette.accent.copy(alpha = 0.16f)
                        ) {
                            Text(
                                text = "حديث رقم ${ArabicText.toArabicDigits(h.number)}",
                                style = MaterialTheme.typography.labelMedium,
                                color = palette.accent,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                            )
                        }
                        Row {
                            IconButton(onClick = { onToggleFavoriteHadith(key) }) {
                                Icon(
                                    if (fav) Icons.Rounded.Favorite else Icons.Rounded.FavoriteBorder,
                                    contentDescription = "مفضلة",
                                    tint = if (fav) Color(0xFFE06C65) else palette.textSecondary
                                )
                            }
                            IconButton(onClick = { copyArabicText(context, "${h.text}\n[${col?.title} - رقم ${h.number}]") }) {
                                Icon(Icons.Rounded.ContentCopy, contentDescription = "نسخ", tint = palette.textSecondary)
                            }
                            IconButton(onClick = { shareArabicText(context, "${h.text}\n\n[${col?.title} • رقم ${h.number}]") }) {
                                Icon(Icons.Rounded.Share, contentDescription = "مشاركة", tint = palette.textSecondary)
                            }
                        }
                    }
                    Text(
                        text = h.text,
                        style = MaterialTheme.typography.bodyLarge,
                        color = palette.textPrimary,
                        textAlign = TextAlign.Justify
                    )
                }
            }
            if (filtered.size > visibleLimit) {
                item {
                    OutlinedButton(
                        onClick = { visibleLimit += 80 },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text("عرض المزيد من الأحاديث (${ArabicText.toArabicDigits(filtered.size - visibleLimit)} متبقّي)")
                    }
                }
            }
        }
    }
}
