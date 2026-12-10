import { createContext } from "react";
import type { Rect } from "@nyc-tron/core/folds";

/**
 * Window-space frame of the content area a layout wrapper gives its
 * children. NavigationShell provides it; AdaptivePaneHost reads it when no
 * `container` is passed, so fold features land in the right coordinates.
 */
export const ContentFrameContext = createContext<Rect | undefined>(undefined);
