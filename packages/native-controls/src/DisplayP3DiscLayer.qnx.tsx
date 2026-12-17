import { useId, useMemo } from "react";
import { View } from "react-native";
import Svg, { Defs, Path, RadialGradient, Stop } from "react-native-svg";
import type { DisplayP3DiscLayerProps } from "./DisplayP3DiscLayer.types.ts";
import { previewP3 } from "./qt-p3-preview.ts";
export type { DisplayP3DiscLayerProps } from "./DisplayP3DiscLayer.types.ts";

// Positive hue runs counterclockwise from three o'clock. Small overlaps
// prevent antialiasing from exposing the background between sectors.
function point(degrees: number) {
  const angle = degrees * Math.PI / 180;
  return `${Math.cos(angle) * 100} ${-Math.sin(angle) * 100}`;
}

const sectors = Array.from({ length: 180 }, (_, index) => {
  const angle = index * 2;
  const d = `M0 0 L${point(angle - 1.5)} A100 100 0 0 0 ${point(angle + 1.5)} Z`;
  return {angle, d};
});
const stops = Array.from({length: 9}, (_, index) => index / 8);

/**
 * Sample saturation in Display P3 before clipping to the sRGB display.
 * A single white overlay on a clipped rim would lose in-gamut colours.
 * The app owns the unclipped values. Hardware P3 output is not implied.
 */
export function DisplayP3DiscLayer({ size, value }: DisplayP3DiscLayerProps) {
  const prefix = "disc" + useId().replace(/[^a-zA-Z0-9_-]/g, "") + "_";
  if (!Number.isFinite(size) || size < 120 || size > 800 || !Number.isFinite(value) || value < 0 || value > 1) {
    throw new RangeError("Display P3 disc requires size 120..800 and value 0..1");
  }
  const wheel = useMemo(() => sectors.map(({angle, d}) =>
    <Path key={angle} d={d} fill={`url(#${prefix}${angle})`} />
  ), [prefix]);
  const gradients = useMemo(() => sectors.map(({angle}) =>
    <RadialGradient key={angle} id={prefix + angle} gradientUnits="userSpaceOnUse"
      cx={0} cy={0} fx={0} fy={0} rx={100} ry={100}>
      {stops.map(s => <Stop key={s} offset={s} stopColor={previewP3(angle, s, value)} />)}
    </RadialGradient>
  ), [prefix, value]);
  return (
    <View pointerEvents="none" accessible={false} accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants" style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="-100 -100 200 200">
        <Defs>{gradients}</Defs>
        {wheel}
      </Svg>
    </View>
  );
}
