import { Host } from "@expo/ui";
import { requireNativeView } from "expo";
import type { NativeSyntheticEvent } from "react-native";

import type { ArcKnobProps } from "./ArcKnob.types.ts";
export type { ArcKnobProps } from "./ArcKnob.types.ts";
type ValueEvent = NativeSyntheticEvent<{ value: number }>;
type NativeArcProps = Pick<ArcKnobProps, "label"|"value"|"minimum"|"maximum"|"step"|"enabled"|"accentColor"|"textColor"> & {
  onPreview?: (event: ValueEvent) => void;
  onCommit?: (event: ValueEvent) => void;
};
const NativeArcKnobView = requireNativeView<NativeArcProps>("NYCTronInstruments", "TronArcKnobView");
export function ArcKnob({size=112,enabled=true,onPreview,onCommit,onError,...props}:ArcKnobProps) {
  if (![props.minimum,props.maximum,props.step,props.value,size].every(Number.isFinite) ||
      props.maximum<=props.minimum || props.step<=0 || size<=0) {
    throw new RangeError("Invalid native ArcKnob bounds or size");
  }
  const committed=(event:ValueEvent)=>{
    const value=event.nativeEvent.value;
    if(!Number.isFinite(value))return;
    try { Promise.resolve(onCommit(value)).catch(error=>onError?.(error)); }
    catch(error) { onError?.(error); }
  };
  return <Host style={{width:size,height:size}}>
    <NativeArcKnobView {...props} enabled={enabled}
      onPreview={event=>{const v=event.nativeEvent.value;if(Number.isFinite(v))onPreview?.(v);}}
      onCommit={committed} />
  </Host>;
}
