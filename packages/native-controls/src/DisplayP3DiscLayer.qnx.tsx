import { useId } from "react";
import { View } from "react-native";
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from "react-native-svg";
import type { DisplayP3DiscLayerProps } from "./DisplayP3DiscLayer.types.ts";
export type { DisplayP3DiscLayerProps } from "./DisplayP3DiscLayer.types.ts";

// These channels represent the HSV input space, independent of the app theme.
function rgb(red: number, green: number, blue: number) {
  const channels = [red, green, blue].map(channel => Math.round(channel * 255));
  return `rgb(${channels.join(",")})`;
}

function hue(degrees: number) {
  const channel = (offset: number) => {
    const position = (degrees / 60 + offset) % 6;
    return 1 - Math.max(0, Math.min(position, 4 - position, 1));
  };
  return rgb(channel(5), channel(3), channel(1));
}

// Positive hue runs counterclockwise from three o'clock. Overlap the edges
// slightly so antialiasing does not introduce transparent rays between paths.
function point(degrees: number) {
  const angle = degrees * Math.PI / 180;
  return `${Math.cos(angle) * 100} ${-Math.sin(angle) * 100}`;
}

// Reuse the geometry across resizes and brightness changes.
const wheel = Array.from({ length: 180 }, (_, index) => {
  const angle = index * 2;
  const d = `M0 0 L${point(angle - 1.5)} A100 100 0 0 0 ${point(angle + 1.5)} Z`;
  return <Path key={angle} d={d} fill={hue(angle)} />;
});

/**
 * Input-free sRGB preview for Qt hosts with the QNX SVG adapter enabled.
 * Hue is sampled every two degrees. This does not reproduce P3 primaries or
 * certify wide-gamut output. The caller still owns the original HSV values.
 */
export function DisplayP3DiscLayer({ size, value }: DisplayP3DiscLayerProps) {
  const gradient = "saturation" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  if (!Number.isFinite(size) || size < 120 || size > 800 || !Number.isFinite(value) || value < 0 || value > 1) {
    throw new RangeError("Display P3 disc requires size 120..800 and value 0..1");
  }
  const white = rgb(1, 1, 1);
  return (
    <View pointerEvents="none" accessible={false} accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants" style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="-100 -100 200 200">
        <Defs>
          <RadialGradient id={gradient} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor={white} />
            <Stop offset="100%" stopColor={white} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        {wheel}
        <Circle r={100} fill={`url(#${gradient})`} />
        <Circle r={100} fill={rgb(0, 0, 0)} fillOpacity={1 - value} />
      </Svg>
    </View>
  );
}
