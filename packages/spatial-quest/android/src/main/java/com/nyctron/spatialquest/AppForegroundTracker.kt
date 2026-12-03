package com.nyctron.spatialquest

import android.app.Activity
import android.app.Application
import android.os.Bundle

/**
 * Counts started (visible) activities of this process and reports the edges:
 * the first start after none is `foreground`, the last stop is `background`.
 * Taking the headset off or opening Horizon home stops every activity of the
 * app, whichever one (main panel, second panel, Viro's immersive activity)
 * was in front. Started rather than resumed: when the app moves between its
 * own activities, Android starts the next one before it stops the previous
 * one, so the count never passes through zero and no false background edge
 * is reported. Main thread: Application delivers these callbacks there.
 */
internal class AppForegroundTracker(
  private val application: Application,
  private val onChange: (AppStateRecord) -> Unit,
) : Application.ActivityLifecycleCallbacks {
  private val started = HashSet<Activity>()
  private var registered = false

  fun start(current: Activity?) {
    if (registered) return
    registered = true
    started.clear()
    // The activity that called start() is already visible; count it.
    current?.let { if (!it.isFinishing) started += it }
    application.registerActivityLifecycleCallbacks(this)
  }

  fun stop() {
    if (!registered) return
    registered = false
    application.unregisterActivityLifecycleCallbacks(this)
    started.clear()
  }

  override fun onActivityStarted(activity: Activity) {
    val wasEmpty = started.isEmpty()
    started += activity
    if (wasEmpty) onChange(AppStateRecord(type = "foreground"))
  }

  override fun onActivityStopped(activity: Activity) {
    if (!started.remove(activity)) return
    if (started.isEmpty()) onChange(AppStateRecord(type = "background"))
  }

  override fun onActivityDestroyed(activity: Activity) {
    started -= activity
  }

  override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) = Unit
  override fun onActivityResumed(activity: Activity) = Unit
  override fun onActivityPaused(activity: Activity) = Unit
  override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) = Unit
}
