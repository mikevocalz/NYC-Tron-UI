package com.nyctron.spatialquest

import android.content.Context

/**
 * JNI wrapper for src/main/cpp/openxr_probe.cpp. Loading the library also
 * loads libopenxr_loader.so (Khronos 1.1.65). The call does loader and IPC
 * work, so callers run it off the main thread.
 */
internal object OpenXrProbe {
  private const val XR_ERROR_RUNTIME_UNAVAILABLE = -51

  private val loaded: Boolean by lazy {
    try {
      System.loadLibrary("nyctronspatialquest")
      true
    } catch (_: UnsatisfiedLinkError) {
      false
    }
  }

  fun probe(context: Context): OpenXrProbeRecord {
    if (!loaded) {
      return OpenXrProbeRecord(loaderLoaded = false, result = XR_ERROR_RUNTIME_UNAVAILABLE, extensions = emptyList())
    }
    val extensions = ArrayList<String>()
    val result = nativeEnumerateExtensions(context.applicationContext, extensions)
    return OpenXrProbeRecord(
      loaderLoaded = true,
      result = result,
      extensions = if (result == 0) extensions else emptyList(),
    )
  }

  @JvmStatic
  private external fun nativeEnumerateExtensions(context: Context, out: MutableList<String>): Int
}
