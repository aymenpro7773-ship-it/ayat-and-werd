package com.ayat.tadabbur.data

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.util.zip.GZIPInputStream

/**
 * Offline-first repository backed by gzip-compressed JSON assets.
 * Heavy libraries (Quran, Tafsirs, Sahih al-Bukhari) are loaded lazily on Dispatchers.IO
 * so app startup stays instantaneous and memory usage stays light.
 */
class AyatRepository(context: Context) {
    private val appContext = context.applicationContext

    private val quranMutex = Mutex()
    private val tafsirMutex = Mutex()
    private val hadithMutex = Mutex()

    @Volatile private var cachedSurahs: List<QuranSurah>? = null
    @Volatile private var cachedPages: Map<Int, List<QuranAyah>>? = null
    @Volatile private var cachedMuyassar: Map<String, String>? = null
    @Volatile private var cachedJalalayn: Map<String, String>? = null
    private val cachedHadiths = mutableMapOf<String, HadithCollection>()

    @Volatile private var cachedContemplation: Pair<List<String>, List<ContemplationItem>>? = null
    @Volatile private var cachedWisdom: List<LifeSituationGuide>? = null
    @Volatile private var cachedProphets: List<ProphetStory>? = null
    @Volatile private var cachedTeachings: List<IslamicTeachingSection>? = null
    @Volatile private var cachedQuizzes: Pair<List<QuizCategory>, List<QuizQuestion>>? = null
    @Volatile private var cachedReciters: List<ReciterInfo>? = null

    private fun readAssetText(assetPath: String): String {
        val stream = appContext.assets.open(assetPath)
        val input = if (assetPath.endsWith(".gz")) GZIPInputStream(stream) else stream
        return BufferedReader(InputStreamReader(input, Charsets.UTF_8)).use { it.readText() }
    }

    suspend fun getQuranSurahs(): List<QuranSurah> = quranMutex.withLock {
        cachedSurahs?.let { return it }
        withContext(Dispatchers.IO) {
            val arr = JSONArray(readAssetText("data/quran-uthmani.json.gz"))
            val surahs = ArrayList<QuranSurah>(arr.length())
            val pageMap = HashMap<Int, MutableList<QuranAyah>>(604)
            for (i in 0 until arr.length()) {
                val obj = arr.getJSONObject(i)
                val sNum = obj.getInt("n")
                val sName = obj.getString("name")
                val sEn = obj.optString("en", "")
                val rev = obj.optString("rev", "مكية")
                val ayahsArr = obj.getJSONArray("ayahs")
                val ayahs = ArrayList<QuranAyah>(ayahsArr.length())
                for (j in 0 until ayahsArr.length()) {
                    val ao = ayahsArr.getJSONObject(j)
                    val ayah = QuranAyah(
                        surahNumber = sNum,
                        surahName = sName,
                        numberInSurah = ao.getInt("n"),
                        globalNumber = ao.optInt("g", 0),
                        text = ao.getString("t").trim(),
                        page = ao.optInt("p", 1),
                        juz = ao.optInt("j", 1),
                        hizbQuarter = ao.optInt("h", 1),
                        sajda = ao.optBoolean("s", false)
                    )
                    ayahs.add(ayah)
                    pageMap.getOrPut(ayah.page) { mutableListOf() }.add(ayah)
                }
                surahs.add(QuranSurah(sNum, sName, sEn, rev, ayahs))
            }
            cachedSurahs = surahs
            cachedPages = pageMap
            surahs
        }
    }

    suspend fun getPageAyahs(page: Int): List<QuranAyah> {
        if (cachedPages == null) getQuranSurahs()
        return cachedPages?.get(page).orEmpty()
    }

