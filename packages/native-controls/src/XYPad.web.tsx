import { View, type GestureResponderEvent } from "react-native";
import { SliderField } from "@nyc-tron/ui/components/shell/SliderField";
import { useLocalStore } from "@nyc-tron/ui/components/useLocalStore";
import type { XYPadProps, XYPoint } from "./XYPad.types.ts";
export type { XYPadProps, XYPoint } from "./XYPad.types.ts";

const clamp = (value: number) => Math.min(1, Math.max(0, value));
// Same orientation as the SwiftUI and Compose pads: y is 1 at the top edge.
const pointAt = (event: GestureResponderEvent, size: number): XYPoint =>
  ({ x: clamp(event.nativeEvent.locationX / size), y: clamp(1 - event.nativeEvent.locationY / size) });

/**
 * Browser build: a pointer pad plus two NYC-Tron SliderFields for X and Y,
 * so keyboard and screen-reader users set the same two values. The pad
 * previews while the pointer moves and commits once on release.
 */
export function XYPad({ label, x, y, size = 180, enabled = true, onPreview, onCommit, onError }: XYPadProps) {
  if (![x, y, size].every(Number.isFinite) || size <= 0 || x < 0 || x > 1 || y < 0 || y > 1) throw new RangeError("Invalid XYPad bounds");
  const [preview, store] = useLocalStore<XYPoint | undefined>(() => undefined);
  const shown = preview ?? { x, y };
  const commit = (value: XYPoint) => {
    try { Promise.resolve(onCommit(value)).catch(error => onError?.(error)); }
    catch (error) { onError?.(error); }
  };
  const move = (event: GestureResponderEvent) => { const value = pointAt(event, size); store.set(value); onPreview?.(value); };
  const release = (event: GestureResponderEvent) => { const value = pointAt(event, size); store.set(undefined); commit(value); };
  return (
    <View role="group" aria-label={label} style={{ width: Math.max(size, 220), gap: 8 }}>
      <View aria-hidden importantForAccessibility="no-hide-descendants"
        onStartShouldSetResponder={() => enabled} onMoveShouldSetResponder={() => enabled}
        onResponderGrant={move} onResponderMove={move} onResponderRelease={release}
        onResponderTerminate={() => store.set(undefined)}
        style={{ width: size, height: size, opacity: enabled ? 1 : 0.5, cursor: enabled ? "crosshair" : "default" } as object}
        {...{ className: "rounded-card border border-border bg-surface-sunken" }}>
        <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: size / 2, height: 0, borderTopWidth: 1 }} {...{ className: "border-border" }} />
        <View pointerEvents="none" style={{ position: "absolute", top: 0, bottom: 0, left: size / 2, width: 0, borderLeftWidth: 1 }} {...{ className: "border-border" }} />
        <View pointerEvents="none" style={{ position: "absolute", width: 20, height: 20, borderRadius: 10, borderWidth: 3,
          left: shown.x * size - 10, top: (1 - shown.y) * size - 10 }} {...{ className: "border-primary bg-surface-raised" }} />
      </View>
      <SliderField label={`${label} X`} value={x} min={0} max={1} step={0.01} disabled={!enabled}
        onPreview={value => onPreview?.({ x: value, y })} onCommit={value => commit({ x: value, y })} />
      <SliderField label={`${label} Y`} value={y} min={0} max={1} step={0.01} disabled={!enabled}
        onPreview={value => onPreview?.({ x, y: value })} onCommit={value => commit({ x, y: value })} />
    </View>
  );
}
