import { useEffect, useMemo, useState } from "react";
import type { ReservedRegion } from "@nyc-tron/core/folds";
import { ReservedRegions } from "./specs/ReservedRegions.nitro.ts";
import { NO_REGIONS, regionsEqual, toReservedRegions } from "./regions.ts";
import { useWindowGeometry } from "./useWindowGeometry.ts";

/**
 * Fold divisions (and, on iOS 27.1+, camera occlusions) of the NitroUI
 * window, window-relative. Empty on hardware without a fold and on iOS
 * before 27.1. Pass the result to AdaptivePaneHost's `regions`.
 *
 * Both platforms push changes: Android from WindowManager layout changes,
 * iOS from layout passes after a fold settles. The hook also re-queries on
 * every root resize.
 */
export function useReservedRegions(): readonly ReservedRegion[] {
  const native = useMemo(() => new ReservedRegions(), []);
  const { width, height } = useWindowGeometry();
  const [regions, setRegions] = useState<readonly ReservedRegion[]>(NO_REGIONS);
  useEffect(() => {
    let live = true;
    const accept = (records: Parameters<typeof toReservedRegions>[0]) => {
      if (!live) return;
      const next = toReservedRegions(records);
      setRegions(current => regionsEqual(current, next) ? current : next);
    };
    // A failed read means "no fold known", never a crash.
    native.query().then(accept, () => accept([]));
    const subscription = native.addOnChangedListener(accept);
    return () => {
      live = false;
      subscription.remove();
    };
  }, [native, width, height]);
  return regions;
}
