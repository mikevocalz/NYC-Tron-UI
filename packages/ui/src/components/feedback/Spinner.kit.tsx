import { ActivityIndicator, View } from "react-native";
import { joinClasses } from "../styles.ts";
import { useReducedMotion } from "./ProgressBar.shared.tsx";
import { assertSpinnerSize, type SpinnerProps, type SpinnerSize } from "./Spinner.types.ts";
export type { SpinnerProps, SpinnerSize } from "./Spinner.types.ts";

// The Qt item draws inside its Yoga box. Avoid a transform for the small size.
const diameter: Record<SpinnerSize, number> = { sm: 16, md: 20, lg: 36 };

/** Qt exposes generic View semantics, so keep the busy label on the wrapper. */
export function Spinner({
  ref, size = "md", label = "Loading", color, colorClassName, colorScheme: _scheme,
  className, unstyled: _unstyled, style, accessibilityLabel, accessibilityState, ...rest
}: SpinnerProps) {
  assertSpinnerSize(size);
  const reduced = useReducedMotion();
  return (
    <View accessible {...rest} ref={ref} style={[{ alignSelf: "flex-start" }, style]}
      {...{ className: joinClasses(className) }}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ ...accessibilityState, busy: true }}>
      <ActivityIndicator accessible={false} size={diameter[size]}
        animating={!reduced} hidesWhenStopped={false}
        {...(color === undefined ? {} : { color })}
        {...(colorClassName === undefined ? {} : { colorClassName })} />
    </View>
  );
}
