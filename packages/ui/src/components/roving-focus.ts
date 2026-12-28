/**
 * Roving focus over a row or column of focus stops (WAI-ARIA APG tabs,
 * radio groups, toolbars and menus). Pure and import-free: forms/choice-keys
 * and shell/shell-keys both answer through it, so their public helpers share
 * one set of rules. Internal; not a package subpath.
 *
 * Horizontal arrows follow reading direction: in RTL, ArrowLeft moves to the
 * next stop. Vertical arrows never flip.
 */

/** Which arrow keys move focus: Left/Right, Up/Down, or all four. */
export type RovingAxis = "horizontal" | "vertical" | "both";

/** Options for {@linkcode nextRovingIndex} and {@linkcode nextEnabledIndex}. */
export interface RovingOptions {
  /** @default "horizontal" */
  axis?: RovingAxis;
  /** Right-to-left reading direction; flips Left and Right only. @default false */
  rtl?: boolean;
  /** Arrows wrap past the ends; otherwise they stop at the first and last stop. @default true */
  wrap?: boolean;
}

/** +1 or -1 for an arrow key that moves along `axis`, or null for any other key. */
export function arrowStep(key: string, axis: RovingAxis, rtl: boolean): 1 | -1 | null {
  const horizontal = axis !== "vertical", vertical = axis !== "horizontal";
  if (horizontal && key === "ArrowRight") return rtl ? -1 : 1;
  if (horizontal && key === "ArrowLeft") return rtl ? 1 : -1;
  if (vertical && key === "ArrowDown") return 1;
  if (vertical && key === "ArrowUp") return -1;
  return null;
}

/**
 * Next stop in `enabled`, a list of focusable indexes in visual order. Arrows
 * step (wrapping unless `wrap` is false); Home and End jump to the first and
 * last stop. A `current` that is not in `enabled` (for example -1) enters at
 * the first stop going forward and the last going back. Returns null for any
 * other key, or when nothing is enabled.
 */
export function nextEnabledIndex(
  enabled: readonly number[], current: number, key: string,
  { axis = "horizontal", rtl = false, wrap = true }: RovingOptions = {},
): number | null {
  if (!enabled.length) return null;
  if (key === "Home") return enabled[0]!;
  if (key === "End") return enabled[enabled.length - 1]!;
  const step = arrowStep(key, axis, rtl);
  if (step === null) return null;
  const at = enabled.indexOf(current);
  if (at < 0) return step === 1 ? enabled[0]! : enabled[enabled.length - 1]!;
  const next = at + step;
  if (wrap) return enabled[(next + enabled.length) % enabled.length]!;
  return enabled[Math.max(0, Math.min(enabled.length - 1, next))]!;
}

/** Indexes whose `disabled` entry is false, in order. */
export function enabledIndexes(disabled: readonly boolean[]): number[] {
  return disabled.flatMap((off, i) => (off ? [] : [i]));
}

/**
 * {@linkcode nextEnabledIndex} over the entries of `disabled` that are false:
 * the next stop for a key in a single-select group.
 */
export function nextRovingIndex(
  current: number, key: string, disabled: readonly boolean[], options: RovingOptions = {},
): number | null {
  return nextEnabledIndex(enabledIndexes(disabled), current, key, options);
}

/**
 * Roving tabindex: only the selected stop is a Tab stop. With no selection
 * (or a disabled one) the first enabled stop takes it; -1 when none is enabled.
 */
export function rovingStop(selected: number, disabled: readonly boolean[]): number {
  if (selected >= 0 && selected < disabled.length && !disabled[selected]) return selected;
  return disabled.findIndex(off => !off);
}

/**
 * True when a DOM node lays out right to left (React Native Web and desktop
 * hosts with a DOM). Native callers use `I18nManager.isRTL`. False for a
 * missing node or a host without `getComputedStyle`.
 */
export function nodeIsRTL(node: unknown): boolean {
  const view = globalThis as { getComputedStyle?: (n: unknown) => { direction?: string } };
  if (!node || typeof view.getComputedStyle !== "function") return false;
  try { return view.getComputedStyle(node).direction === "rtl"; } catch { return false; }
}
