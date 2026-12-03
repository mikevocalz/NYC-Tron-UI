package com.nyctron.spatialpico

import io.github.expo.modules.v2.Record

/**
 * Lifecycle of the open window session, from the container state observer and
 * the React host lifecycle. type: "paused" | "resumed" | "lost" | "resized".
 * reason: for "paused", "hidden" | "app-background"; for "lost", a short code.
 * Sizes are window pixels as the root view measured them (0 for non-resize events).
 */
@Record
data class SessionEventRecord(
  val type: String,
  val reason: String = "",
  val widthPx: Double = 0.0,
  val heightPx: Double = 0.0,
  val widthMeters: Double = 0.0,
  val heightMeters: Double = 0.0,
)
