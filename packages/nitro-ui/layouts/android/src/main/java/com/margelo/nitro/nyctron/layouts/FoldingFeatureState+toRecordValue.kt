package com.margelo.nitro.nyctron.layouts

import androidx.window.layout.FoldingFeature

internal fun FoldingFeature.State.toRecordValue(): String? = when (this) {
  FoldingFeature.State.FLAT -> "flat"
  FoldingFeature.State.HALF_OPENED -> "halfOpened"
  else -> null
}
