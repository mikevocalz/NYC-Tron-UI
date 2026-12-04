package com.nyctron.spatialquest

import io.github.expo.modules.v2.Record

/**
 * Raw facts about one Android permission. JS turns them into the contract's
 * granted / denied / prompt / unsupported states (src/permissions.ts).
 */
@Record
data class PermissionFactRecord(
  val name: String,
  /** Listed in the app's merged manifest (PackageInfo.requestedPermissions). */
  val declared: Boolean,
  val granted: Boolean,
  /** This app asked for it before (kept in SharedPreferences). */
  val requestedBefore: Boolean,
  /** Activity.shouldShowRequestPermissionRationale; false without an Activity. */
  val showRationale: Boolean,
)
