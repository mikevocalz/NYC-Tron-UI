package com.nyctron.spatialquest

import android.content.Context

/**
 * Remembers which permissions this app has asked for. Android reports the
 * same "not granted, no rationale" state for a permission never asked and
 * for one the user denied for good; only the request history tells them apart.
 */
internal class PermissionRequestLog(context: Context) {
  private val preferences = context.applicationContext
    .getSharedPreferences("com.nyctron.spatialquest.permissions", Context.MODE_PRIVATE)

  fun wasRequested(permission: String): Boolean = preferences.getBoolean(permission, false)

  fun markRequested(permissions: Collection<String>) {
    val editor = preferences.edit()
    for (permission in permissions) editor.putBoolean(permission, true)
    editor.apply()
  }
}
