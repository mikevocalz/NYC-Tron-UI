package com.nyctron.spatialpico

import io.github.expo.modules.v2.Record

/**
 * One Android permission. state: "granted" | "denied" | "prompt" | "undeclared".
 * "undeclared" means the app manifest does not request it, so the system will
 * never grant it.
 */
@Record
data class PermissionStateRecord(
  val permission: String,
  val state: String,
)
