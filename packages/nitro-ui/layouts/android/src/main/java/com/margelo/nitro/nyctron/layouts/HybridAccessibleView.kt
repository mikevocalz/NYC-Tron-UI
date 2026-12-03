package com.margelo.nitro.nyctron.layouts

import androidx.annotation.Keep
import com.facebook.proguard.annotations.DoNotStrip
import com.margelo.nitro.core.Callback
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.renderer.ViewOperations
import com.margelo.nitro.renderer.ViewState

/**
 * Screen-reader semantics for a NitroUI container. The NitroUI 0.3.0
 * renderer's View sets no content description, role or importance, so panes,
 * tabs and rail items need this to be labelled, selectable and hidden when
 * covered. `accessibilityViewIsModal` and the escape gesture are iOS
 * concepts; TalkBack relies on the covered panes being hidden instead.
 */
@Keep
@DoNotStrip
class HybridAccessibleView
private constructor(
  private val group: AccessibleViewGroup,
  override val nativeState: ViewState,
) : HybridAccessibleViewSpec(), NativeView, ViewOperations by nativeState {
  override var accessibilityLabel: String? = null
    set(value) {
      field = value
      group.contentDescription = value
    }

  override var accessibilityRole: AccessibilityRole = AccessibilityRole.NONE
    set(value) {
      field = value
      group.role = value
      group.applyImportance(accessibilityElementsHidden)
    }

  override var accessibilitySelected: Boolean = false
    set(value) {
      field = value
      group.selectedForAccessibility = value
    }

  override var accessibilityElementsHidden: Boolean = false
    set(value) {
      field = value
      group.applyImportance(value)
    }

  override var accessibilityViewIsModal: Boolean = false

  override var onAccessibilityActivate: Callback<() -> Unit>? = null
    set(value) {
      field = value
      group.onActivate = value
    }

  override var onAccessibilityEscape: Callback<() -> Unit>? = null

  init {
    nativeState.bind(this)
  }

  companion object : HybridAccessibleViewSpec.Companion {
    override fun constructor(): HybridAccessibleView {
      val group = AccessibleViewGroup(AndroidHost.context)
      return HybridAccessibleView(group, ViewState(group))
    }
  }
}
