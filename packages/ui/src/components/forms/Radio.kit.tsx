import { createContext, use, useMemo } from "react";
import { Pressable, Text, View } from "react-native";
import { joinClasses } from "../styles.ts";
import { useTargetSize } from "../theme/theme-context.ts";
import { requireName } from "./toggle-model.ts";
import type { RadioGroupItemProps, RadioGroupProps } from "./Radio.types.ts";

export type { RadioGroupItemProps, RadioGroupProps, RadioProps } from "./Radio.types.ts";

type Selection = Pick<RadioGroupProps, "value" | "onValueChange" | "disabled" | "unstyled">;
const Group = createContext<Selection | null>(null);

/** Controlled Qt-hosted RN group. Keep each item focusable through layout wrappers. */
export function RadioGroup({
  ref, value, onValueChange, label, orientation = "vertical", disabled = false,
  colorScheme: _colorScheme, children, className, labelClassName, itemsClassName,
  unstyled = false, ...rest
}: RadioGroupProps) {
  const name = requireName("RadioGroup", label, rest["aria-label"] ?? rest.accessibilityLabel);
  const selection = useMemo(() => ({ value, onValueChange, disabled, unstyled }),
    [value, onValueChange, disabled, unstyled]);
  const horizontal = orientation === "horizontal";
  return (
    <View {...rest} ref={ref} accessibilityRole="radiogroup" accessibilityLabel={name}
      accessibilityState={{ ...rest.accessibilityState, disabled }}
      {...{ className: joinClasses(!unstyled && "gap-2", className) }}>
      {label ? <Text accessibilityElementsHidden importantForAccessibility="no"
        {...{ className: joinClasses(!unstyled && "text-sm font-semibold leading-5 text-text", labelClassName) }}>
        {label}
      </Text> : null}
      <View style={horizontal ? { flexDirection: "row", flexWrap: "wrap" } : undefined}
        {...{ className: joinClasses(!unstyled && horizontal && "gap-x-6", itemsClassName) }}>
        <Group value={selection}>{children}</Group>
      </View>
    </View>
  );
}

/** The host owns keyboard and pointer activation through a single Pressable. */
export function RadioGroupItem({
  ref, value, label, description, disabled = false, style, className, indicatorClassName,
  dotClassName, labelClassName, descriptionClassName, unstyled, ...rest
}: RadioGroupItemProps) {
  const target = useTargetSize();
  const group = use(Group);
  if (!group) throw new Error("RadioGroupItem must be rendered inside a RadioGroup");
  const name = requireName("RadioGroupItem", label, rest["aria-label"] ?? rest.accessibilityLabel);
  const styled = !(unstyled ?? group.unstyled);
  const off = disabled || !!group.disabled;
  const checked = group.value === value;
  return (
    <Pressable {...rest} ref={ref} accessibilityRole="radio" accessibilityLabel={name}
      accessibilityHint={rest.accessibilityHint ?? description}
      accessibilityState={{ ...rest.accessibilityState, checked, disabled: off }}
      aria-checked={checked} aria-disabled={off} disabled={off} focusable={!off && rest.focusable !== false}
      onPress={() => { if (!off && !checked) group.onValueChange(value); }}
      style={[{ minHeight: target, minWidth: target, flexDirection: "row", alignItems: "center" }, style]}
      {...{ className: joinClasses(styled && "gap-3 py-2.5 rounded-control focus-visible:ring-2 focus-visible:ring-focus",
        styled && off && "opacity-50", className) }}>
      <View aria-hidden importantForAccessibility="no-hide-descendants"
        style={{ width: 20, height: 20, borderWidth: 2, alignItems: "center", justifyContent: "center", flexShrink: 0 }}
        {...{ className: joinClasses(styled && "rounded-full bg-surface-raised",
          styled && (checked ? "border-primary" : "border-text-muted"), indicatorClassName) }}>
        {checked ? <View style={{ width: 10, height: 10, borderWidth: 5 }}
          {...{ className: joinClasses(styled && "rounded-full border-primary", dotClassName) }}/> : null}
      </View>
      {label || description ? <View style={{ flexShrink: 1 }}>
        {label ? <Text {...{ className: joinClasses(styled && "text-base leading-6 text-text", labelClassName) }}>
          {label}
        </Text> : null}
        {description ? <Text {...{ className: joinClasses(styled && "text-sm leading-5 text-text-muted", descriptionClassName) }}>
          {description}
        </Text> : null}
      </View> : null}
    </Pressable>
  );
}

export const Radio = RadioGroupItem;
