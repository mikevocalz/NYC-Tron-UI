package com.nyctron.spatialandroidxr

import android.app.Activity
import android.os.Build
import android.os.Handler
import android.os.Looper
import androidx.core.content.ContextCompat
import androidx.xr.runtime.Session
import androidx.xr.runtime.math.FloatSize2d
import androidx.xr.scenecore.SpatialCapability
import androidx.xr.scenecore.SpatialEnvironment
import androidx.xr.scenecore.scene
import com.facebook.react.bridge.LifecycleEventListener
import io.github.expo.modules.v2.Event
import io.github.expo.modules.v2.ExpoModule
import io.github.expo.modules.v2.JS
import io.github.expo.modules.v2.Module
import io.github.expo.modules.v2.react.androidContext
import io.github.expo.modules.v2.react.currentActivity
import io.github.expo.modules.v2.react.reactContextOrNull
import java.util.function.Consumer
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * Android side of @nyc-tron/spatial-android-xr: Android XR detection,
 * permissions and Home Space / Full Space sessions through Jetpack XR
 * Runtime and SceneCore 1.0.0.
 *
 * Detection order: PackageManager system features first. Without
 * android.software.xr.api.spatial the module never creates a Session, so a
 * phone or a plain emulator reports "skipped" and JS maps it to
 * not-this-platform. With the feature it creates the Session for the current
 * Activity and reads the scene's SpatialCapability set.
 *
 * Threading: every field below is read and written on the main thread only.
 * The JS entry points arrive on the JS thread and cross into the main
 * dispatcher once; SceneCore listeners are registered on the main executor and
 * React Native delivers lifecycle callbacks on the main thread.
 */
@ExpoModule("NYCTronSpatialAndroidXR")
class NYCTronSpatialAndroidXRModule : Module() {
  private var xrSession: Session? = null
  private var sessionActivity: Activity? = null
  private var active: ActiveSpatialSession? = null
  private var lifecycleRegistered = false
  private var permissionGate: XrPermissionGate? = null

  private val lifecycleListener = object : LifecycleEventListener {
    override fun onHostResume() {
      val running = active ?: return
      if (currentActivity !== running.activity) {
        finish(running, SessionEventRecord("lost", "activity-replaced"), restoreHomeSpace = false)
        return
      }
      onSession.emit(SessionEventRecord("resumed", null))
    }

    override fun onHostPause() {
      if (active != null) {
        onSession.emit(SessionEventRecord("paused", "app-background"))
      }
    }

    override fun onHostDestroy() {
      // The Session is bound to the Activity and goes with it.
      active?.let { finish(it, SessionEventRecord("lost", "activity-destroyed"), restoreHomeSpace = false) }
      xrSession = null
      sessionActivity = null
    }
  }

  /** JS subscribes with `addListener("session", listener)`. */
  @Event("session")
  val onSession = event<SessionEventRecord>()

  @JS
  suspend fun detect(): SpatialDetectionRecord = withContext(Dispatchers.Main.immediate) {
    detectOnMain()
  }

  @JS
  suspend fun permissionStates(permissions: List<String>): List<PermissionStateRecord> =
    withContext(Dispatchers.Main.immediate) {
      val gate = gate()
      permissions.map { PermissionStateRecord(it, gate.state(currentActivity, it)) }
    }

  /** Must follow a user action: shows the system permission dialog. */
  @JS
  suspend fun requestPermissions(permissions: List<String>): List<PermissionStateRecord> =
    withContext(Dispatchers.Main.immediate) {
      val gate = gate()
      val activity = currentActivity
        ?: return@withContext permissions.map { PermissionStateRecord(it, gate.state(null, it)) }
      gate.request(activity, permissions)
    }

  /**
   * Starts one session. `window` keeps the app as its Home Space panel, sized
   * in meters when a size is given. The Full Space modes request Full Space
   * and succeed only once SceneCore grants the capabilities the mode needs.
   */
  @JS
  suspend fun startSession(mode: String, widthMeters: Double?, heightMeters: Double?): SessionStartRecord =
    withContext(Dispatchers.Main.immediate) {
      startOnMain(mode, widthMeters, heightMeters)
    }

