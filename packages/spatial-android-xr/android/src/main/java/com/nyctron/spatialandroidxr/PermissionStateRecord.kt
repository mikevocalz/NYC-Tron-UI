package com.nyctron.spatialandroidxr

import io.github.expo.modules.v2.Record

/** One Android permission and its state: granted, denied, prompt or unsupported. */
@Record
data class PermissionStateRecord(
  val permission: String,
  val state: String,
)
