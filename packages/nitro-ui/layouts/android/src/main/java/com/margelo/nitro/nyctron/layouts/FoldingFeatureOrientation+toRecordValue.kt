package com.margelo.nitro.nyctron.layouts

import androidx.window.layout.FoldingFeature

internal fun FoldingFeature.Orientation.toRecordValue(): String? = when (this) {
  FoldingFeature.Orientation.HORIZONTAL -> "horizontal"
  FoldingFeature.Orientation.VERTICAL -> "vertical"
  else -> null
}
