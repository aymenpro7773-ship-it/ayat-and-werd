package com.ayat.tadabbur.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.material.icons.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Bookmark
import androidx.compose.material.icons.rounded.BookmarkBorder
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.FavoriteBorder
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material.icons.rounded.VolumeUp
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
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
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
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ayat.tadabbur.data.ArabicText
import com.ayat.tadabbur.data.AyatRepository
import com.ayat.tadabbur.data.AyatUserState
import com.ayat.tadabbur.data.QuranAyah
import com.ayat.tadabbur.data.QuranSurah
import com.ayat.tadabbur.ui.components.AyatCard
import com.ayat.tadabbur.ui.components.AyatVerseBox
import com.ayat.tadabbur.ui.components.copyArabicText
import com.ayat.tadabbur.ui.components.shareArabicText
import com.ayat.tadabbur.ui.theme.LocalAyatPalette

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MushafScreen(
    repository: AyatRepository,
    userState: AyatUserState,
    onSaveLastPage: (Int) -> Unit,
    onSaveBookmark: (Int) -> Unit,
    onToggleFavoriteAyah: (String) -> Unit,
    onPlayAyah: (Int, Int, String) -> Unit,
    onPlaySurah: (Int, String) -> Unit
) {
    val palette = LocalAyatPalette.current
    val context = LocalContext.current

    var surahs by remember { mutableStateOf<List<QuranSurah>>(emptyList()) }
    var loading by remember { mutableStateOf(true) }
    var search by remember { mutableStateOf("") }
    var readingPage by remember { mutableStateOf<Int?>(null) }
    var pageAyahs by remember { mutableStateOf<List<QuranAyah>>(emptyList()) }
    var activeAyah by remember { mutableStateOf<QuranAyah?>(null) }
    var tafsirSource by remember { mutableStateOf("muyassar") }
    var tafsirText by remember { mutableStateOf("") }
    var tafsirLoading by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) {
        surahs = repository.getQuranSurahs()
        loading = false
    }

    LaunchedEffect(readingPage) {
        val p = readingPage ?: return@LaunchedEffect
        pageAyahs = repository.getPageAyahs(p)
        onSaveLastPage(p)
    }

    LaunchedEffect(activeAyah, tafsirSource) {
        val a = activeAyah ?: return@LaunchedEffect
        tafsirLoading = true
        tafsirText = repository.getTafsir(tafsirSource, a.key)
        tafsirLoading = false
    }

    if (loading) {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(10.dp)) {
                CircularProgressIndicator(color = palette.primary)
                Text("جاري فتح المصحف الشريف...", color = palette.textSecondary)
            }
        }
        return
    }

    val currentPage = readingPage
    if (currentPage != null) {
        // Offline Mushaf Page Reader
        val firstAyah = pageAyahs.firstOrNull()
        val isBookmarked = userState.bookmarkPage == currentPage
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(palette.paper)
        ) {
            Surface(
                modifier = Modifier.fillMaxWidth(),
                color = palette.surface,
                shadowElevation = 2.dp
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 8.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    IconButton(onClick = { readingPage = null }) {
                        Icon(Icons.Rounded.ArrowBack, contentDescription = "رجوع", tint = palette.textPrimary)
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = firstAyah?.surahName ?: "المصحف الشريف",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = palette.textPrimary
                        )
                        Text(
                            text = "صفحة ${ArabicText.toArabicDigits(currentPage)} من ٦٠٤ • الجزء ${ArabicText.toArabicDigits(firstAyah?.juz ?: 1)}",
                            style = MaterialTheme.typography.labelMedium,
                            color = palette.accent
                        )
                    }
                    if (firstAyah != null) {
                        IconButton(onClick = { onPlaySurah(firstAyah.surahNumber, firstAyah.surahName) }) {
                            Icon(Icons.Rounded.VolumeUp, contentDescription = "استماع للسورة", tint = palette.primary)
                        }
                    }
                    IconButton(onClick = { onSaveBookmark(currentPage) }) {
                        Icon(
                            imageVector = if (isBookmarked) Icons.Rounded.Bookmark else Icons.Rounded.BookmarkBorder,
                            contentDescription = "حفظ العلامة",
                            tint = if (isBookmarked) palette.accent else palette.textSecondary
                        )
                    }
                }
            }

            LazyColumn(
                modifier = Modifier.weight(1f),
                contentPadding = PaddingValues(14.dp, 12.dp, 14.dp, 18.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(pageAyahs, key = { it.key }) { ayah ->
                    val isFav = ayah.key in userState.favoriteAyahKeys
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { activeAyah = ayah }
                            .padding(vertical = 4.dp)
                    ) {
                        if (ayah.numberInSurah == 1) {
                            Surface(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(vertical = 8.dp),
                                shape = RoundedCornerShape(12.dp),
                                color = palette.primary.copy(alpha = 0.12f),
                                border = BorderStroke(1.dp, palette.accent.copy(alpha = 0.45f))
                            ) {
                                Text(
                                    text = ayah.surahName,
                                    textAlign = TextAlign.Center,
                                    style = MaterialTheme.typography.titleLarge,
                                    color = palette.paperInk,
                                    modifier = Modifier.padding(vertical = 8.dp)
                                )
                            }
                            if (ayah.surahNumber != 1 && ayah.surahNumber != 9) {
                                Text(
                                    text = "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",
                                    textAlign = TextAlign.Center,
                                    fontFamily = FontFamily.Serif,
                                    fontSize = (userState.quranFontSize - 2f).sp,
                                    color = palette.paperInk.copy(alpha = 0.85f),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(bottom = 6.dp)
                                )
                            }
                        }
                        Text(
                            text = "${ayah.text} ﴿${ArabicText.toArabicDigits(ayah.numberInSurah)}﴾${if (isFav) " ★" else ""}",
                            fontFamily = FontFamily.Serif,
                            fontSize = userState.quranFontSize.sp,
                            lineHeight = (userState.quranFontSize * 1.9f).sp,
                            color = palette.paperInk,
                            textAlign = TextAlign.Justify,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }
            }

            Surface(
                modifier = Modifier.fillMaxWidth(),
                color = palette.surface,
                shadowElevation = 4.dp
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    OutlinedButton(
                        enabled = currentPage > 1,
                        onClick = { readingPage = currentPage - 1 }
                    ) { Text("السابقة") }
                    Text(
                        text = "اضغط على أي آية للتفسير",
                        style = MaterialTheme.typography.labelMedium,
                        color = palette.textSecondary
                    )
                    Button(
                        enabled = currentPage < 604,
                        onClick = { readingPage = currentPage + 1 },
                        colors = ButtonDefaults.buttonColors(containerColor = palette.primary, contentColor = Color.White)
                    ) { Text("التالية") }
                }
            }
        }
    } else {
        // Surah Index + Resume Reading + Search
        val normQuery = ArabicText.normalize(search)
        val filteredSurahs = remember(surahs, normQuery) {
            if (normQuery.isEmpty()) surahs
            else surahs.filter {
                ArabicText.normalize(it.name).contains(normQuery) ||
                    it.englishName.lowercase().contains(normQuery) ||
                    it.number.toString() == normQuery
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
                Text("المصحف الشريف (بلا إنترنت)", style = MaterialTheme.typography.headlineMedium, color = palette.textPrimary)
                Spacer(modifier = Modifier.height(6.dp))
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(
                        onClick = { readingPage = userState.lastReadPage },
                        modifier = Modifier.weight(1f),
                        colors = ButtonDefaults.buttonColors(containerColor = palette.primary, contentColor = Color.White)
                    ) {
                        Text("متابعة ص ${ArabicText.toArabicDigits(userState.lastReadPage)}")
                    }
                    OutlinedButton(
                        onClick = { readingPage = userState.bookmarkPage },
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(Icons.Rounded.Bookmark, contentDescription = null, tint = palette.accent, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("العلامة ص ${ArabicText.toArabicDigits(userState.bookmarkPage)}", color = palette.textPrimary)
                    }
                }
                Spacer(modifier = Modifier.height(8.dp))
                OutlinedTextField(
                    value = search,
                    onValueChange = { search = it },
                    modifier = Modifier.fillMaxWidth(),
                    singleLine = true,
                    placeholder = { Text("ابحث عن سورة بالاسم أو الرقم...") },
                    leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null, tint = palette.primary) },
                    shape = RoundedCornerShape(14.dp)
                )
            }

            items(filteredSurahs, key = { it.number }) { surah ->
                val startPage = surah.ayahs.firstOrNull()?.page ?: 1
                AyatCard(onClick = { readingPage = startPage }) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Surface(
                            modifier = Modifier.size(42.dp),
                            shape = RoundedCornerShape(12.dp),
                            color = palette.primary.copy(alpha = 0.16f),
                            border = BorderStroke(1.dp, palette.accent.copy(alpha = 0.4f))
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Text(
                                    text = ArabicText.toArabicDigits(surah.number),
                                    fontWeight = FontWeight.Bold,
                                    color = palette.accent
                                )
                            }
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text(surah.name, style = MaterialTheme.typography.titleMedium, color = palette.textPrimary, fontWeight = FontWeight.Bold)
                            Text(
                                text = "${surah.revelationType} • ${ArabicText.toArabicDigits(surah.ayahs.size)} آية • ص ${ArabicText.toArabicDigits(startPage)}",
                                style = MaterialTheme.typography.labelMedium,
                                color = palette.textSecondary
                            )
                        }
                        IconButton(onClick = { onPlaySurah(surah.number, surah.name) }) {
                            Icon(Icons.Rounded.PlayArrow, contentDescription = "تشغيل السورة", tint = palette.primary)
                        }
                    }
                }
            }
        }
    }

    activeAyah?.let { ayah ->
        val isFav = ayah.key in userState.favoriteAyahKeys
        ModalBottomSheet(
            onDismissRequest = { activeAyah = null },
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
                    Text(
                        text = "${ayah.surahName} • آية ${ArabicText.toArabicDigits(ayah.numberInSurah)}",
                        style = MaterialTheme.typography.titleMedium,
                        color = palette.accent,
                        fontWeight = FontWeight.Bold
                    )
                    Row {
                        IconButton(onClick = { onToggleFavoriteAyah(ayah.key) }) {
                            Icon(
                                imageVector = if (isFav) Icons.Rounded.Favorite else Icons.Rounded.FavoriteBorder,
                                contentDescription = "مفضلة",
                                tint = if (isFav) Color(0xFFE06C65) else palette.textSecondary
                            )
                        }
                        IconButton(onClick = { copyArabicText(context, "${ayah.text} [${ayah.surahName}: ${ayah.numberInSurah}]") }) {
                            Icon(Icons.Rounded.ContentCopy, contentDescription = "نسخ", tint = palette.textSecondary)
                        }
                        IconButton(onClick = { shareArabicText(context, "﴿${ayah.text}﴾\n[${ayah.surahName}: ${ayah.numberInSurah}]\n\n$tafsirText") }) {
                            Icon(Icons.Rounded.Share, contentDescription = "مشاركة", tint = palette.textSecondary)
                        }
                    }
                }
                AyatVerseBox(text = "${ayah.text} ﴿${ArabicText.toArabicDigits(ayah.numberInSurah)}﴾", fontSizeSp = 21f)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(
                        selected = tafsirSource == "muyassar",
                        onClick = { tafsirSource = "muyassar" },
                        label = { Text("التفسير الميسّر (بلا نت)") },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = palette.primary,
                            selectedLabelColor = Color.White
                        )
                    )
                    FilterChip(
                        selected = tafsirSource == "jalalayn",
                        onClick = { tafsirSource = "jalalayn" },
                        label = { Text("الجلالين (بلا نت)") },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = palette.primary,
                            selectedLabelColor = Color.White
                        )
                    )
                }
                Surface(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(14.dp),
                    color = palette.surfaceElevated,
                    border = BorderStroke(1.dp, palette.border)
                ) {
                    if (tafsirLoading) {
                        Box(modifier = Modifier.padding(24.dp), contentAlignment = Alignment.Center) {
                            CircularProgressIndicator(modifier = Modifier.size(24.dp), color = palette.primary)
                        }
                    } else {
                        Text(
                            text = tafsirText,
                            style = MaterialTheme.typography.bodyLarge,
                            color = palette.textPrimary,
                            textAlign = TextAlign.Justify,
                            modifier = Modifier.padding(14.dp)
                        )
                    }
                }
                Button(
                    onClick = { onPlayAyah(ayah.surahNumber, ayah.numberInSurah, "${ayah.surahName} - آية ${ayah.numberInSurah}") },
                    modifier = Modifier.fillMaxWidth(),
                    colors = ButtonDefaults.buttonColors(containerColor = palette.primary, contentColor = Color.White)
                ) {
                    Icon(Icons.Rounded.PlayArrow, contentDescription = null)
                    Spacer(modifier = Modifier.width(6.dp))
                    Text("استماع للآية")
                }
                Spacer(modifier = Modifier.height(16.dp))
            }
        }
    }
}
