package com.nyctron.spatialpico

import io.github.expo.modules.v2.Record

/**
 * The OpenXR probe as JS receives it. Result fields hold XrResult names
 * (XR_SUCCESS, XR_ERROR_RUNTIME_UNAVAILABLE, ...) and stay empty when the
 * probe stopped before that step.
 */
@Record
data class OpenXrProbeRecord(
  val loaderInit: String = "",
  val enumerate: String = "",
  val extensions: List<String> = emptyList(),
  val createInstance: String = "",
  val runtimeName: String = "",
  val runtimeVersion: String = "",
  val getSystem: String = "",
  val systemName: String = "",
  val vendorId: Double = 0.0,
  val blendModes: List<String> = emptyList(),
) {
  companion object {
    fun fromLines(lines: Array<String>): OpenXrProbeRecord {
      var record = OpenXrProbeRecord()
      val extensions = mutableListOf<String>()
      val blendModes = mutableListOf<String>()
      for (line in lines) {
        val parts = line.split('\t')
        val key = parts.first()
        val value = parts.getOrElse(1) { "" }
        record = when (key) {
          "loaderInit" -> record.copy(loaderInit = value)
          "enumerate" -> record.copy(enumerate = value)
          "createInstance" -> record.copy(createInstance = value)
          "runtimeName" -> record.copy(runtimeName = value)
          "runtimeVersion" -> record.copy(runtimeVersion = value)
          "getSystem" -> record.copy(getSystem = value)
          "systemName" -> record.copy(systemName = value)
          "vendorId" -> record.copy(vendorId = value.toDoubleOrNull() ?: 0.0)
          "extension" -> record.also { extensions += value }
          "blendMode" -> record.also { blendModes += value }
          else -> record
        }
      }
      return record.copy(extensions = extensions, blendModes = blendModes)
    }
  }
}
