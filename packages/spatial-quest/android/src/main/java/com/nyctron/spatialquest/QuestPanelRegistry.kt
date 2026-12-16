package com.nyctron.spatialquest

import android.app.Activity
import java.lang.ref.WeakReference

/**
 * Open second panels by session id, and the sink for their lifecycle events.
 * Process-wide because Horizon OS creates QuestPanelActivity itself; the module
 * and the activities only meet here. Main thread only: Activity callbacks
 * arrive there and the module crosses into Dispatchers.Main before calling in.
 */
internal object QuestPanelRegistry {
  private val panels = HashMap<String, WeakReference<Activity>>()
  private val closingByApp = HashSet<String>()
  var sink: ((PanelEventRecord) -> Unit)? = null

  fun attach(sessionId: String, activity: Activity) {
    panels[sessionId] = WeakReference(activity)
  }

  fun emit(sessionId: String, type: String, reason: String? = null) {
    sink?.invoke(PanelEventRecord(sessionId = sessionId, type = type, reason = reason))
  }

  /** Finishes the panel's task. False when no such panel is open. */
  fun close(sessionId: String): Boolean {
    val activity = panels[sessionId]?.get() ?: return false
    closingByApp += sessionId
    activity.finishAndRemoveTask()
    return true
  }

  /** Finishes every open panel; the app closed them. */
  fun closeAll() {
    for (sessionId in panels.keys.toList()) close(sessionId)
  }

  /** Called from onDestroy. Returns "app" or "user" for a finishing panel. */
  fun detach(sessionId: String): String {
    panels.remove(sessionId)
    return if (closingByApp.remove(sessionId)) "app" else "user"
  }
}
