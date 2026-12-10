package com.margelo.nitro.nyctron.layouts

import androidx.window.layout.FoldingFeature

internal fun FoldingFeature.OcclusionType.toRecordValue(): String? = when (this) {
  FoldingFeature.OcclusionType.NONE -> "none"
  FoldingFeature.OcclusionType.FULL -> "full"
  else -> null
}
