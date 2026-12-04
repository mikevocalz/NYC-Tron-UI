package com.nyctron.spatialpico

import android.content.Context
import android.content.pm.PackageManager

/**
 * Current state of [permission] without prompting. A permission the app's
 * manifest does not request is "undeclared": no prompt can grant it.
 */
internal fun Context.permissionState(permission: String): PermissionStateRecord {
  if (checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED) {
    return PermissionStateRecord(permission, "granted")
  }
  val declared = runCatching {
    packageManager.getPackageInfo(packageName, PackageManager.GET_PERMISSIONS).requestedPermissions
  }.getOrNull()?.contains(permission) == true
  return PermissionStateRecord(permission, if (declared) "prompt" else "undeclared")
}
