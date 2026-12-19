package com.ayat.tadabbur.audio

import android.media.AudioAttributes
import android.media.MediaPlayer
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

data class AudioPlaybackState(
    val isPlaying: Boolean = false,
    val isLoading: Boolean = false,
    val title: String = "",
    val reciterName: String = "",
    val currentUrl: String = "",
    val error: String? = null
)

class AyatAudioPlayer {
    private var mediaPlayer: MediaPlayer? = null
    private val _state = MutableStateFlow(AudioPlaybackState())
    val state: StateFlow<AudioPlaybackState> = _state.asStateFlow()

    fun play(url: String, title: String, reciterName: String) {
        val cur = _state.value
        if (cur.currentUrl == url && mediaPlayer != null) {
            togglePause()
            return
        }
        stop()
        _state.value = AudioPlaybackState(
            isPlaying = false,
            isLoading = true,
            title = title,
            reciterName = reciterName,
            currentUrl = url,
            error = null
        )
        try {
            val mp = MediaPlayer().apply {
                setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                        .build()
                )
                setDataSource(url)
                setOnPreparedListener { player ->
                    player.start()
                    _state.value = _state.value.copy(isPlaying = true, isLoading = false, error = null)
                }
                setOnCompletionListener {
                    _state.value = _state.value.copy(isPlaying = false, isLoading = false)
                }
                setOnErrorListener { _, _, _ ->
                    _state.value = _state.value.copy(
                        isPlaying = false,
                        isLoading = false,
                        error = "تعذر تشغيل التلاوة — تأكد من الاتصال بالإنترنت."
                    )
                    true
                }
                prepareAsync()
            }
            mediaPlayer = mp
        } catch (e: Exception) {
            _state.value = _state.value.copy(
                isPlaying = false,
                isLoading = false,
                error = "تعذر تشغيل التلاوة حالياً."
            )
        }
    }

    fun togglePause() {
        val mp = mediaPlayer ?: return
        try {
            if (mp.isPlaying) {
                mp.pause()
                _state.value = _state.value.copy(isPlaying = false)
            } else {
                mp.start()
                _state.value = _state.value.copy(isPlaying = true)
            }
        } catch (_: Exception) {
        }
    }

    fun stop() {
        try {
            mediaPlayer?.stop()
        } catch (_: Exception) {
        }
        try {
            mediaPlayer?.release()
        } catch (_: Exception) {
        }
        mediaPlayer = null
        _state.value = AudioPlaybackState()
    }
}