    suspend fun getTafsir(sourceId: String, ayahKey: String): String = tafsirMutex.withLock {
        withContext(Dispatchers.IO) {
            val map = if (sourceId == "jalalayn") {
                cachedJalalayn ?: parseFlatMap("data/quran-jalalayn.json.gz").also { cachedJalalayn = it }
            } else {
                cachedMuyassar ?: parseFlatMap("data/quran-muyassar.json.gz").also { cachedMuyassar = it }
            }
            map[ayahKey] ?: "لا يتوفر نص تفسير لهذه الآية."
        }
    }

    private fun parseFlatMap(assetPath: String): Map<String, String> {
        val obj = JSONObject(readAssetText(assetPath))
        val out = HashMap<String, String>(6500)
        val keys = obj.keys()
        while (keys.hasNext()) {
            val k = keys.next()
            out[k] = obj.optString(k, "").trim()
        }
        return out
    }

    suspend fun getHadithCollection(collectionId: String): HadithCollection = hadithMutex.withLock {
        cachedHadiths[collectionId]?.let { return it }
        withContext(Dispatchers.IO) {
            val (path, fallbackTitle, subtitle) = when (collectionId) {
                "nawawi" -> Triple("data/hadith-nawawi.json.gz", "الأربعون النووية", "٤٢ حديثاً جامعاً لأصول الدين")
                "qudsi" -> Triple("data/hadith-qudsi.json.gz", "الأحاديث القدسية", "٤٠ حديثاً قدسياً صحيحاً")
                else -> Triple("data/hadith-bukhari.json.gz", "صحيح البخاري", "٧٬٥٨٠ حديثاً صحيحاً بلا إنترنت")
            }
            val obj = JSONObject(readAssetText(path))
            val title = obj.optString("title", fallbackTitle)
            val arr = obj.getJSONArray("hadiths")
            val list = ArrayList<HadithItem>(arr.length())
            for (i in 0 until arr.length()) {
                val ho = arr.getJSONObject(i)
                val text = ho.optString("text", "").trim()
                if (text.isNotEmpty()) {
                    list.add(HadithItem(ho.optInt("n", i + 1), text, collectionId))
                }
            }
            val col = HadithCollection(collectionId, title, subtitle, list)
            cachedHadiths[collectionId] = col
            col
        }
    }

    suspend fun getContemplation(): Pair<List<String>, List<ContemplationItem>> {
        cachedContemplation?.let { return it }
        return withContext(Dispatchers.IO) {
            val obj = JSONObject(readAssetText("data/contemplation.json"))
            val catsArr = obj.getJSONArray("categories")
            val cats = List(catsArr.length()) { catsArr.getString(it) }
            val itemsArr = obj.getJSONArray("items")
            val items = List(itemsArr.length()) { i ->
                val o = itemsArr.getJSONObject(i)
                ContemplationItem(
                    id = o.getString("id"),
                    surahNumber = o.getInt("surahNumber"),
                    surahName = o.getString("surahName"),
                    ayahNumber = o.getInt("ayahNumber"),
                    globalAyah = o.optInt("globalAyah", 0),
                    quranText = o.getString("quranText"),
                    category = o.getString("category"),
                    storyTitle = o.getString("storyTitle"),
                    storyHook = o.getString("storyHook"),
                    simplifiedTafsir = o.getString("simplifiedTafsir"),
                    scholarQuote = o.getString("scholarQuote"),
                    scholarName = o.getString("scholarName"),
                    practicalAction = o.getString("practicalAction"),
                    readSeconds = o.optInt("readSeconds", 30)
                )
            }
            Pair(cats, items).also { cachedContemplation = it }
        }
    }

