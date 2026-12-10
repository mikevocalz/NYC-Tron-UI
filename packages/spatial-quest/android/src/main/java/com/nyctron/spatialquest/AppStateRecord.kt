package com.nyctron.spatialquest

import io.github.expo.modules.v2.Record

/**
 * Whole-app visibility, counted over every started Activity of this process (the 2D
 * panel, a second panel, Viro's immersive activity). type: foreground | background.
 */
@Record
data class AppStateRecord(
  val type: String,
)
