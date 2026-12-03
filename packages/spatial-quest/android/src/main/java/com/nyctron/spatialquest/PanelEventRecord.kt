package com.nyctron.spatialquest

import io.github.expo.modules.v2.Record

/**
 * One lifecycle change of a second panel.
 * type: created | resumed | paused | focus | blur | closed | destroyed.
 * `closed`: the activity finished (the user closed the panel, or the app did).
 * `destroyed`: the activity went away without finishing (system reclaim).
 */
@Record
data class PanelEventRecord(
  val sessionId: String,
  val type: String,
  /** For `closed`: "user" or "app". For `paused`: "hidden" or "app-background". */
  val reason: String?,
)
