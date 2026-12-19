package com.ayat.tadabbur.data

data class QuranAyah(
    val surahNumber: Int,
    val surahName: String,
    val numberInSurah: Int,
    val globalNumber: Int,
    val text: String,
    val page: Int,
    val juz: Int,
    val hizbQuarter: Int,
    val sajda: Boolean
) {
    val key: String get() = "$surahNumber:$numberInSurah"
}

data class QuranSurah(
    val number: Int,
    val name: String,
    val englishName: String,
    val revelationType: String,
    val ayahs: List<QuranAyah>
)

data class HadithItem(
    val number: Int,
    val text: String,
    val collectionId: String
)

data class HadithCollection(
    val id: String,
    val title: String,
    val subtitle: String,
    val hadiths: List<HadithItem>
)

data class ContemplationItem(
    val id: String,
    val surahNumber: Int,
    val surahName: String,
    val ayahNumber: Int,
    val globalAyah: Int,
    val quranText: String,
    val category: String,
    val storyTitle: String,
    val storyHook: String,
    val simplifiedTafsir: String,
    val scholarQuote: String,
    val scholarName: String,
    val practicalAction: String,
    val readSeconds: Int
)

data class LifeSituationGuide(
    val id: String,
    val stateLabel: String,
    val headline: String,
    val surahNumber: Int,
    val surahName: String,
    val ayahNumber: Int,
    val quranText: String,
    val similarStoryTitle: String,
    val similarStory: String,
    val wisdomExplanation: String,
    val dailyRemedyStep: String,
    val accentTone: String
)

data class ProphetStory(
    val id: String,
    val name: String,
    val title: String,
    val era: String,
    val quranRef: String,
    val keyVerse: String,
    val story: String,
    val lessons: List<String>,
    val dua: String
)

data class TeachingEntry(
    val heading: String,
    val body: String
)

data class IslamicTeachingSection(
    val id: String,
    val category: String,
    val title: String,
    val subtitle: String,
    val items: List<TeachingEntry>
)

data class QuizCategory(
    val id: String,
    val title: String,
    val subtitle: String,
    val tone: String
)

data class QuizQuestion(
    val id: String,
    val category: String,
    val question: String,
    val options: List<String>,
    val correctIndex: Int,
    val explanation: String,
    val xpReward: Int
)

data class ReciterInfo(
    val id: String,
    val name: String,
    val style: String,
    val surahServer: String,
    val everyAyahFolder: String
) {
    fun getSurahUrl(surahNumber: Int): String {
        val code = surahNumber.toString().padStart(3, '0')
        val base = if (surahServer.endsWith("/")) surahServer else "$surahServer/"
        return "$base$code.mp3"
    }

    fun getAyahUrl(surahNumber: Int, ayahNumber: Int): String {
        val s = surahNumber.toString().padStart(3, '0')
        val a = ayahNumber.toString().padStart(3, '0')
        return "https://everyayah.com/data/$everyAyahFolder/$s$a.mp3"
    }
}

object ArabicText {
    private val diacriticsRegex = Regex("[\\u0610-\\u061A\\u064B-\\u065F\\u0670\\u06D6-\\u06ED\\u0640\\uFEFF]")
    private val arabicDigits = charArrayOf('٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩')

    fun normalize(input: String): String {
        return input
            .replace(diacriticsRegex, "")
            .replace('ٱ', 'ا')
            .replace('أ', 'ا')
            .replace('إ', 'ا')
            .replace('آ', 'ا')
            .replace('ى', 'ي')
            .replace('ة', 'ه')
            .replace('ؤ', 'و')
            .replace('ئ', 'ي')
            .trim()
            .lowercase()
    }

    fun toArabicDigits(value: Int): String {
        val str = value.toString()
        val sb = StringBuilder(str.length)
        for (ch in str) {
            if (ch in '0'..'9') sb.append(arabicDigits[ch - '0']) else sb.append(ch)
        }
        return sb.toString()
    }
}
