import type { ReactNode,Ref,ComponentRef } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View, type PressableProps } from "react-native";
import { accessibilityStateForRole } from "./web-aria-state.ts";
import { joinClasses } from "./styles.ts";
import { useTargetSize } from "./theme/theme-context.ts";

/**
 * Brand-neutral accessible press control. Native Chrome/Fluent/SwiftUI
 * wrappers are separate future adapters; this base is an RN presentational
 * component and does not pretend to be AppKit/WinUI.
 *
 * The consumer owns its --color-* / --radius-* / --shadow-* Tailwind values.
 */
export type ButtonVariant="primary"|"secondary"|"ghost"|"danger";
export type ButtonSize="sm"|"md"|"lg";
export interface ButtonProps extends Omit<PressableProps,"children"|"disabled"> {
  ref?:Ref<ComponentRef<typeof Pressable>>;
  title:string;
  /**
   * Optional app-owned minimum layout target, at least 44 points. The
   * default is the theme's `targetSize` (44 without a provider); a smaller
   * value here never shrinks the target below it.
   */
  targetSize?:number;
  numberOfLines?:number;
  icon?:ReactNode;
  variant?:ButtonVariant;
  size?:ButtonSize;
  disabled?:boolean;
  loading?:boolean;
  className?:string;
  /** Complete visual override: app supplies its own Tailwind recipe. */
  unstyled?:boolean;
  labelClassName?:string;
  iconClassName?:string;
}
const variants:Record<ButtonVariant,{root:string;label:string}>={
 primary:{root:"bg-primary border-border text-on-primary",label:"text-on-primary"},
 secondary:{root:"bg-surface-raised border-border",label:"text-text"},
 ghost:{root:"bg-transparent border-transparent",label:"text-text"},
 danger:{root:"bg-danger border-danger",label:"text-on-danger"}
};
const sizes:Record<ButtonSize,string>={
 sm:"gap-2 px-3 py-2",
 md:"gap-2 px-4 py-2.5",
 lg:"gap-3 px-5 py-3"
};
const minimumPressTarget = 44;

function targetAtLeast(value: unknown, minimum: number) {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(value, minimum) : minimum;
}

function targetMinimum(value: unknown, minimum: number, hasRequestedTarget: boolean) {
  const dimension = typeof value === "string" ? value.trim() : undefined;
  if (dimension && Platform.OS === "web") {
    if (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:%|[a-z]+)$/i.test(dimension)
      || /^(?:calc|min|max|clamp|var|env)\(/i.test(dimension)) {
      return `max(${minimum}px, ${dimension})`;
    }
    // Intrinsic sizes cannot be used in CSS max(). Keep the authored value
    // unless the caller explicitly requested a numeric target.
    if (!hasRequestedTarget) return dimension;
  }
  if (dimension && /^[+]?(?:\d+(?:\.\d*)?|\.\d+)%$/.test(dimension) && !hasRequestedTarget) {
    // Yoga cannot combine a percentage and a point minimum.
    return dimension;
  }
  return targetAtLeast(value,minimum);
}

export function Button({
  title,targetSize,numberOfLines,icon,variant="primary",size="md",disabled=false,loading=false,
  className,unstyled=false,labelClassName,iconClassName,onPress,style,...rest
}:ButtonProps) {
  if(numberOfLines!==undefined&&(!Number.isInteger(numberOfLines)||numberOfLines<1||numberOfLines>64))throw new RangeError('Invalid button label line limit');
  const themeTarget=targetAtLeast(useTargetSize(),minimumPressTarget);
  const off=disabled||loading;
  const selected=variants[variant];
  const requestedTarget=typeof targetSize==="number"&&Number.isFinite(targetSize)
    ? targetAtLeast(targetSize,themeTarget) : undefined;
  const minWidth=requestedTarget??themeTarget;
  const minHeight=requestedTarget??(!unstyled&&size==="lg"?Math.max(48,themeTarget):themeTarget);
  return (
    <Pressable
      {...rest}
      {...{className:joinClasses(
        !unstyled&&"flex-row items-center justify-center",
        !unstyled&&"rounded-control border active:opacity-80 focus-visible:ring-2 focus-visible:ring-focus motion-reduce:transition-none",
        !unstyled&&sizes[size],!unstyled&&selected.root,
        !unstyled&&off&&"opacity-50",className
      )}}
      style={state=>{
        const authored=typeof style==="function"?style(state):style;
        const dimensions=authored?StyleSheet.flatten(authored):undefined;
        // A real layout target also works for pointer activation and inside parents
        // that clip hitSlop. An authored larger minimum can still grow the target.
        return [authored,{
          minWidth:targetMinimum(dimensions?.minWidth,minWidth,requestedTarget!==undefined),
          minHeight:targetMinimum(dimensions?.minHeight,minHeight,requestedTarget!==undefined)
        }];
      }}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={rest.accessibilityLabel??title}
      // A caller's selected or checked state stays native-only on a web button (see web-aria-state.ts).
      accessibilityState={accessibilityStateForRole(rest.role??"button",{...rest.accessibilityState,disabled:off,busy:loading})}
      aria-disabled={off}
      aria-busy={loading}
      onPress={onPress}
    >
      {!unstyled&&loading ? <ActivityIndicator accessibilityLabel="Loading" /> : null}
      {icon ? <View {...{className:joinClasses(!unstyled&&"items-center justify-center",iconClassName)}}>{icon}</View> : null}
      <Text numberOfLines={numberOfLines} style={unstyled?undefined:{flexShrink:1}} {...{className:joinClasses(!unstyled&&"font-semibold",!unstyled&&selected.label,labelClassName)}}>{title}</Text>
    </Pressable>
  );
}
