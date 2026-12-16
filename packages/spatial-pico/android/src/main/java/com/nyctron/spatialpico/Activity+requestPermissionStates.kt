package com.nyctron.spatialpico

import android.app.Activity
import android.content.pm.PackageManager
import com.facebook.react.modules.core.PermissionAwareActivity
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlin.coroutines.resume

private const val REQUEST_CODE = 0x5350 // "SP"

/**
 * Asks the system for every declared, not-yet-granted permission in
 * [permissions] in one dialog sequence, from this activity. PICO Spatial SDK
 * 6.2.8 made hand tracking (com.picovr.permission.HAND_TRACKING) and spatial
 * data (com.picovr.permission.SPATIAL_DATA) runtime grants, so the manifest
 * entry alone does not turn them on.
 *
 * Must run on the main thread. A denial reported with no rationale is
 * "denied" too: Android does not tell a first refusal apart from "don't ask
 * again" here, and the app should send the user to Settings either way.
 */
internal suspend fun Activity.requestPermissionStates(permissions: List<String>): List<PermissionStateRecord> {
  val before = permissions.associateWith { permissionState(it) }
  val toAsk = before.filterValues { it.state == "prompt" }.keys.toTypedArray()
  val permissionAware = this as? PermissionAwareActivity
  if (toAsk.isEmpty() || permissionAware == null || isFinishing || isDestroyed) {
    return permissions.map { before.getValue(it) }
  }
  val results: Map<String, Int> = suspendCancellableCoroutine { continuation ->
    permissionAware.requestPermissions(toAsk, REQUEST_CODE) { requestCode, names, grants ->
      if (requestCode != REQUEST_CODE) return@requestPermissions false
      if (continuation.isActive) continuation.resume(names.indices.associate { names[it] to grants[it] })
      true
    }
  }
  return permissions.map { permission ->
    val grant = results[permission] ?: return@map permissionState(permission)
    PermissionStateRecord(permission, if (grant == PackageManager.PERMISSION_GRANTED) "granted" else "denied")
  }
}
