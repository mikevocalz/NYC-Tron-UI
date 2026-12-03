package com.nyctron.spatialquest

import com.facebook.react.modules.core.PermissionAwareActivity
import com.facebook.react.modules.core.PermissionListener
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlin.coroutines.resume

private const val REQUEST_CODE = 0x5157 // "QW"

/**
 * Shows the system permission dialog through React Native's activity and
 * resumes when the user answers. Main thread. The caller reads the outcome
 * afterwards with checkSelfPermission, which also covers a dialog the system
 * dismissed without an answer.
 */
internal suspend fun PermissionAwareActivity.requestAndAwait(permissions: Array<String>) {
  suspendCancellableCoroutine { continuation ->
    val listener = PermissionListener { requestCode, _, _ ->
      if (requestCode != REQUEST_CODE) return@PermissionListener false
      if (continuation.isActive) continuation.resume(Unit)
      true
    }
    requestPermissions(permissions, REQUEST_CODE, listener)
  }
}
