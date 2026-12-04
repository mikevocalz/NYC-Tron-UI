import type {StyleProp,ViewStyle} from "react-native";
import {progressA11y,type ProgressValueContext} from "./progress-model.ts";

export interface CircularProgressProps {
  /** A name in words, for example "Install progress". */
  label:string;
  /** Current value, clamped to the inclusive min and max. */
  value:number;
  min?:number;
  max?:number;
  /** Format the text and accessible value. Defaults to a whole percent. */
  valueText?:(value:number,context:ProgressValueContext)=>string;
  /** Native indicator tint. Omit for the operating system's own tint. */
  color?:string;
  className?:string;
  style?:StyleProp<ViewStyle>;
  testID?:string;
}

export function circularProgressModel({label,value,min,max,valueText}:CircularProgressProps) {
  if(!label.trim())throw new TypeError("CircularProgress needs a label");
  if(!Number.isFinite(value))throw new RangeError("CircularProgress needs a finite value");
  return progressA11y({label,value,min,max,valueText});
}
