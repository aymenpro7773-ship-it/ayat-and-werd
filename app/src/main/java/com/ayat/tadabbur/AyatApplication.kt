package com.ayat.tadabbur

import android.app.Application
import com.ayat.tadabbur.notifications.AyatNotificationScheduler

class AyatApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        AyatNotificationScheduler.createChannel(this)
    }
}
