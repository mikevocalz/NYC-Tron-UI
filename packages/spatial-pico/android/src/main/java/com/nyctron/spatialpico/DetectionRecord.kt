package com.nyctron.spatialpico

import io.github.expo.modules.v2.Record

/**
 * Everything detect() read from the device. JS maps it to the shared
 * SpatialCapabilities contract (src/mapping.ts); nothing here is inferred
 * from the device model or the build flavor.
 *
 * sdkStatus: "not-linked" | "check-failed" | "not-spatial-platform" | "spatial-platform".
 * spaceState: "shared" | "full" | "unknown", or "" when the SDK was not asked.
 * containerType: "window" | "stage" | "none", or "" when the SDK was not asked.
 * "none" means the SDK's own registry has no record for the activity; the OS
 * still runs it in a WindowContainer in Shared Space.
 */
@Record
data class DetectionRecord(
  val sdkStatus: String,
  val sdkError: String = "",
  val sdkVersion: String = "",
  val spaceState: String = "",
  val containerType: String = "",
  /** Set when the SDK's container lookup threw; containerType is then "none". */
  val containerError: String = "",
  val containerName: String = "",
  val hasActivity: Boolean = false,
  val openXr: OpenXrProbeRecord = OpenXrProbeRecord(),
)
