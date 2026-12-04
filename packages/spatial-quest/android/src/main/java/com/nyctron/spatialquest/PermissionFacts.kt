package com.nyctron.spatialquest

import android.app.Activity
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build

/** Reads the facts behind each permission state. */
internal object PermissionFacts {
  fun read(context: Context, activity: Activity?, names: List<String>): List<PermissionFactRecord> {
    val declared = declaredPermissions(context)
    val log = PermissionRequestLog(context)
    return names.map {
      PermissionFactRecord(
        name = it,
        declared = it in declared,
        granted = context.checkSelfPermission(it) == PackageManager.PERMISSION_GRANTED,
        requestedBefore = log.wasRequested(it),
        showRationale = activity?.shouldShowRequestPermissionRationale(it) ?: false,
      )
    }
  }

  private fun declaredPermissions(context: Context): Set<String> {
    val packageManager = context.packageManager
    val info = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      packageManager.getPackageInfo(context.packageName, PackageManager.PackageInfoFlags.of(PackageManager.GET_PERMISSIONS.toLong()))
    } else {
      @Suppress("DEPRECATION")
      packageManager.getPackageInfo(context.packageName, PackageManager.GET_PERMISSIONS)
    }
    return info.requestedPermissions?.toSet() ?: emptySet()
  }
}
