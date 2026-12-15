package com.nyctron.spatialandroidxr

import androidx.core.content.ContextCompat
import androidx.xr.scenecore.Scene
import androidx.xr.scenecore.SpatialCapability
import java.util.function.Consumer
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withTimeoutOrNull
import kotlin.coroutines.resume

/**
 * Suspends until the scene's capability set satisfies [predicate], or returns
 * null after [timeoutMillis]. The wait is for the system compositor to finish
 * a Home Space / Full Space switch, an external event, so it is bounded.
 * Main thread: the listener runs on the main executor.
 */
internal suspend fun Scene.awaitCapabilities(
  context: android.content.Context,
  timeoutMillis: Long,
  predicate: (Set<SpatialCapability>) -> Boolean,
): Set<SpatialCapability>? {
  val current = spatialCapabilities
  if (predicate(current)) {
    return current
  }
  return withTimeoutOrNull(timeoutMillis) {
    suspendCancellableCoroutine { continuation ->
      val listener = object : Consumer<Set<SpatialCapability>> {
        override fun accept(capabilities: Set<SpatialCapability>) {
          if (!predicate(capabilities) || !continuation.isActive) {
            return
          }
          removeSpatialCapabilitiesChangedListener(this)
          continuation.resume(capabilities)
        }
      }
      addSpatialCapabilitiesChangedListener(ContextCompat.getMainExecutor(context), listener)
      continuation.invokeOnCancellation { removeSpatialCapabilitiesChangedListener(listener) }
    }
  }
}
