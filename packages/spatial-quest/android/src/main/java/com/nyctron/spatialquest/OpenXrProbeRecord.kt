package com.nyctron.spatialquest

import io.github.expo.modules.v2.Record

/** Result of asking the OpenXR loader for the runtime's instance extensions. */
@Record
data class OpenXrProbeRecord(
  /** False when libnyctronspatialquest.so (and so the loader) failed to load. */
  val loaderLoaded: Boolean,
  /** The XrResult of the last loader call; 0 is XR_SUCCESS. */
  val result: Int,
  /** Instance extension names the runtime reported. Empty unless result is 0. */
  val extensions: List<String>,
)
