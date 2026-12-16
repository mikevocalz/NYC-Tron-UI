import { View, type ViewProps, type ViewStyle } from "react-native";
import { joinClasses } from "../styles.ts";
import { resolveStackSpace, type StackSpace } from "./stack-spacing.ts";

export interface DividerProps extends Omit<ViewProps, "children"> {
  orientation?: "horizontal" | "vertical";
  /** Margin at both ends: horizontal for a horizontal line, vertical for a vertical line. */
  inset?: StackSpace;
  className?: string;
}

/** A decorative one-point line using the app's border color. Explicit style stays last. */
export function Divider({ orientation = "horizontal", inset, className, style, ...rest }: DividerProps) {
  const margin = resolveStackSpace(inset);
  const line: ViewStyle = orientation === "vertical"
    ? { alignSelf: "stretch", width: 1, marginVertical: margin }
    : { alignSelf: "stretch", height: 1, marginHorizontal: margin };
  return <View {...rest} {...{ className: joinClasses("bg-border", className) }} style={[line, style]} />;
}
