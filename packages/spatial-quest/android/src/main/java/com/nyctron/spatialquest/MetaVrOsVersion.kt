package com.nyctron.spatialquest

/**
 * Meta VR OS version through the JSDK stubs (com.meta.metavr:metavr-os-jsdk:207,
 * compileOnly). Horizon OS supplies these classes at runtime; phones and older
 * releases do not, so each reader may throw NoClassDefFoundError or
 * NoSuchMethodError. Older releases expose the same number under the
 * horizonos.* and vros.* names, the order expo-horizon-core 58.1.0 uses.
 * The JSDK marks those legacy names deprecated; they are read on purpose.
 */
@Suppress("DEPRECATION")
internal object MetaVrOsVersion {
  fun sdkVersion(): Int? {
    val readers: List<() -> Int> = listOf(
      { metavr.os.Build.Version.getApiVersion() },
      { horizonos.os.Build.HorizonOsSdk.getVersion() },
      { vros.os.VrosBuild.getSdkVersion() },
    )
    for (read in readers) {
      val version = readOrNull(read) ?: continue
      if (version > 0) return version
    }
    return null
  }

  fun displayName(): String? {
    val readers: List<() -> String?> = listOf(
      { metavr.os.Build.Version.getDisplayName() },
      { horizonos.os.Build.Version.getDisplayName() },
    )
    for (read in readers) {
      val name = readOrNull(read) ?: continue
      if (name.isNotBlank()) return name
    }
    return null
  }

  private fun <T> readOrNull(read: () -> T): T? {
    try {
      return read()
    } catch (_: NoClassDefFoundError) {
      return null
    } catch (_: NoSuchMethodError) {
      return null
    }
  }
}
