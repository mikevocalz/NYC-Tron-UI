package com.margelo.nitro.nyctron.layouts

import android.content.Context
import android.os.Bundle
import android.view.View
import android.view.accessibility.AccessibilityNodeInfo
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.NitroViewGroup

/**
 * The Android view behind AccessibleView. It lays out like any NitroUI
 * container and reports a role, a selection state and a click action to
 * TalkBack through its AccessibilityNodeInfo.
 */
internal class AccessibleViewGroup(context: Context) : NitroViewGroup(context) {
  var role: AccessibilityRole = AccessibilityRole.NONE
  var selectedForAccessibility = false
  var onActivate: Callback<() -> Unit>? = null

  override fun getAccessibilityClassName(): CharSequence = role.androidClassName()

  override fun onInitializeAccessibilityNodeInfo(info: AccessibilityNodeInfo) {
    super.onInitializeAccessibilityNodeInfo(info)
    info.isSelected = selectedForAccessibility
    if (role == AccessibilityRole.HEADER) info.isHeading = true
    if (onActivate != null) {
      info.isClickable = true
      info.addAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_CLICK)
    }
  }

  override fun performAccessibilityAction(action: Int, arguments: Bundle?): Boolean {
    val activate = onActivate
    if (action == AccessibilityNodeInfo.ACTION_CLICK && activate != null) {
      activate.callAndForget()
      return true
    }
    return super.performAccessibilityAction(action, arguments)
  }

  /** Children of a button, tab or header are read as this one element. */
  fun applyImportance(hidden: Boolean) {
    importantForAccessibility = when {
      hidden -> View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
      role == AccessibilityRole.NONE -> View.IMPORTANT_FOR_ACCESSIBILITY_AUTO
      else -> View.IMPORTANT_FOR_ACCESSIBILITY_YES
    }
    isScreenReaderFocusable = role.isSingleElement() && !hidden
  }
}
