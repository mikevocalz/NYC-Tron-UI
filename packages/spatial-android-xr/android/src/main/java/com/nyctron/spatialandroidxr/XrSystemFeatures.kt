package com.nyctron.spatialandroidxr

import android.content.pm.PackageManager

/**
 * The Android XR system features PackageManager reports. Strings are
 * androidx.xr.runtime.manifest.ManifestFeature.FEATURE_XR_API_SPATIAL and
 * FEATURE_XR_API_OPENXR from androidx.xr.runtime:runtime-manifest:1.0.0.
 * A phone or a non-XR emulator reports neither.
 */
data class XrSystemFeatures(
  val spatialApi: Boolean,
  val openXr: Boolean,
) {
  companion object {
    const val FEATURE_XR_API_SPATIAL = "android.software.xr.api.spatial"
    const val FEATURE_XR_API_OPENXR = "android.software.xr.api.openxr"

    fun read(packageManager: PackageManager): XrSystemFeatures = XrSystemFeatures(
      spatialApi = packageManager.hasSystemFeature(FEATURE_XR_API_SPATIAL),
      openXr = packageManager.hasSystemFeature(FEATURE_XR_API_OPENXR),
    )
  }
}
