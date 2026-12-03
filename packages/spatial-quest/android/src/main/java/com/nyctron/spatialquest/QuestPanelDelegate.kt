package com.nyctron.spatialquest

import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint
import com.facebook.react.defaults.DefaultReactActivityDelegate

/**
 * Delegate for [QuestPanelActivity]. The panel shares the app's single
 * ReactHost with the main activity, so it must not tear that host down or
 * pause it on the main activity's behalf:
 * - onPause forwards to the host only while this panel is the host's current
 *   activity; otherwise the main activity still owns the resumed state.
 * - onDestroy does not forward at all. ReactHost.onHostDestroy would notify
 *   every native module while the main activity still runs; the panel
 *   unmounts only its own surface (QuestPanelActivity.onDestroy).
 * Viro's generated VRActivity handles its shared host the same way.
 */
internal class QuestPanelDelegate(
  private val panel: ReactActivity,
  mainComponentName: String,
) : DefaultReactActivityDelegate(panel, mainComponentName, DefaultNewArchitectureEntryPoint.fabricEnabled) {

  override fun getLaunchOptions(): Bundle {
    val intent = panel.intent
    return Bundle().apply {
      putString("sessionId", intent?.getStringExtra(QuestPanelActivity.EXTRA_SESSION_ID))
      putString("panelId", intent?.getStringExtra(QuestPanelActivity.EXTRA_PANEL_ID))
      putString("role", intent?.getStringExtra(QuestPanelActivity.EXTRA_ROLE))
    }
  }

  override fun onPause() {
    if (currentReactContext?.currentActivity === panel) {
      super.onPause()
    }
  }

  override fun onDestroy() = Unit
}
