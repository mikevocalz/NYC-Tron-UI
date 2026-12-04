import { View, type ViewProps } from "react-native";
import { joinClasses } from "../styles.ts";

export type LoadingSkeletonVariant = "line" | "card" | "avatar" | "custom";

export interface LoadingSkeletonProps extends Pick<ViewProps, "style" | "testID"> {
  variant?: LoadingSkeletonVariant;
  /** The kit renders at least one block and caps placeholder lists at 64. */
  count?: number;
  /** Applied to each block; supply dimensions for the custom variant. */
  className?: string;
}

const shape: Record<LoadingSkeletonVariant, string> = {
  line: "h-4 w-full rounded-sm",
  card: "h-32 w-full rounded-card",
  avatar: "h-12 w-12 rounded-full",
  custom: "rounded-card",
};

const hidden = { "aria-hidden": true, accessibilityElementsHidden: true,
  importantForAccessibility: "no-hide-descendants" as const };

/** A static placeholder, hidden from assistive technology. Name loading on the surrounding region. */
export function LoadingSkeleton({ variant = "line", count = 1, className, style, testID }: LoadingSkeletonProps) {
  const length = Number.isFinite(count) ? Math.max(1, Math.min(64, Math.floor(count))) : 1;
  const block = (index: number) => (
    <View key={index} {...hidden} testID={length === 1 ? testID : undefined}
      style={style} {...{ className: joinClasses("bg-surface-sunken", shape[variant], className) }}/>
  );
  if (length === 1) return block(0);
  return <View {...hidden} testID={testID} {...{ className: "gap-2" }}>
    {Array.from({ length }, (_, index) => block(index))}
  </View>;
}
