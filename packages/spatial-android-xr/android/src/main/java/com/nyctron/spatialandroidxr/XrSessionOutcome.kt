package com.nyctron.spatialandroidxr

import androidx.xr.runtime.Session

/**
 * Every SessionCreateResult variant of androidx.xr.runtime 1.0.0, kept as one
 * closed family so the module cannot forget a case.
 */
sealed interface XrSessionOutcome {
  data class Ready(val session: Session) : XrSessionOutcome

  /** SessionCreateApkRequired: the XR runtime APK named here is missing. */
  data class ApkRequired(val apk: String) : XrSessionOutcome

  /** SessionCreateUnsupportedDevice. */
  data object UnsupportedDevice : XrSessionOutcome

  /** SessionCreateTimedOut. */
  data object TimedOut : XrSessionOutcome

  /** SessionCreateUnknownError, an exception from create(), or no Activity. */
  data class Failed(val message: String) : XrSessionOutcome
}
