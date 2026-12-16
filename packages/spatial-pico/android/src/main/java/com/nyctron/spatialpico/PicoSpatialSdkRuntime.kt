package com.nyctron.spatialpico

/**
 * Detects the PICO Spatial SDK 6.2.8 at runtime. The SDK is compileOnly in this
 * library, so its classes exist only when the app's build adds them (the
 * config plugin does). Presence alone proves nothing about the device:
 * `SpatialBuild.isSpatialPlatform()` decides.
 *
 * The answer cannot change while the process runs, so it is computed once.
 */
internal object PicoSpatialSdkRuntime {
  const val SDK_VERSION = "6.2.8"

  private val requiredClasses = listOf(
    "com.pico.spatial.core.platform.SpatialBuild",
    "com.pico.spatial.core.container.ContextExtKt",
    "com.pico.spatial.ui.platform.resize.SpatialContainerUtils",
    "com.pico.spatial.ui.platform.SpatialLengthConvert",
  )

  val status: PicoSpatialSdkStatus by lazy { computeStatus() }

  private fun classPresent(name: String): Boolean =
    runCatching { Class.forName(name, false, PicoSpatialSdkRuntime::class.java.classLoader) }.isSuccess

  private fun computeStatus(): PicoSpatialSdkStatus {
    if (!requiredClasses.all(::classPresent)) return PicoSpatialSdkStatus.NotLinked
    // Throwable, not Exception: without the OS 6 framework the SDK fails to
    // link with NoClassDefFoundError.
    val platform = try {
      PicoSpatialSdkCalls.isSpatialPlatform()
    } catch (error: Throwable) {
      return PicoSpatialSdkStatus.CheckFailed("${error.javaClass.name}: ${error.message}")
    }
    return if (platform) PicoSpatialSdkStatus.SpatialPlatform else PicoSpatialSdkStatus.NotSpatialPlatform
  }
}
