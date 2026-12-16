// Adapted from Universal Spatial Starter PR #120 (MIT); see THIRD_PARTY_NOTICES.md.
import { View, type ViewProps } from "react-native";
import { joinClasses } from "../styles.ts";

export interface SceneFrameProps extends ViewProps {
  /** Width divided by height. The app can choose the ratio for its current pane. */
  aspectRatio?: number;
  className?: string;
  /** Remove the default radius and fill, keeping the frame geometry. */
  unstyled?: boolean;
}

/** Sizes and clips an app-owned scene. It does not load or control a renderer. */
export function SceneFrame({ aspectRatio = 1, className, unstyled = false, style, ...rest }: SceneFrameProps) {
  if (!Number.isFinite(aspectRatio) || aspectRatio <= 0) {
    throw new RangeError("SceneFrame aspectRatio must be a positive finite number");
  }
  return <View {...rest} style={[{ position: "relative", width: "100%", minWidth: 0, aspectRatio, overflow: "hidden" }, style]}
    {...{ className: joinClasses(!unstyled && "rounded-card bg-surface-sunken", className) }}/>;
}
