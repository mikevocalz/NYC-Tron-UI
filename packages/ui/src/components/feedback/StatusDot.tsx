// Adapted from Universal Spatial Starter PR #120 (MIT); see THIRD_PARTY_NOTICES.md.
import { View, type ViewProps } from "react-native";
import { joinClasses } from "../styles.ts";

export type StatusDotTone = "neutral" | "info" | "success" | "danger" | "accent" | "ink";
export type StatusDotSize = "sm" | "md" | "lg";

export interface StatusDotProps extends Pick<ViewProps, "style" | "testID"> {
  /** Omit beside text that already names the state. */
  label?: string;
  tone?: StatusDotTone;
  size?: StatusDotSize;
  className?: string;
}

const toneClass: Record<StatusDotTone, string> = {
  neutral: "border-text-muted",
  info: "border-info",
  success: "border-success",
  danger: "border-danger",
  accent: "border-accent",
  ink: "border-text",
};
const sizePx: Record<StatusDotSize, number> = { sm: 8, md: 10, lg: 12 };

/** A non-interactive marker. Name its state in adjacent text or through label. */
export function StatusDot({ label, tone = "neutral", size = "md", className, style, testID }: StatusDotProps) {
  const name = label?.trim();
  const diameter = sizePx[size];
  return <View testID={testID} accessible={!!name}
    accessibilityRole={name ? "image" : undefined} accessibilityLabel={name || undefined}
    aria-hidden={!name} accessibilityElementsHidden={!name}
    importantForAccessibility={name ? "yes" : "no-hide-descendants"}
    style={[{ width: diameter, height: diameter, borderRadius: diameter / 2, borderWidth: diameter / 2, flexShrink: 0 }, style]}
    {...{ className: joinClasses(toneClass[tone], className) }}/>;
}
