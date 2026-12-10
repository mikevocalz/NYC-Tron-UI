package com.nyctron.spatialquest

import io.github.expo.modules.v2.Record

/**
 * What this device reports about Horizon OS, read from PackageManager system
 * features and the Meta VR OS version APIs. JS builds the provider's
 * capabilities from these facts; nothing here is inferred from Build.MODEL.
 */
@Record
data class HorizonSignalsRecord(
  /** metavrx.os.HorizonOsDetector.isOnHorizonOs(context). */
  val horizonOs: Boolean,
  /** System feature `horizonos.software.horizon_os`. */
  val featureHorizonOs: Boolean,
  /** System feature `oculus.hardware.standalone_vr`. */
  val featureStandaloneVr: Boolean,
  /** System feature `android.hardware.vr.headtracking`. */
  val featureHeadTracking: Boolean,
  /** Meta VR OS SDK version; null when the OS exposes none (phones, old releases). */
  val metaVrSdkVersion: Int?,
  /** Horizon OS display label, unparsed; null off Horizon OS. */
  val horizonOsDisplayName: String?,
  /** QuestPanelActivity is in the merged manifest (window sessions). */
  val panelActivityDeclared: Boolean,
  /** Build.VERSION.SDK_INT, for FLAG_ACTIVITY_LAUNCH_ADJACENT (API 24+). */
  val androidSdkInt: Int,
)
