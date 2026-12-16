package com.nyctron.spatialandroidxr

import io.github.expo.modules.v2.Record

/**
 * Lifecycle change of the running session: "paused" (reason app-background),
 * "resumed", "lost" (reason says why) or "ended" (reason user, when the
 * person left Full Space through system UI).
 */
@Record
data class SessionEventRecord(
  val type: String,
  val reason: String?,
)
