import { Android, iOS } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'
import type { AccessibilityRole } from './AccessibilityRole'

export * from '#nitro/AccessibleView'

/**
 * A layout container that carries screen-reader semantics, which the NitroUI
 * 0.3.0 renderer's `View` does not expose: a label, a role, selection, hiding
 * a covered subtree and trapping focus in a modal pane. iOS sets UIKit
 * accessibility properties; Android sets the view's content description,
 * importance and an AccessibilityNodeInfo class name and selection.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridAccessibleView' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridAccessibleView' } })
export declare class AccessibleView extends View {
  public constructor()
  accessibilityLabel: string | undefined
  accessibilityRole: AccessibilityRole
  /** Selected tab or rail item. */
  accessibilitySelected: boolean
  /** Hides this subtree from assistive technology, e.g. a pane covered by an overlay. */
  accessibilityElementsHidden: boolean
  /** Keeps screen-reader focus inside this view while it is shown. iOS only; Android ignores it. */
  accessibilityViewIsModal: boolean
  /** Screen-reader activation of a `button` or `tab` (VoiceOver double tap, TalkBack click). */
  onAccessibilityActivate: (() => void) | undefined
  /** VoiceOver's two-finger scrub escape gesture. iOS only. */
  onAccessibilityEscape: (() => void) | undefined
}
