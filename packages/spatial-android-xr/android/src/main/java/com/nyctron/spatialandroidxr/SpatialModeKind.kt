package com.nyctron.spatialandroidxr

import androidx.xr.scenecore.SpatialCapability

/**
 * The contract's modes as SceneCore sees them. `window` is the Home Space
 * panel; the other three live in Full Space and need the listed capabilities
 * once the system has switched spaces.
 */
enum class SpatialModeKind(
  val wireName: String,
  val needsFullSpace: Boolean,
) {
  WINDOW("window", false),
  VOLUME("volume", true),
  IMMERSIVE_VR("immersive-vr", true),
  IMMERSIVE_AR("immersive-ar", true);

  /** Whether the current capability set lets this mode run. */
  fun isSatisfiedBy(capabilities: Set<SpatialCapability>): Boolean = when (this) {
    WINDOW -> true
    VOLUME -> SpatialCapability.SPATIAL_3D_CONTENT in capabilities
    IMMERSIVE_VR -> SpatialCapability.SPATIAL_3D_CONTENT in capabilities &&
      (SpatialCapability.PASSTHROUGH_CONTROL in capabilities || SpatialCapability.APP_ENVIRONMENT in capabilities)
    IMMERSIVE_AR -> SpatialCapability.SPATIAL_3D_CONTENT in capabilities &&
      SpatialCapability.PASSTHROUGH_CONTROL in capabilities
  }

  companion object {
    fun fromWireName(name: String): SpatialModeKind? = entries.firstOrNull { it.wireName == name }
  }
}
