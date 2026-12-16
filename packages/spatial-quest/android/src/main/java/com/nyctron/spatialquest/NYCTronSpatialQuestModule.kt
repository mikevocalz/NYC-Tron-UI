package com.nyctron.spatialquest

import android.app.Application
import android.content.Intent
import android.os.Handler
import android.os.Looper
import com.facebook.react.modules.core.PermissionAwareActivity
import io.github.expo.modules.v2.Event
import io.github.expo.modules.v2.ExpoModule
import io.github.expo.modules.v2.JS
import io.github.expo.modules.v2.Module
import io.github.expo.modules.v2.react.androidContext
import io.github.expo.modules.v2.react.currentActivity
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext

/**
 * Android side of @nyc-tron/spatial-quest: the Meta Quest (Horizon OS)
 * spatial provider for a React Native app that runs as a 2D panel.
 *
 * The module reports facts and performs platform actions; the provider logic
 * (capabilities, permission states, session lifecycle) lives in TypeScript.
 * - readSignals: Horizon OS detection through Meta's HorizonOsDetector.
 * - probeOpenXr: OpenXR runtime extensions through the Khronos loader.
 * - permissionFacts / requestPermissions: Android runtime permissions.
 * - openPanel / closePanel: a second panel activity (window sessions).
 * - events "panel" and "app": second-panel and whole-app lifecycle.
 *
 * Threading: panel and tracker state is main-thread only. JS calls cross
 * into Dispatchers.Main once; the OpenXR probe runs on Dispatchers.IO.
 */
@ExpoModule("NYCTronSpatialQuest")
class NYCTronSpatialQuestModule : Module() {
  private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
  private var tracker: AppForegroundTracker? = null
  // React Native's activity keeps one permission listener; a second request
  // would replace the first and leave it waiting forever.
  private val permissionMutex = Mutex()

  /** Second-panel lifecycle; see [PanelEventRecord]. */
  @Event("panel")
  val onPanel = event<PanelEventRecord>(
    onStartObserving = { scope.launch { QuestPanelRegistry.sink = ::emitPanel } },
    onStopObserving = { scope.launch { QuestPanelRegistry.sink = null } },
  )

  /** Whole-app foreground/background; observed only while a JS listener exists. */
  @Event("app")
  val onApp = event<AppStateRecord>(
    onStartObserving = { scope.launch { startTracking() } },
    onStopObserving = { scope.launch { stopTracking() } },
  )

  @JS
  fun readSignals(): HorizonSignalsRecord = HorizonSignalsReader.read(androidContext)

  @JS
  suspend fun probeOpenXr(): OpenXrProbeRecord =
    withContext(Dispatchers.IO) { OpenXrProbe.probe(androidContext) }

  @JS
  fun permissionFacts(names: List<String>): List<PermissionFactRecord> =
    PermissionFacts.read(androidContext, currentActivity, names)

  /**
   * Shows the system dialog for every declared, not yet granted permission in
   * `names`, then returns fresh facts. Undeclared permissions are skipped:
   * Android would deny them without asking.
   */
  @JS
  suspend fun requestPermissions(names: List<String>): List<PermissionFactRecord> = permissionMutex.withLock {
    withContext(Dispatchers.Main.immediate) { requestOnMain(names) }
  }

  private suspend fun requestOnMain(names: List<String>): List<PermissionFactRecord> {
    val context = androidContext
    val activity = currentActivity
    val before = PermissionFacts.read(context, activity, names)
    val ask = before.filter { it.declared && !it.granted }.map { it.name }
    val requester = activity as? PermissionAwareActivity
    if (ask.isNotEmpty() && requester != null) {
      PermissionRequestLog(context).markRequested(ask)
      requester.requestAndAwait(ask.toTypedArray())
    }
    return PermissionFacts.read(context, currentActivity, names)
  }

  /**
   * Opens QuestPanelActivity in a new panel next to the app's window, with the
   * flags Horizon OS documents for multi-panel activities. False when there is
   * no foreground activity to launch from or the launch failed.
   */
  @JS
  suspend fun openPanel(request: PanelOpenRecord): Boolean = withContext(Dispatchers.Main.immediate) {
    val activity = currentActivity ?: return@withContext false
    val intent = Intent(activity, QuestPanelActivity::class.java)
      .addFlags(Intent.FLAG_ACTIVITY_LAUNCH_ADJACENT or Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_MULTIPLE_TASK)
      .putExtra(QuestPanelActivity.EXTRA_SESSION_ID, request.sessionId)
      .putExtra(QuestPanelActivity.EXTRA_PANEL_ID, request.panelId)
      .putExtra(QuestPanelActivity.EXTRA_ROLE, request.role)
    try {
      activity.startActivity(intent)
      return@withContext true
    } catch (_: android.content.ActivityNotFoundException) {
      return@withContext false
    } catch (_: SecurityException) {
      return@withContext false
    }
  }

  /** Finishes the panel's task. False when that panel is not open. */
  @JS
  suspend fun closePanel(sessionId: String): Boolean = withContext(Dispatchers.Main.immediate) {
    QuestPanelRegistry.close(sessionId)
  }

  /**
   * The React instance is going away (reload or teardown). Panels render on
   * it, so close them rather than leave orphan tasks behind.
   */
  override fun onDestroy() {
    val tracker = tracker
    this.tracker = null
    scope.cancel()
    Handler(Looper.getMainLooper()).post {
      QuestPanelRegistry.sink = null
      QuestPanelRegistry.closeAll()
      tracker?.stop()
    }
  }

  private fun emitPanel(record: PanelEventRecord) {
    onPanel.emit(record)
  }

  private fun startTracking() {
    val application = androidContext.applicationContext as? Application ?: return
    val current = tracker ?: AppForegroundTracker(application) { onApp.emit(it) }.also { tracker = it }
    current.start(currentActivity)
  }

  private fun stopTracking() {
    tracker?.stop()
  }
}
