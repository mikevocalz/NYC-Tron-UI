package com.nyctron.spatialandroidxr

import io.github.expo.modules.v2.Record

/**
 * What detect() read from the running device. `session` is one of "ready",
 * "apk-required", "unsupported-device", "timed-out", "failed", "skipped"
 * (no XR system feature, so no Session was attempted) or "no-activity".
 * `capabilities` are SceneCore SpatialCapability wire names, empty unless the
 * Session is ready. `fullSpace` is true when the scene currently grants
 * SPATIAL_UI, which SceneCore only does in Full Space.
 */
@Record
data class SpatialDetectionRecord(
  val sdkInt: Int,
  val featureSpatialApi: Boolean,
  val featureOpenXr: Boolean,
  val session: String,
  val sessionDetail: String?,
  val capabilities: List<String>,
  val fullSpace: Boolean,
  val passthroughOpacity: Double?,
  val activeMode: String?,
)
