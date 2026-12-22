// Native region records -> @nyc-tron/core/folds ReservedRegion. Pure.
import type { ReservedRegion } from "@nyc-tron/core/folds";
import { NO_RESERVED_REGIONS, reservedRegionsEqual } from "@nyc-tron/core/folds";
import type { ReservedRegionRecord } from "./specs/ReservedRegionRecord.ts";

export const NO_REGIONS: readonly ReservedRegion[] = NO_RESERVED_REGIONS;

const finite = (n: number) => Number.isFinite(n);

/**
 * Typed records -> regions. Records with an unknown kind or a nonfinite or
 * negative frame are dropped instead of reaching the pane planner; unknown
 * optional values become absent.
 */
export function toReservedRegions(records: readonly ReservedRegionRecord[]): readonly ReservedRegion[] {
  const out: ReservedRegion[] = [];
  for (const r of records) {
    if ((r.kind !== "division" && r.kind !== "occlusion") ||
        ![r.x, r.y, r.width, r.height].every(finite) || r.width < 0 || r.height < 0) continue;
    const m = r.margins;
    const region: ReservedRegion = {
      kind: r.kind, x: r.x, y: r.y, width: r.width, height: r.height,
      margins: [m.top, m.left, m.bottom, m.right].every(finite)
        ? { top: m.top, left: m.left, bottom: m.bottom, right: m.right }
        : { top: 0, left: 0, bottom: 0, right: 0 },
      active: r.active,
    };
    if (r.orientation === "vertical" || r.orientation === "horizontal") region.orientation = r.orientation;
    if (r.state === "flat" || r.state === "halfOpened") region.state = r.state;
    if (r.occlusionType === "none" || r.occlusionType === "full") region.occlusionType = r.occlusionType;
    if (typeof r.separating === "boolean") region.separating = r.separating;
    out.push(region);
  }
  return out.length ? out : NO_REGIONS;
}

/** Structural equality, so an unchanged report never re-renders a pane host. */
export function regionsEqual(a: readonly ReservedRegion[], b: readonly ReservedRegion[]): boolean {
  return reservedRegionsEqual(a, b);
}
