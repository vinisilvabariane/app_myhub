package com.myhub

import android.app.Application
import com.myhub.di.AppContainer

class MyHubApplication : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
    }
}
