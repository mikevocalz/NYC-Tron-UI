package com.margelo.nitro.nyctron.layouts

import android.app.Activity
import androidx.window.layout.FoldingFeature
import androidx.window.layout.WindowLayoutInfo

/**
 * Every FoldingFeature in this layout as a "division" region, ported from
 * @nyc-tron/reserved-regions. WindowManager reports window-relative physical
 * pixels; dividing by the display density gives the dp NitroUI lays out in.
 */
internal fun WindowLayoutInfo.toReservedRegionRecords(activity: Activity): Array<ReservedRegionRecord> {
  val density = activity.resources.displayMetrics.density.toDouble()
  return displayFeatures
    .filterIsInstance<FoldingFeature>()
    .map { feature ->
      val bounds = feature.bounds
      return@map ReservedRegionRecord(
        kind = "division",
        x = bounds.left / density,
        y = bounds.top / density,
        width = bounds.width() / density,
        height = bounds.height() / density,
        margins = RegionMargins(top = 0.0, left = 0.0, bottom = 0.0, right = 0.0),
        // A FoldingFeature in the current layout is current. Whether it splits
        // the UI is reported separately, by `separating`.
        active = true,
        orientation = feature.orientation.toRecordValue(),
        state = feature.state.toRecordValue(),
        occlusionType = feature.occlusionType.toRecordValue(),
        separating = feature.isSeparating,
      )
    }
    .toTypedArray()
}
