import * as Native from "react-native";
import type { ChangeEvent, ReactElement } from "react";
import { Input as TextInput } from "./Input.tsx";
import { joinClasses } from "../styles.ts";
import type { InputProps } from "./types.ts";

type Factory = (tag: string, props: object) => ReactElement;
const create = (Native as unknown as { unstable_createElement: Factory }).unstable_createElement;

/** Semantic input boundary: calendar fields use the browser control, not a plain RNW text input. */
export function Input(props: InputProps) {
  if (props.type !== "date" && props.type !== "time") return <TextInput {...props}/>;
  const { type, value, defaultValue, min, max, editable, id, className, style, testID, onChangeText } = props;
  const classes = joinClasses("min-h-11 min-w-0", className);
  return create("input", {
    type, value, defaultValue, min, max, id, testID, disabled: editable === false,
    "aria-label": props["aria-label"] ?? props.accessibilityLabel,
    "aria-labelledby": props.accessibilityLabelledBy,
    onChange: (event: ChangeEvent<HTMLInputElement>) => onChangeText?.(event.currentTarget.value),
    style: [classes ? { $$css: true, tw: classes } : undefined, style],
  });
}
