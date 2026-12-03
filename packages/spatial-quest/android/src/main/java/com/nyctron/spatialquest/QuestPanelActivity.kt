package com.nyctron.spatialquest

import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate

/**
 * A second Horizon OS panel that renders the React root registered as
 * [COMPONENT_NAME] on the app's shared ReactHost. The props carry the session,
 * panel id and role, so one registered component can draw every panel role.
 *
 * Lifecycle reported to JS through [QuestPanelRegistry]:
 * onResume -> resumed, onPause -> paused, window focus -> focus/blur (focus
 * loss is not a pause: Horizon OS keeps unfocused panels visible and VRC
 * requires them to keep rendering), finishing onDestroy -> closed (user or
 * app), any other onDestroy -> destroyed.
 */
class QuestPanelActivity : ReactActivity() {
  private val sessionId: String?
    get() = intent?.getStringExtra(EXTRA_SESSION_ID)

  override fun getMainComponentName(): String = COMPONENT_NAME

  override fun createReactActivityDelegate(): ReactActivityDelegate = QuestPanelDelegate(this, COMPONENT_NAME)

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val id = sessionId ?: return finish()
    QuestPanelRegistry.attach(id, this)
    QuestPanelRegistry.emit(id, "created")
  }

  override fun onResume() {
    super.onResume()
    sessionId?.let { QuestPanelRegistry.emit(it, "resumed") }
  }

  override fun onPause() {
    super.onPause()
    sessionId?.let { QuestPanelRegistry.emit(it, "paused") }
  }

  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    sessionId?.let { QuestPanelRegistry.emit(it, if (hasFocus) "focus" else "blur") }
  }

  override fun onDestroy() {
    sessionId?.let {
      val closedBy = QuestPanelRegistry.detach(it)
      when {
        isFinishing -> QuestPanelRegistry.emit(it, "closed", closedBy)
        // A configuration change the manifest does not list recreates the
        // panel with the same intent; the session continues in the new one.
        isChangingConfigurations -> Unit
        else -> QuestPanelRegistry.emit(it, "destroyed")
      }
    }
    // Unmount this panel's React surface; the shared ReactHost stays with the
    // app's main activity (see QuestPanelDelegate.onDestroy).
    reactDelegate?.unloadApp()
    super.onDestroy()
  }

  companion object {
    /** The app registers its panel root under this name (registerQuestPanelComponent). */
    const val COMPONENT_NAME = "NYCTronQuestPanel"
    const val EXTRA_SESSION_ID = "com.nyctron.spatialquest.SESSION_ID"
    const val EXTRA_PANEL_ID = "com.nyctron.spatialquest.PANEL_ID"
    const val EXTRA_ROLE = "com.nyctron.spatialquest.ROLE"
  }
}
