package com.nyctron.spatialandroidxr

import io.github.expo.modules.v2.Record

/**
 * startSession() result. `fallback` is null on success; otherwise a contract
 * fallback reason ("not-this-platform", "runtime-missing", "mode-unsupported",
 * "busy", "start-failed", "unknown") and a message for diagnostics.
 */
@Record
data class SessionStartRecord(
  val fallback: String?,
  val message: String?,
)