    suspend fun getWisdomGuides(): List<LifeSituationGuide> {
        cachedWisdom?.let { return it }
        return withContext(Dispatchers.IO) {
            val arr = JSONArray(readAssetText("data/wisdom.json"))
            List(arr.length()) { i ->
                val o = arr.getJSONObject(i)
                LifeSituationGuide(
                    id = o.getString("id"),
                    stateLabel = o.getString("stateLabel"),
                    headline = o.getString("headline"),
                    surahNumber = o.getInt("surahNumber"),
                    surahName = o.getString("surahName"),
                    ayahNumber = o.getInt("ayahNumber"),
                    quranText = o.getString("quranText"),
                    similarStoryTitle = o.getString("similarStoryTitle"),
                    similarStory = o.getString("similarStory"),
                    wisdomExplanation = o.getString("wisdomExplanation"),
                    dailyRemedyStep = o.getString("dailyRemedyStep"),
                    accentTone = o.optString("accentTone", "emerald")
                )
            }.also { cachedWisdom = it }
        }
    }

    suspend fun getProphetStories(): List<ProphetStory> {
        cachedProphets?.let { return it }
        return withContext(Dispatchers.IO) {
            val arr = JSONArray(readAssetText("data/stories_of_prophets.json"))
            List(arr.length()) { i ->
                val o = arr.getJSONObject(i)
                val la = o.getJSONArray("lessons")
                ProphetStory(
                    id = o.getString("id"),
                    name = o.getString("name"),
                    title = o.getString("title"),
                    era = o.getString("era"),
                    quranRef = o.getString("quranRef"),
                    keyVerse = o.getString("keyVerse"),
                    story = o.getString("story"),
                    lessons = List(la.length()) { la.getString(it) },
                    dua = o.getString("dua")
                )
            }.also { cachedProphets = it }
        }
    }

    suspend fun getIslamicTeachings(): List<IslamicTeachingSection> {
        cachedTeachings?.let { return it }
        return withContext(Dispatchers.IO) {
            val arr = JSONArray(readAssetText("data/islamic_teachings.json"))
            List(arr.length()) { i ->
                val o = arr.getJSONObject(i)
                val ia = o.getJSONArray("items")
                IslamicTeachingSection(
                    id = o.getString("id"),
                    category = o.getString("category"),
                    title = o.getString("title"),
                    subtitle = o.getString("subtitle"),
                    items = List(ia.length()) { j ->
                        val entry = ia.getJSONObject(j)
                        TeachingEntry(entry.getString("heading"), entry.getString("body"))
                    }
                )
            }.also { cachedTeachings = it }
        }
    }

    suspend fun getQuizzes(): Pair<List<QuizCategory>, List<QuizQuestion>> {
        cachedQuizzes?.let { return it }
        return withContext(Dispatchers.IO) {
            val obj = JSONObject(readAssetText("data/quizzes.json"))
            val ca = obj.getJSONArray("categories")
            val cats = List(ca.length()) { i ->
                val c = ca.getJSONObject(i)
                QuizCategory(
                    id = c.getString("id"),
                    title = c.getString("title"),
                    subtitle = c.getString("subtitle"),
                    tone = c.optString("tone", "emerald")
                )
            }
            val qa = obj.getJSONArray("questions")
            val questions = List(qa.length()) { i ->
                val q = qa.getJSONObject(i)
                val oa = q.getJSONArray("options")
                QuizQuestion(
                    id = q.getString("id"),
                    category = q.getString("category"),
                    question = q.getString("question"),
                    options = List(oa.length()) { oa.getString(it) },
                    correctIndex = q.getInt("correctIndex"),
                    explanation = q.getString("explanation"),
                    xpReward = q.optInt("xpReward", 20)
                )
            }
            Pair(cats, questions).also { cachedQuizzes = it }
        }
    }

    suspend fun getReciters(): List<ReciterInfo> {
        cachedReciters?.let { return it }
        return withContext(Dispatchers.IO) {
            val arr = JSONArray(readAssetText("data/reciters.json"))
            List(arr.length()) { i ->
                val o = arr.getJSONObject(i)
                ReciterInfo(
                    id = o.getString("id"),
                    name = o.getString("name"),
                    style = o.getString("style"),
                    surahServer = o.getString("surahServer"),
                    everyAyahFolder = o.getString("everyAyahFolder")
                )
            }.also { cachedReciters = it }
        }
    }
}
