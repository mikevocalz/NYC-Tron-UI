import * as ReactNative from "react-native";
import type { ReactElement } from "react";
import type { DisplayP3DiscLayerProps } from "./DisplayP3DiscLayer.types.ts";
export type { DisplayP3DiscLayerProps } from "./DisplayP3DiscLayer.types.ts";

type Factory = (tag: string, props: object) => ReactElement;
const createElement = (ReactNative as unknown as { unstable_createElement?: Factory }).unstable_createElement;
const p3 = (r: number, g: number, b: number, a = 1) => `color(display-p3 ${r} ${g} ${b} / ${a})`;
// Hue 0 sits at three o'clock and rises counterclockwise, as in the native
// disc (atan2(-y, x)); CSS conic gradients run clockwise from 90deg here.
const HUES = [p3(1, 0, 0), p3(1, 0, 1), p3(0, 0, 1), p3(0, 1, 1), p3(0, 1, 0), p3(1, 1, 0), p3(1, 0, 0)].join(", ");

/**
 * Browser build: the same input-free HSV disc, painted by CSS gradients
 * interpolated in the Display P3 space. Browsers on sRGB displays gamut-map
 * it; wide-gamut output depends on the viewer's display, as on native.
 */
export function DisplayP3DiscLayer({ size, value }: DisplayP3DiscLayerProps) {
  if (!Number.isFinite(size) || size < 120 || size > 800 || !Number.isFinite(value) || value < 0 || value > 1) {
    throw new RangeError("Display P3 disc requires size 120..800 and value 0..1");
  }
  if (typeof createElement !== "function") throw new Error("DisplayP3DiscLayer's browser build needs react-native-web");
  return createElement("div", {
    "aria-hidden": true,
    style: {
      width: size, height: size, borderRadius: size / 2, overflow: "hidden", pointerEvents: "none", flexShrink: 0,
      // Brightness darkens the whole disc; saturation fades to the centre's white.
      backgroundImage: `linear-gradient(${p3(0, 0, 0, 1 - value)}, ${p3(0, 0, 0, 1 - value)}), `
        + `radial-gradient(closest-side, ${p3(1, 1, 1)}, ${p3(1, 1, 1, 0)}), `
        + `conic-gradient(in display-p3 from 90deg, ${HUES})`,
    },
  });
}
