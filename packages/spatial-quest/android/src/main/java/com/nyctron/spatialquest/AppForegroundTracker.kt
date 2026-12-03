package com.nyctron.spatialquest

import android.app.Activity
import android.app.Application
import android.os.Bundle

/**
 * Counts resumed activities of this process and reports the edges: the first
 * resume after none is `foreground`, the last pause is `background`. Taking
 * the headset off or opening Horizon home pauses every activity of the app,
 * whichever one (main panel, second panel, Viro's immersive activity) was in
 * front. Main thread: Application delivers these callbacks there.
 */
internal class AppForegroundTracker(
  private val application: Application,
  private val onChange: (AppStateRecord) -> Unit,
) : Application.ActivityLifecycleCallbacks {
  private val resumed = HashSet<Activity>()
  private var registered = false

  fun start(current: Activity?) {
    if (registered) return
    registered = true
    resumed.clear()
    // The activity that called start() is already resumed; count it.
    current?.let { if (!it.isFinishing) resumed += it }
    application.registerActivityLifecycleCallbacks(this)
  }

  fun stop() {
    if (!registered) return
    registered = false
    application.unregisterActivityLifecycleCallbacks(this)
    resumed.clear()
  }

  override fun onActivityResumed(activity: Activity) {
    val wasEmpty = resumed.isEmpty()
    resumed += activity
    if (wasEmpty) onChange(AppStateRecord(type = "foreground"))
  }

  override fun onActivityPaused(activity: Activity) {
    if (!resumed.remove(activity)) return
    if (resumed.isEmpty()) onChange(AppStateRecord(type = "background"))
  }

  override fun onActivityDestroyed(activity: Activity) {
    resumed -= activity
  }

  override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) = Unit
  override fun onActivityStarted(activity: Activity) = Unit
  override fun onActivityStopped(activity: Activity) = Unit
  override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) = Unit
}
