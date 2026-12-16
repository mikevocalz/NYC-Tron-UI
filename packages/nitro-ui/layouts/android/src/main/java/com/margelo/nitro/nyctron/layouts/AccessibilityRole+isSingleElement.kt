package com.margelo.nitro.nyctron.layouts

/** Roles read as one element by their label rather than through their children. */
internal fun AccessibilityRole.isSingleElement(): Boolean = when (this) {
  AccessibilityRole.BUTTON, AccessibilityRole.TAB, AccessibilityRole.HEADER -> true
  else -> false
}
