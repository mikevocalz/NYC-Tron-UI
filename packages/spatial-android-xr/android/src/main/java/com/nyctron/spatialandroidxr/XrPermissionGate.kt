package com.nyctron.spatialandroidxr

import android.app.Activity
import android.content.Context
import android.content.pm.PackageManager
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import com.facebook.react.modules.core.PermissionAwareActivity
import com.facebook.react.modules.core.PermissionListener
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlin.coroutines.resume

/**
 * Runtime permission states and prompts for the Android XR permissions this
 * provider understands. Only names in [ALLOWED] are ever checked or requested,
 * so JS cannot use the module to ask for unrelated permissions.
 *
 * States:
 * - "unsupported": the platform does not define the permission (every phone),
 *   or this app's manifest does not declare it.
 * - "granted": checkSelfPermission says so (re-read on every call, so a
 *   revoke from Settings shows up on the next detect).
 * - "prompt": never requested, or requested and the system will still show
 *   the dialog (shouldShowRequestPermissionRationale).
 * - "denied": requested, refused, and the system will not ask again. The
 *   result of request() also says "denied" for a permission refused in that
 *   same request.
 */
class XrPermissionGate(private val context: Context) {
  private val asked = context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)

  fun state(activity: Activity?, permission: String): String {
    if (permission !in ALLOWED || !isDefined(permission) || !isDeclared(permission)) {
      return UNSUPPORTED
    }
    if (ContextCompat.checkSelfPermission(context, permission) == PackageManager.PERMISSION_GRANTED) {
      return GRANTED
    }
    if (!asked.getBoolean(permission, false)) {
      return PROMPT
    }
    if (activity != null && ActivityCompat.shouldShowRequestPermissionRationale(activity, permission)) {
      return PROMPT
    }
    return DENIED
  }

  /**
   * Shows the system dialog for every requestable permission and resolves
   * with each one's state afterwards. Main thread; must follow a user action.
   */
  suspend fun request(activity: Activity, permissions: List<String>): List<PermissionStateRecord> {
    val requestable = permissions.filter { state(activity, it) == PROMPT }
    if (requestable.isNotEmpty()) {
      val host = activity as? PermissionAwareActivity
        ?: throw IllegalStateException("The current Activity cannot request permissions")
      awaitResult(host, requestable)
      val editor = asked.edit()
      requestable.forEach { editor.putBoolean(it, true) }
      editor.apply()
    }
    // A permission the person just refused is "denied" in this answer even
    // when the system would show the dialog again; later state() reads say
    // "prompt" for it until the system stops asking.
    return permissions.map { permission ->
      val current = state(activity, permission)
      val refusedNow = permission in requestable && current == PROMPT
      PermissionStateRecord(permission, if (refusedNow) DENIED else current)
    }
  }

  private suspend fun awaitResult(host: PermissionAwareActivity, permissions: List<String>) {
    suspendCancellableCoroutine { continuation ->
      val listener = PermissionListener { requestCode, _, _ ->
        if (requestCode != REQUEST_CODE) {
          return@PermissionListener false
        }
        if (continuation.isActive) {
          continuation.resume(Unit)
        }
        true
      }
      host.requestPermissions(permissions.toTypedArray(), REQUEST_CODE, listener)
    }
  }

  private fun isDefined(permission: String): Boolean {
    try {
      context.packageManager.getPermissionInfo(permission, 0)
      return true
    } catch (_: PackageManager.NameNotFoundException) {
      return false
    }
  }

  private fun isDeclared(permission: String): Boolean {
    val info = context.packageManager.getPackageInfo(context.packageName, PackageManager.GET_PERMISSIONS)
    return info.requestedPermissions?.contains(permission) == true
  }

  companion object {
    const val GRANTED = "granted"
    const val DENIED = "denied"
    const val PROMPT = "prompt"
    const val UNSUPPORTED = "unsupported"

    // androidx.xr.runtime.manifest.ManifestPermission (runtime-manifest 1.0.0).
    val ALLOWED = setOf(
      "android.permission.HAND_TRACKING",
      "android.permission.HEAD_TRACKING",
      "android.permission.EYE_TRACKING_COARSE",
      "android.permission.EYE_TRACKING_FINE",
      "android.permission.SCENE_UNDERSTANDING_COARSE",
      "android.permission.SCENE_UNDERSTANDING_FINE",
      "android.permission.FACE_TRACKING",
    )

    private const val PREFERENCES = "com.nyctron.spatialandroidxr.permissions"
    private const val REQUEST_CODE = 0x5841 // "XA"
  }
}
