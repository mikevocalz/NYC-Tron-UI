package com.margelo.nitro.nyctron.layouts

/** The widget class TalkBack announces for a role ("Button", "Tab"). */
internal fun AccessibilityRole.androidClassName(): String = when (this) {
  AccessibilityRole.BUTTON -> "android.widget.Button"
  AccessibilityRole.TAB -> "android.widget.TabWidget"
  else -> "android.view.ViewGroup"
}
