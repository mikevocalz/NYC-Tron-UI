// Adapted from Universal Spatial Starter PR #118 (MIT); see THIRD_PARTY_NOTICES.md.
import { useId, type ComponentType } from "react";
import { Platform, useWindowDimensions } from "react-native";
import { AdaptiveColumn } from "../layout/AdaptiveColumns.tsx";
import { joinClasses } from "../styles.ts";
import { HelperText } from "./Field.tsx";
import type { RadioGroupItemProps, RadioGroupProps } from "./Radio.types.ts";

export interface PickerOption {
  value: string;
  label: string;
  description?: string;
  detail?: string;
  disabled?: boolean;
}

export interface OptionPickerProps {
  label: string;
  options: readonly PickerOption[];
  /** Omit for no selection. */
  value?: string;
  onValueChange: (value: string) => void;
  layout?: "list" | "cards";
  /** Help text under the choices. */
  description?: string;
  /** @deprecated Use `description`, the name Field, TextField and Select share. */
  hint?: string;
  /** What is wrong and how to fix it. Shown instead of the description and announced. */
  error?: string;
  disabled?: boolean;
  className?: string;
}

interface RadioComponents {
  Group: ComponentType<RadioGroupProps>;
  Item: ComponentType<RadioGroupItemProps>;
}

/** The host-specific radio owns focus, checked state and native control semantics. */
export function createOptionPicker({ Group, Item }: RadioComponents) {
  return function OptionPicker({
    label, options, value, onValueChange, layout = "list", description, hint: hintProp, error, disabled = false, className,
  }: OptionPickerProps) {
    // The canonical name wins over the deprecated one.
    const hint = description ?? hintProp;
    const id = useId();
    const { fontScale } = useWindowDimensions();
    const cards = layout === "cards";
    const seen = new Set<string>();
    for (const option of options) {
      if (!option.value.trim() || !option.label.trim() || seen.has(option.value)) {
        throw new TypeError("OptionPicker options need distinct nonempty values and labels");
      }
      seen.add(option.value);
    }
    const helper = error || hint;
    const helperId = helper ? id + "-helper" : undefined;
    const web = Platform.OS === "web";
    return <Group label={label} value={value ?? ""} onValueChange={onValueChange} disabled={disabled}
      orientation={cards ? "horizontal" : "vertical"}
      className={className} itemsClassName="gap-2"
      accessibilityHint={web ? undefined : helper}
      {...(web ? { "aria-describedby": helperId, "aria-invalid": !!error } : {})}>
      {options.map(option => {
        const description = [option.description, option.detail].filter(Boolean).join(" · ");
        const item = <Item key={option.value} value={option.value} label={option.label} disabled={option.disabled}
          description={description || undefined}
          className={joinClasses("px-3", cards && "rounded-control border bg-surface-raised",
            cards && (option.value === value ? "border-accent" : "border-border"))}/>;
        return cards ? <AdaptiveColumn key={option.value} minWidth={168 * Math.max(1, fontScale)}>{item}</AdaptiveColumn> : item;
      })}
      {helper ? <HelperText key="option-picker-helper" nativeID={helperId} tone={error ? "error" : "default"}
        className="w-full">{helper}</HelperText> : null}
    </Group>;
  };
}
