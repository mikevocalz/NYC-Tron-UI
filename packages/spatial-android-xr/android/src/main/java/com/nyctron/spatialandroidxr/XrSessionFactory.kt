package com.nyctron.spatialandroidxr

import android.app.Activity
import androidx.lifecycle.LifecycleOwner
import androidx.xr.runtime.Session
import androidx.xr.runtime.SessionCreateApkRequired
import androidx.xr.runtime.SessionCreateSuccess
import androidx.xr.runtime.SessionCreateTimedOut
import androidx.xr.runtime.SessionCreateUnknownError
import androidx.xr.runtime.SessionCreateUnsupportedDevice

/**
 * Creates the Jetpack XR Session for an Activity with the suspending
 * Session.create(Context, CoroutineContext, LifecycleOwner) of
 * androidx.xr.runtime 1.0.0; the Activity overload is deprecated there.
 * Called on the main thread: the Session binds to the Activity's lifecycle.
 */
object XrSessionFactory {
  suspend fun create(activity: Activity): XrSessionOutcome {
    val owner = activity as? LifecycleOwner
      ?: return XrSessionOutcome.Failed("${activity::class.java.simpleName} is not a LifecycleOwner")
    try {
      return when (val result = Session.create(context = activity, lifecycleOwner = owner)) {
        is SessionCreateSuccess -> XrSessionOutcome.Ready(result.session)
        is SessionCreateApkRequired -> XrSessionOutcome.ApkRequired(result.requiredApk)
        is SessionCreateUnsupportedDevice -> XrSessionOutcome.UnsupportedDevice
        is SessionCreateTimedOut -> XrSessionOutcome.TimedOut
        is SessionCreateUnknownError -> XrSessionOutcome.Failed(result.errorMessage)
        // SessionCreateUnusedResult is internal to the library; anything else
        // is a result this module was not built against.
        else -> XrSessionOutcome.Failed("unexpected SessionCreateResult ${result::class.java.simpleName}")
      }
    } catch (error: RuntimeException) {
      return XrSessionOutcome.Failed(error.message ?: error::class.java.simpleName)
    }
  }
}