  /** Idempotent. Returns to Home Space and restores the passthrough preference. */
  @JS
  suspend fun endSession() {
    withContext(Dispatchers.Main.immediate) {
      active?.let { finish(it, event = null, restoreHomeSpace = true) }
    }
  }

  /*
   * A JS reload destroys the module while the Activity, and with it the XR
   * Session, lives on. Leave Full Space and restore passthrough on the main
   * thread so a reloaded app does not start inside the old session.
   */
  override fun onDestroy() {
    if (lifecycleRegistered) {
      reactContextOrNull?.removeLifecycleEventListener(lifecycleListener)
      lifecycleRegistered = false
    }
    Handler(Looper.getMainLooper()).post {
      active?.let { finish(it, event = null, restoreHomeSpace = true) }
      xrSession = null
      sessionActivity = null
    }
  }

  private fun gate(): XrPermissionGate = permissionGate ?: XrPermissionGate(androidContext).also { permissionGate = it }

  private suspend fun detectOnMain(): SpatialDetectionRecord {
    val features = XrSystemFeatures.read(androidContext.packageManager)
    if (!features.spatialApi) {
      return detection(features, "skipped", null)
    }
    val activity = currentActivity ?: return detection(features, "no-activity", null)
    return when (val outcome = sessionFor(activity)) {
      is XrSessionOutcome.Ready -> {
        val scene = outcome.session.scene
        val capabilities = scene.spatialCapabilities
        SpatialDetectionRecord(
          sdkInt = Build.VERSION.SDK_INT,
          featureSpatialApi = features.spatialApi,
          featureOpenXr = features.openXr,
          session = "ready",
          sessionDetail = null,
          capabilities = capabilities.map { it.wireName() }.sorted(),
          fullSpace = SpatialCapability.SPATIAL_UI in capabilities,
          passthroughOpacity = scene.spatialEnvironment.currentPassthroughOpacity.toDouble(),
          activeMode = active?.mode?.wireName,
        )
      }
      is XrSessionOutcome.ApkRequired -> detection(features, "apk-required", outcome.apk)
      XrSessionOutcome.UnsupportedDevice -> detection(features, "unsupported-device", null)
      XrSessionOutcome.TimedOut -> detection(features, "timed-out", null)
      is XrSessionOutcome.Failed -> detection(features, "failed", outcome.message)
    }
  }

  private fun detection(features: XrSystemFeatures, session: String, detail: String?) = SpatialDetectionRecord(
    sdkInt = Build.VERSION.SDK_INT,
    featureSpatialApi = features.spatialApi,
    featureOpenXr = features.openXr,
    session = session,
    sessionDetail = detail,
    capabilities = emptyList(),
    fullSpace = false,
    passthroughOpacity = null,
    activeMode = null,
  )

  private suspend fun sessionFor(activity: Activity): XrSessionOutcome {
    val cached = xrSession
    if (cached != null && sessionActivity === activity) {
      return XrSessionOutcome.Ready(cached)
    }
    val outcome = XrSessionFactory.create(activity)
    if (outcome is XrSessionOutcome.Ready) {
      xrSession = outcome.session
      sessionActivity = activity
      registerLifecycle()
    }
    return outcome
  }

