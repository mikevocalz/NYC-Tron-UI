package com.nyctron.spatialpico

import com.facebook.react.bridge.LifecycleEventListener
import io.github.expo.modules.v2.Event
import io.github.expo.modules.v2.ExpoModule
import io.github.expo.modules.v2.JS
import io.github.expo.modules.v2.Module
import io.github.expo.modules.v2.react.androidContext
import io.github.expo.modules.v2.react.currentActivity
import io.github.expo.modules.v2.react.reactContextOrNull
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.withContext

/**
 * Native side of @nyc-tron/spatial-pico. One module, two runtime paths,
 * chosen by what the device reports:
 *
 * - PICO OS 6: the PICO Spatial SDK 6.2.8 (compileOnly here, added to the app
 *   by the config plugin) reports a spatial platform. The React activity's
 *   WindowContainer is the window session, sized with
 *   SpatialContainerUtils.resizeCurrentWindowContainer.
 * - PICO OS 5 and other OpenXR headsets: the Khronos loader reports the
 *   installed runtime, its extensions and whether a head-mounted system
 *   exists. JS hands immersive rendering to the app's Viro route.
 *
 * Threading: window state lives on the main thread (`main`). detect() runs
 * the OpenXR probe on Dispatchers.IO because the loader talks to the runtime
 * broker. The React lifecycle listener is called on the main thread.
 */
@ExpoModule("NYCTronSpatialPico")
class NYCTronSpatialPicoModule : Module() {
  private val main = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
  private var window: PicoWindowSession? = null
  private var lifecycleRegistered = false

  @Volatile
  private var openXrProbe: OpenXrProbeRecord? = null

  private val lifecycleListener = object : LifecycleEventListener {
    override fun onHostResume() {
      if (window != null) onSession.emit(SessionEventRecord(type = "resumed"))
    }

    override fun onHostPause() {
      if (window != null) onSession.emit(SessionEventRecord(type = "paused", reason = "app-background"))
    }

    override fun onHostDestroy() {
      val session = window ?: return
      window = null
      runCatching { session.close() }
      onSession.emit(SessionEventRecord(type = "lost", reason = "activity-destroyed"))
    }
  }

  @Event("session")
  val onSession = event<SessionEventRecord>()

  @JS
  suspend fun detect(): DetectionRecord {
    val openXr = withContext(Dispatchers.IO) { probeOpenXr() }
    return withContext(Dispatchers.Main.immediate) { readSdk(openXr) }
  }

  @JS
  suspend fun permissionStates(permissions: List<String>): List<PermissionStateRecord> {
    val context = androidContext
    return permissions.map { context.permissionState(it) }
  }

  @JS
  suspend fun requestPermissions(permissions: List<String>): List<PermissionStateRecord> =
    withContext(Dispatchers.Main.immediate) {
      val activity = currentActivity
      if (activity == null) {
        permissions.map { androidContext.permissionState(it) }
      } else {
        activity.requestPermissionStates(permissions)
      }
    }

  @JS
  suspend fun openWindow(widthMeters: Double, heightMeters: Double): WindowRecord =
    withContext(Dispatchers.Main.immediate) {
      val refusal = windowRefusal()
      if (refusal != null) return@withContext WindowRecord(accepted = false, error = refusal)
      if (window?.isClosed == false) return@withContext WindowRecord(accepted = false, error = "BUSY")
      val activity = requireNotNull(currentActivity)
      registerLifecycle()
      val session = PicoWindowSession(activity) { onSession.emit(it) }
      window = session
      val record = runCatching { session.open(widthMeters, heightMeters) }
        .getOrElse { WindowRecord(accepted = false, error = "${it.javaClass.name}: ${it.message}") }
      if (!record.accepted) {
        runCatching { session.close() }
        window = null
      }
      record
    }

  @JS
  suspend fun resizeWindow(widthMeters: Double, heightMeters: Double): WindowRecord =
    withContext(Dispatchers.Main.immediate) {
      val session = window ?: return@withContext WindowRecord(accepted = false, error = "NO_WINDOW_SESSION")
      runCatching { session.resize(widthMeters, heightMeters) }
        .getOrElse { WindowRecord(accepted = false, error = "${it.javaClass.name}: ${it.message}") }
    }

