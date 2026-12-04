package com.nyctron.spatialandroidxr

import androidx.xr.scenecore.SpatialCapability

/** Stable names JS receives; SpatialCapability.toString() is not a contract. */
internal fun SpatialCapability.wireName(): String = when (this) {
  SpatialCapability.SPATIAL_UI -> "spatial-ui"
  SpatialCapability.SPATIAL_3D_CONTENT -> "spatial-3d-content"
  SpatialCapability.PASSTHROUGH_CONTROL -> "passthrough-control"
  SpatialCapability.APP_ENVIRONMENT -> "app-environment"
  SpatialCapability.SPATIAL_AUDIO -> "spatial-audio"
  SpatialCapability.EMBED_ACTIVITY -> "embed-activity"
  else -> "other:$this"
}
