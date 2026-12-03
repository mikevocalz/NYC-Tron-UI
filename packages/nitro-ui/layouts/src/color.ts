import { processColor, type ColorValue } from "nitro-ui-renderer";

/** `color` with its alpha replaced, for scrims and pressed states derived from theme tokens. */
export function withAlpha(color: ColorValue, alpha: number): number {
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255);
  return ((processColor(color) & 0xffffff00) | a) >>> 0;
}