  private suspend fun startOnMain(mode: String, widthMeters: Double?, heightMeters: Double?): SessionStartRecord {
    val kind = SpatialModeKind.fromWireName(mode)
      ?: return SessionStartRecord("mode-unsupported", "Unknown mode $mode")
    if (active != null) {
      return SessionStartRecord("busy", "A ${active?.mode?.wireName} session is already running")
    }
    val features = XrSystemFeatures.read(androidContext.packageManager)
    if (!features.spatialApi) {
      return SessionStartRecord("not-this-platform", "${XrSystemFeatures.FEATURE_XR_API_SPATIAL} is not present")
    }
    val activity = currentActivity ?: return SessionStartRecord("start-failed", "No current Activity")
    val session = when (val outcome = sessionFor(activity)) {
      is XrSessionOutcome.Ready -> outcome.session
      is XrSessionOutcome.ApkRequired -> return SessionStartRecord("runtime-missing", "Requires ${outcome.apk}")
      XrSessionOutcome.UnsupportedDevice -> return SessionStartRecord("not-this-platform", "SessionCreateUnsupportedDevice")
      XrSessionOutcome.TimedOut -> return SessionStartRecord("start-failed", "SessionCreateTimedOut")
      is XrSessionOutcome.Failed -> return SessionStartRecord("start-failed", outcome.message)
    }
    val scene = session.scene
    var setPassthrough = false
    if (kind.needsFullSpace) {
      scene.requestFullSpace()
      val granted = scene.awaitCapabilities(androidContext, FULL_SPACE_TIMEOUT_MS) { kind.isSatisfiedBy(it) }
      if (granted == null) {
        val seen = scene.spatialCapabilities.map { it.wireName() }.sorted()
        scene.requestHomeSpace()
        return SessionStartRecord("mode-unsupported", "Full Space did not grant ${kind.wireName}; capabilities: $seen")
      }
      val opacity = when (kind) {
        SpatialModeKind.IMMERSIVE_VR -> 0f
        SpatialModeKind.IMMERSIVE_AR -> 1f
        else -> null
      }
      if (opacity != null && SpatialCapability.PASSTHROUGH_CONTROL in granted) {
        scene.spatialEnvironment.preferredPassthroughOpacity = opacity
        setPassthrough = true
      }
    } else {
      if (SpatialCapability.SPATIAL_UI in scene.spatialCapabilities) {
        scene.requestHomeSpace()
      }
      if (widthMeters != null && heightMeters != null) {
        try {
          scene.mainPanelEntity.size = FloatSize2d(widthMeters.toFloat(), heightMeters.toFloat())
        } catch (error: RuntimeException) {
          return SessionStartRecord("start-failed", "Main panel resize failed: ${error.message}")
        }
      }
    }
    val listener = Consumer<Set<SpatialCapability>> { capabilities ->
      val running = active ?: return@Consumer
      if (running.mode.needsFullSpace && !running.mode.isSatisfiedBy(capabilities)) {
        finish(running, SessionEventRecord("lost", "capability-lost"), restoreHomeSpace = false)
      }
    }
    scene.addSpatialCapabilitiesChangedListener(ContextCompat.getMainExecutor(androidContext), listener)
    active = ActiveSpatialSession(kind, activity, session, listener, setPassthrough)
    return SessionStartRecord(null, null)
  }

  /** Main thread. Tears down [running] and tells JS why, when [event] is set. */
  private fun finish(running: ActiveSpatialSession, event: SessionEventRecord?, restoreHomeSpace: Boolean) {
    if (active !== running) {
      return
    }
    active = null
    val scene = running.session.scene
    runCatching { scene.removeSpatialCapabilitiesChangedListener(running.capabilityListener) }
    if (restoreHomeSpace) {
      if (running.setPassthrough) {
        scene.spatialEnvironment.preferredPassthroughOpacity = SpatialEnvironment.NO_PASSTHROUGH_OPACITY_PREFERENCE
      }
      if (running.mode.needsFullSpace) {
        scene.requestHomeSpace()
      }
    }
    if (event != null) {
      onSession.emit(event)
    }
  }

  private fun registerLifecycle() {
    if (lifecycleRegistered) {
      return
    }
    reactContextOrNull?.let {
      it.addLifecycleEventListener(lifecycleListener)
      lifecycleRegistered = true
    }
  }

  private companion object {
    // Upper bound for the system to finish a Home Space -> Full Space switch.
    const val FULL_SPACE_TIMEOUT_MS = 5_000L
  }
}
