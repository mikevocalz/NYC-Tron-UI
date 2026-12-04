import type * as React from "react";
import { registerView, viewPropsSetters, type SharedViewProps } from "nitro-ui-renderer";
import { AccessibleView as NativeAccessibleView } from "./specs/AccessibleView.nitro.ts";
import type { AccessibilityRole } from "./specs/AccessibilityRole.ts";

export type { AccessibilityRole } from "./specs/AccessibilityRole.ts";

/** Props for {@linkcode AccessibleView}. Layout, style and gestures are a NitroUI `View`'s. */
export interface AccessibleViewProps extends SharedViewProps {
  accessibilityLabel?: string;
  /** @default "none" */
  accessibilityRole?: AccessibilityRole;
  accessibilitySelected?: boolean;
  accessibilityElementsHidden?: boolean;
  accessibilityViewIsModal?: boolean;
  /** Screen-reader activation of a `button` or `tab`. Pair it with the same tap gesture action. */
  onAccessibilityActivate?: () => void;
  /** VoiceOver escape gesture (iOS). */
  onAccessibilityEscape?: () => void;
}

declare module "nitro-ui-renderer" {
  interface ViewDefinitionMap {
    NYCTronAccessibleView: { view: NativeAccessibleView; props: AccessibleViewProps };
  }
}

/**
 * A NitroUI container with screen-reader semantics: label, role, selection,
 * hidden subtree and modal focus. The 0.3.0 renderer's `View` has none of these.
 */
export const AccessibleView: React.ComponentType<AccessibleViewProps & React.RefAttributes<NativeAccessibleView>> = registerView("NYCTronAccessibleView", () => new NativeAccessibleView(), {
  ...viewPropsSetters,
  accessibilityLabel: (view, value) => { view.accessibilityLabel = value; },
  accessibilityRole: (view, value) => { view.accessibilityRole = value ?? "none"; },
  accessibilitySelected: (view, value) => { view.accessibilitySelected = value ?? false; },
  accessibilityElementsHidden: (view, value) => { view.accessibilityElementsHidden = value ?? false; },
  accessibilityViewIsModal: (view, value) => { view.accessibilityViewIsModal = value ?? false; },
  onAccessibilityActivate: (view, value) => { view.onAccessibilityActivate = value; },
  onAccessibilityEscape: (view, value) => { view.onAccessibilityEscape = value; },
});
