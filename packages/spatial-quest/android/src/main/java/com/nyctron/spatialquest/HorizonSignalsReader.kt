package com.nyctron.spatialquest

import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import metavrx.os.HorizonOsDetector

/**
 * Reads Horizon OS signals. Cheap PackageManager lookups, safe on any thread.
 *
 * Detection is Meta's documented runtime check, HorizonOsDetector.isOnHorizonOs
 * (com.meta.metavrx.util:util 1.0.0, "Meta VR OS Utility Library"). Its
 * bytecode checks the system features `horizonos.software.horizon_os` and
 * `oculus.hardware.standalone_vr`; both are also reported on their own.
 */
internal object HorizonSignalsReader {
  private const val FEATURE_HORIZON_OS = "horizonos.software.horizon_os"
  private const val FEATURE_STANDALONE_VR = "oculus.hardware.standalone_vr"
  private const val FEATURE_HEAD_TRACKING = "android.hardware.vr.headtracking"

  fun read(context: Context): HorizonSignalsRecord {
    val packageManager = context.packageManager
    return HorizonSignalsRecord(
      horizonOs = HorizonOsDetector.isOnHorizonOs(context),
      featureHorizonOs = packageManager.hasSystemFeature(FEATURE_HORIZON_OS),
      featureStandaloneVr = packageManager.hasSystemFeature(FEATURE_STANDALONE_VR),
      featureHeadTracking = packageManager.hasSystemFeature(FEATURE_HEAD_TRACKING),
      metaVrSdkVersion = MetaVrOsVersion.sdkVersion(),
      horizonOsDisplayName = MetaVrOsVersion.displayName(),
      panelActivityDeclared = isPanelActivityDeclared(context, packageManager),
      androidSdkInt = Build.VERSION.SDK_INT,
    )
  }

  private fun isPanelActivityDeclared(context: Context, packageManager: PackageManager): Boolean {
    try {
      packageManager.getActivityInfo(ComponentName(context, QuestPanelActivity::class.java), 0)
      return true
    } catch (_: PackageManager.NameNotFoundException) {
      return false
    }
  }
}
