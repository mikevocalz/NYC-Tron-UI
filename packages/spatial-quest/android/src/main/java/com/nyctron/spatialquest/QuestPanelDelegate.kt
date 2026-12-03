package com.nyctron.spatialquest

import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint
import com.facebook.react.defaults.DefaultReactActivityDelegate

/**
 * Delegate for [QuestPanelActivity]. The panel renders a second surface on
 * the app's single ReactHost, and the main activity keeps sole ownership of
 * that host's lifecycle: this delegate never calls onHostResume, onHostPause
 * or onHostDestroy. Forwarding them would either pause the host while the
 * main panel is still resumed (Horizon OS keeps several panels resumed), or
 * leave the host's current activity pointing at a destroyed panel, which
 * permission requests and panel launches then use. The panel unmounts only
 * its own surface (QuestPanelActivity.onDestroy).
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

  override fun onResume() = Unit

  override fun onPause() = Unit

  override fun onDestroy() = Unit
}
