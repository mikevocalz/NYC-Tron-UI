import {Text,View,type ViewStyle} from "react-native";
import {joinClasses} from "../styles.ts";
import {circularProgressModel,type CircularProgressProps} from "./CircularProgress.types.ts";
export type {CircularProgressProps} from "./CircularProgress.types.ts";

/** A determinate circular gauge. Uses theme colors and always shows the value as text. */
export function CircularProgress(props:CircularProgressProps) {
  const {label,testID,className,style}=props;
  const {fraction,accessibilityValue}=circularProgressModel(props);
  const percent=fraction*100;
  const ring:ViewStyle&{backgroundImage:string;maskImage:string}={
    width:40,height:40,borderRadius:20,flexShrink:0,
    backgroundImage:`conic-gradient(var(--color-primary) ${percent}%, var(--color-border) 0)`,
    maskImage:"radial-gradient(transparent 13px, black 14px)",
  };
  return <View testID={testID} role="progressbar" aria-label={label}
    aria-valuemin={accessibilityValue.min} aria-valuemax={accessibilityValue.max}
    aria-valuenow={accessibilityValue.now} aria-valuetext={accessibilityValue.text}
    style={style} {...{className:joinClasses("flex-row items-center gap-3",className)}}>
    <View aria-hidden style={ring} {...{className:"forced-colors:hidden"}}/>
    <Text aria-hidden {...{className:"text-sm font-semibold text-text"}}>{label}: {accessibilityValue.text}</Text>
  </View>;
}
