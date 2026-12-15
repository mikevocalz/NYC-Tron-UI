package com.nyctron.spatialpico

/**
 * What the PICO Spatial SDK reports on this device. Each variant carries only
 * the facts that hold for it.
 */
internal sealed interface PicoSpatialSdkStatus {
  /** The SDK classes are not in this APK (the config plugin was not applied). */
  data object NotLinked : PicoSpatialSdkStatus

  /** The SDK is linked; `SpatialBuild.isSpatialPlatform()` threw. */
  data class CheckFailed(val error: String) : PicoSpatialSdkStatus

  /** The SDK is linked and reports that this is not a spatial platform. */
  data object NotSpatialPlatform : PicoSpatialSdkStatus

  /** The SDK is linked and reports a PICO OS 6 spatial platform. */
  data object SpatialPlatform : PicoSpatialSdkStatus
}