  @JS
  suspend fun closeWindow(): WindowRecord =
    withContext(Dispatchers.Main.immediate) {
      val session = window ?: return@withContext WindowRecord(accepted = true)
      window = null
      unregisterLifecycle()
      runCatching { session.close() }
        .getOrElse { WindowRecord(accepted = false, error = "${it.javaClass.name}: ${it.message}") }
    }

  override fun onDestroy() {
    main.cancel()
    window?.let { runCatching { it.close() } }
    window = null
    unregisterLifecycle()
  }

  private fun probeOpenXr(): OpenXrProbeRecord {
    openXrProbe?.let { return it }
    val context = androidContext
    val record = OpenXrRuntimeProbe.probe(context.applicationContext, currentActivity ?: context)
    // A loader that could not start is worth asking again; a runtime answer is not.
    if (record.loaderInit == "XR_SUCCESS") openXrProbe = record
    return record
  }

  private fun readSdk(openXr: OpenXrProbeRecord): DetectionRecord {
    val activity = currentActivity
    return when (val status = PicoSpatialSdkRuntime.status) {
      PicoSpatialSdkStatus.NotLinked ->
        DetectionRecord(sdkStatus = "not-linked", hasActivity = activity != null, openXr = openXr)
      is PicoSpatialSdkStatus.CheckFailed ->
        DetectionRecord(
          sdkStatus = "check-failed",
          sdkError = status.error,
          sdkVersion = PicoSpatialSdkRuntime.SDK_VERSION,
          hasActivity = activity != null,
          openXr = openXr,
        )
      PicoSpatialSdkStatus.NotSpatialPlatform ->
        DetectionRecord(
          sdkStatus = "not-spatial-platform",
          sdkVersion = PicoSpatialSdkRuntime.SDK_VERSION,
          hasActivity = activity != null,
          openXr = openXr,
        )
      PicoSpatialSdkStatus.SpatialPlatform -> {
        val context = activity ?: androidContext
        val container = activity?.let { runCatching { PicoSpatialSdkCalls.containerType(it) } }
        DetectionRecord(
          sdkStatus = "spatial-platform",
          sdkVersion = PicoSpatialSdkRuntime.SDK_VERSION,
          spaceState = runCatching { PicoSpatialSdkCalls.selfSpaceState(context) }.getOrDefault("unknown"),
          containerType = container?.getOrNull() ?: "none",
          containerError = container?.exceptionOrNull()?.let { "${it.javaClass.name}: ${it.message}" } ?: "",
          containerName = activity?.let { runCatching { PicoSpatialSdkCalls.containerName(it) }.getOrNull() } ?: "",
          hasActivity = activity != null,
          openXr = openXr,
        )
      }
    }
  }

  /*
   * PICO OS 6 puts every activity of a spatial app in a WindowContainer
   * (PICO_SYSTEM_DEFAULT_WINDOWCONTAINER in the emulator's ContainerManager
   * log), but the SDK's own registry, read by retrieveSpatialContainer, stays
   * empty for an activity the SDK did not open. So a missing record is not a
   * refusal; a Stage or Full Space is.
   */
  private fun windowRefusal(): String? {
    if (PicoSpatialSdkRuntime.status != PicoSpatialSdkStatus.SpatialPlatform) return "NOT_SPATIAL_PLATFORM"
    val activity = currentActivity ?: return "NO_ACTIVITY"
    // retrieveSpatialContainer throws on the OS 6 emulator for an activity the
    // SDK did not open; only a positive Stage answer refuses.
    val type = runCatching { PicoSpatialSdkCalls.containerType(activity) }.getOrNull()
    if (type == "stage") return "IN_STAGE"
    val space = runCatching { PicoSpatialSdkCalls.selfSpaceState(activity) }.getOrDefault("unknown")
    return if (space == "full") "IN_FULL_SPACE" else null
  }

  private fun registerLifecycle() {
    if (lifecycleRegistered) return
    reactContextOrNull?.addLifecycleEventListener(lifecycleListener) ?: return
    lifecycleRegistered = true
  }

  private fun unregisterLifecycle() {
    if (!lifecycleRegistered) return
    reactContextOrNull?.removeLifecycleEventListener(lifecycleListener)
    lifecycleRegistered = false
  }
}
