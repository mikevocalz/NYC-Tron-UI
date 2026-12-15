package com.nyctron.spatialpico

import io.github.expo.modules.v2.Record

/**
 * Result of a window open, resize or close request. `accepted` is the SDK's
 * return value: the request was taken, not that the window has changed size.
 * The observed size arrives later as a "resized" session event.
 */
@Record
data class WindowRecord(
  val accepted: Boolean,
  val error: String = "",
  val containerName: String = "",
  val requestedWidthPx: Double = 0.0,
  val requestedHeightPx: Double = 0.0,
  val currentWidthPx: Double = 0.0,
  val currentHeightPx: Double = 0.0,
)
