import { useMemo, useSyncExternalStore } from "react";
import { useRootContext, useSafeAreaInsets, type EdgeInsets } from "nitro-ui-renderer";

/** The NitroUI root's size and safe area, in points (iOS) or dp (Android). */
export interface WindowGeometry {
  readonly width: number;
  readonly height: number;
  readonly safeArea: EdgeInsets;
}

interface Size { readonly width: number; readonly height: number }

/**
 * Size and safe area of the view controller hosting this NitroUI root.
 * Re-renders on every resize, which includes every fold, unfold, rotation
 * and split-screen change. The root frame's origin is the window's.
 */
export function useWindowGeometry(): WindowGeometry {
  const controller = useRootContext();
  const store = useMemo(() => {
    const frame = controller.view.getFrame();
    let snapshot: Size = { width: frame.width, height: frame.height };
    return {
      getSnapshot: () => snapshot,
      subscribe: (onChange: () => void) => {
        const subscription = controller.addOnSizeChangedListener(next => {
          if (next.width === snapshot.width && next.height === snapshot.height) return;
          snapshot = { width: next.width, height: next.height };
          onChange();
        });
        return subscription.remove;
      },
    };
  }, [controller]);
  const size = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const safeArea = useSafeAreaInsets();
  return useMemo(() => ({ width: size.width, height: size.height, safeArea }), [size, safeArea]);
}
