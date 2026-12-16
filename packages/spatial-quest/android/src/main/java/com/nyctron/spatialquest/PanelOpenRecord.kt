package com.nyctron.spatialquest

import io.github.expo.modules.v2.Record

/** JS request to open a second Horizon OS panel. */
@Record
data class PanelOpenRecord(
  /** Spatial session id; every panel event carries it back. */
  val sessionId: String,
  /** SpatialPanelSpec.id, passed to the panel's React root as a prop. */
  val panelId: String,
  /** SpatialPanelSpec.role, passed to the panel's React root as a prop. */
  val role: String,
)
