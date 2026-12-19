package com.ayat.tadabbur.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.sp

data class AyatPalette(
    val id: String,
    val name: String,
    val isDark: Boolean,
    val bg: Color,
    val surface: Color,
    val surfaceElevated: Color,
    val paper: Color,
    val paperInk: Color,
    val primary: Color,
    val accent: Color,
    val textPrimary: Color,
    val textSecondary: Color,
    val border: Color,
    val success: Color = Color(0xFF28A377)
)

val AYAT_THEMES = listOf(
    AyatPalette(
        id = "emerald_night",
        name = "الزمرد الليلي",
        isDark = true,
        bg = Color(0xFF07191A),
        surface = Color(0xFF0E2927),
        surfaceElevated = Color(0xFF143532),
        paper = Color(0xFFFAF3E3),
        paperInk = Color(0xFF1E241E),
        primary = Color(0xFF28B59B),
        accent = Color(0xFFE0B15A),
        textPrimary = Color(0xFFF1F6F4),
        textSecondary = Color(0xFF9EB5B0),
        border = Color(0xFF1E443F)
    ),
    AyatPalette(
        id = "warm_marble",
        name = "الرخام الدافئ",
        isDark = false,
        bg = Color(0xFFF6F1E7),
        surface = Color(0xFFFFFFFF),
        surfaceElevated = Color(0xFFFCF8F0),
        paper = Color(0xFFFFFCF5),
        paperInk = Color(0xFF1D241F),
        primary = Color(0xFF176B5B),
        accent = Color(0xFFC08A2E),
        textPrimary = Color(0xFF182520),
        textSecondary = Color(0xFF5D6D66),
        border = Color(0xFFE2D8C4)
    ),
    AyatPalette(
        id = "andalus_gold",
        name = "الذهب الأندلسي",
        isDark = true,
        bg = Color(0xFF14110D),
        surface = Color(0xFF201B14),
        surfaceElevated = Color(0xFF2B241A),
        paper = Color(0xFFF7EFE0),
        paperInk = Color(0xFF261E14),
        primary = Color(0xFFD9A64A),
        accent = Color(0xFF4BB4A0),
        textPrimary = Color(0xFFF7F1E6),
        textSecondary = Color(0xFFB5A78F),
        border = Color(0xFF3E3323)
    ),
    AyatPalette(
        id = "sapphire_night",
        name = "ليل السكينة",
        isDark = true,
        bg = Color(0xFF0C1422),
        surface = Color(0xFF132035),
        surfaceElevated = Color(0xFF1A2B45),
        paper = Color(0xFFF5F3EC),
        paperInk = Color(0xFF1B2330),
        primary = Color(0xFF4DA3E8),
        accent = Color(0xFFE3B766),
        textPrimary = Color(0xFFEDF3FA),
        textSecondary = Color(0xFF91A4BE),
        border = Color(0xFF243957)
    ),
    AyatPalette(
        id = "antique_paper",
        name = "الورق العتيق",
        isDark = false,
        bg = Color(0xFFEDE2CC),
        surface = Color(0xFFF9F2E4),
        surfaceElevated = Color(0xFFF3E9D6),
        paper = Color(0xFFFCF5E6),
        paperInk = Color(0xFF2F2316),
        primary = Color(0xFF7D5324),
        accent = Color(0xFF1F6E5C),
        textPrimary = Color(0xFF2D2216),
        textSecondary = Color(0xFF6B5842),
        border = Color(0xFFD5C3A5)
    ),
    AyatPalette(
        id = "green_breeze",
        name = "النسيم الأخضر",
        isDark = false,
        bg = Color(0xFFEEF6F1),
        surface = Color(0xFFFFFFFF),
        surfaceElevated = Color(0xFFF6FBF8),
        paper = Color(0xFFFFFDF8),
        paperInk = Color(0xFF17271F),
        primary = Color(0xFF1E7E5C),
        accent = Color(0xFFC98B2A),
        textPrimary = Color(0xFF142920),
        textSecondary = Color(0xFF536B60),
        border = Color(0xFFD1E2D8)
    ),
    AyatPalette(
        id = "royal_plum",
        name = "اليقوت الهادئ",
        isDark = true,
        bg = Color(0xFF17111D),
        surface = Color(0xFF231B2C),
        surfaceElevated = Color(0xFF2F243B),
        paper = Color(0xFFF8F1E7),
        paperInk = Color(0xFF241B29),
        primary = Color(0xFFB388EB),
        accent = Color(0xFFE5B55F),
        textPrimary = Color(0xFFF5EFFA),
        textSecondary = Color(0xFFAFA0BE),
        border = Color(0xFF423254)
    )
)

val LocalAyatPalette = staticCompositionLocalOf { AYAT_THEMES[0] }
val LocalAyatFontScale = staticCompositionLocalOf { 1.0f }

@Composable
fun AyatTheme(
    themeIndex: Int,
    fontScale: Float,
    content: @Composable () -> Unit
) {
    val palette = AYAT_THEMES.getOrElse(themeIndex) { AYAT_THEMES[0] }
    val colorScheme = if (palette.isDark) {
        darkColorScheme(
            primary = palette.primary,
            secondary = palette.accent,
            background = palette.bg,
            surface = palette.surface,
            surfaceVariant = palette.surfaceElevated,
            onPrimary = Color(0xFF061614),
            onSecondary = Color(0xFF1A1408),
            onBackground = palette.textPrimary,
            onSurface = palette.textPrimary,
            onSurfaceVariant = palette.textSecondary,
            outline = palette.border
        )
    } else {
        lightColorScheme(
            primary = palette.primary,
            secondary = palette.accent,
            background = palette.bg,
            surface = palette.surface,
            surfaceVariant = palette.surfaceElevated,
            onPrimary = Color.White,
            onSecondary = Color.White,
            onBackground = palette.textPrimary,
            onSurface = palette.textPrimary,
            onSurfaceVariant = palette.textSecondary,
            outline = palette.border
        )
    }

    val typography = Typography(
        headlineMedium = TextStyle(
            fontFamily = FontFamily.SansSerif,
            fontWeight = FontWeight.Bold,
            fontSize = (22f * fontScale).sp,
            lineHeight = (32f * fontScale).sp
        ),
        titleLarge = TextStyle(
            fontFamily = FontFamily.SansSerif,
            fontWeight = FontWeight.Bold,
            fontSize = (18f * fontScale).sp,
            lineHeight = (26f * fontScale).sp
        ),
        titleMedium = TextStyle(
            fontFamily = FontFamily.SansSerif,
            fontWeight = FontWeight.SemiBold,
            fontSize = (15.5f * fontScale).sp,
            lineHeight = (23f * fontScale).sp
        ),
        bodyLarge = TextStyle(
            fontFamily = FontFamily.SansSerif,
            fontWeight = FontWeight.Normal,
            fontSize = (15f * fontScale).sp,
            lineHeight = (25f * fontScale).sp
        ),
        bodyMedium = TextStyle(
            fontFamily = FontFamily.SansSerif,
            fontWeight = FontWeight.Normal,
            fontSize = (13.5f * fontScale).sp,
            lineHeight = (21f * fontScale).sp
        ),
        labelMedium = TextStyle(
            fontFamily = FontFamily.SansSerif,
            fontWeight = FontWeight.Medium,
            fontSize = (12f * fontScale).sp
        )
    )

    CompositionLocalProvider(
        LocalLayoutDirection provides LayoutDirection.Rtl,
        LocalAyatPalette provides palette,
        LocalAyatFontScale provides fontScale
    ) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = typography,
            content = content
        )
    }
}
