package com.nyctron.spatialpico

import android.content.Context

/**
 * Kotlin side of the OpenXR probe in libnyctronspatialpico.so. The native code
 * goes through the Khronos loader (org.khronos.openxr:openxr_loader_for_android
 * 1.1.65, the version Viro's renderer ships) and reports what the installed
 * runtime returns. No session is created.
 */
internal object OpenXrRuntimeProbe {
  private val libraryLoad: Result<Unit> by lazy {
    runCatching { System.loadLibrary("nyctronspatialpico") }
  }

  @JvmStatic
  private external fun nativeProbe(applicationContext: Context, activityOrContext: Context): Array<String>

  /** Runs the probe. Call off the main thread: the loader talks to the runtime broker. */
  fun probe(applicationContext: Context, activityOrContext: Context): OpenXrProbeRecord {
    libraryLoad.exceptionOrNull()?.let {
      return OpenXrProbeRecord(loaderInit = "LIBRARY_LOAD_FAILED: ${it.message}")
    }
    return OpenXrProbeRecord.fromLines(nativeProbe(applicationContext, activityOrContext))
  }
}
