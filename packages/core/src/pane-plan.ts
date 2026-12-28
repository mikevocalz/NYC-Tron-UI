import { resolveUsableRegions, type FoldFeature, type Rect } from "./folds.ts";

/**
 * Master discovers, Detail owns the selected record/workspace, Inspector
 * overlays contextual controls; no duplicate scene or routing state.
 * All feature bounds and container origins are window-space logical units.
 * Only pane rectangles are local to the host.
 */
export interface PanePlanInput {
  readonly container: Rect;
  readonly features: readonly FoldFeature[];
  readonly posture?: "flat" | "book" | "tabletop";
  readonly isRTL?: boolean;
  readonly master: {
    readonly present: boolean;
    readonly openOnCompact?: boolean;
    readonly minWidth: number;
    readonly preferredWidth: number;
    readonly minHeight?: number;
  };
  readonly detail: { readonly minWidth: number; readonly minHeight?: number };
  readonly inspector?: {
    readonly open: boolean;
    readonly preferredWidth: number;
    readonly minWidth: number;
  };
}
export type MasterPlacement = "tiled" | "overlay" | "hidden";
export type InspectorPlacement = "overlay" | "contained-sheet" | "closed";
export interface PanePlan {
  readonly arrangement: "single" | "side-by-side" | "book" | "tabletop";
  readonly regions: readonly Rect[];
  readonly master: { readonly placement: MasterPlacement; readonly rect: Rect };
  readonly detail: { readonly rect: Rect };
  readonly inspector: {
    readonly placement: InspectorPlacement;
    readonly rect: Rect;
    readonly edge: "left" | "right";
  };
}

const empty: Rect = { x: 0, y: 0, width: 0, height: 0 };
const area = (r: Rect) => r.width * r.height;
const left = (r: Rect) => r.x;
const right = (r: Rect) => r.x + r.width;
const bottom = (r: Rect) => r.y + r.height;
const overlapsY = (a: Rect, b: Rect) =>
  Math.min(bottom(a), bottom(b)) > Math.max(a.y, b.y);

function validSize(n: number) {
  return Number.isFinite(n) && n > 0;
}
function wholeRegionMaster(region: Rect, preferred: number, min: number): Rect {
  return {
    x: region.x, y: region.y,
    width: Math.min(region.width, Math.max(min, preferred)), height: region.height,
  };
}
function fits(region: Rect, minWidth: number, minHeight: number) {
  return region.width >= minWidth && region.height >= minHeight;
}
function findSidePair(
  regions: readonly Rect[], masterSize: PanePlanInput["master"],
  detailSize: PanePlanInput["detail"], rtl: boolean,
) {
  let found: { master: Rect; detail: Rect; score: number } | null = null;
  for (const master of regions) for (const detail of regions) {
    if (master === detail || !fits(master, masterSize.minWidth, masterSize.minHeight ?? 1) ||
        !fits(detail, detailSize.minWidth, detailSize.minHeight ?? 1) ||
        !overlapsY(master, detail)) continue;
    if (rtl ? left(master) < right(detail) : right(master) > left(detail)) continue;
    const score = Math.min(master.height, detail.height) * (master.width + detail.width);
    if (!found || score > found.score) found = { master, detail, score };
  }
  return found;
}
function findTabletopPair(
  regions: readonly Rect[], masterSize: PanePlanInput["master"],
  detailSize: PanePlanInput["detail"],
) {
  let found: { master: Rect; detail: Rect; score: number } | null = null;
  for (const detail of regions) for (const master of regions) {
    if (detail === master || !fits(detail, detailSize.minWidth, detailSize.minHeight ?? 44) ||
        !fits(master, masterSize.minWidth, masterSize.minHeight ?? 44) ||
        bottom(detail) > master.y ||
        Math.min(right(detail),right(master)) <= Math.max(left(detail),left(master))) continue;
    const score = Math.min(detail.width,master.width) * (detail.height+master.height);
    if (!found || score > found.score) found = { master, detail, score };
  }
  return found;
}
export function resolvePanePlan(input: PanePlanInput): PanePlan {
  const { container, features, master, detail, inspector, isRTL = false } = input;
  if (!validSize(container.width) || !validSize(container.height) ||
      !validSize(master.minWidth) || !validSize(master.preferredWidth) ||
      !validSize(detail.minWidth) ||
      !validSize(master.minHeight ?? 1) || !validSize(detail.minHeight ?? 1) ||
      (inspector && (!validSize(inspector.preferredWidth) ||
                     !validSize(inspector.minWidth)))) {
    throw new RangeError("Invalid adaptive pane geometry");
  }
  const regions = resolveUsableRegions({ container, features });
  // In a rare fully-occluded container, return a zero-area destination rather
  // than fabricate a pane over a hinge. The host may show a safety state.
  const largest = regions.reduce<Rect>(
    (best, current) => area(current) > area(best) ? current : best,
    empty,
  );
  let main = largest;
  let masterRect = largest;
  let placement: MasterPlacement = "hidden";
  let arrangement: PanePlan["arrangement"] = "single";

  if (master.present && input.posture === "tabletop") {
    const pair = findTabletopPair(
      regions, master, detail,
    );
    if (pair) {
      main = pair.detail;
      masterRect = pair.master;
      placement = "tiled";
      arrangement = "tabletop";
    }
  }

  if (master.present && arrangement === "single") {
    const pair = findSidePair(regions, master, detail, isRTL);
    if (pair) {
      main = pair.detail;
      masterRect = pair.master;
      placement = "tiled";
      arrangement = "book";
    } else if (largest.width >= master.minWidth + detail.minWidth &&
               largest.height >= Math.max(master.minHeight ?? 1, detail.minHeight ?? 1)) {
      const masterWidth = Math.min(
        largest.width - detail.minWidth,
        Math.max(master.minWidth, master.preferredWidth),
      );
      if (isRTL) {
        masterRect = {
          x: largest.x + largest.width - masterWidth,
          y: largest.y, width: masterWidth, height: largest.height,
        };
        main = { ...largest, width: largest.width - masterWidth };
      } else {
        masterRect = { ...largest, width: masterWidth };
        main = {
          ...largest, x: largest.x + masterWidth,
          width: largest.width - masterWidth,
        };
      }
      placement = "tiled";
      arrangement = "side-by-side";
    } else {
      // Compact master is an overlay only when the route owner asks to open it;
      // otherwise it remains mounted but non-interactive in the UI wrapper.
      masterRect = wholeRegionMaster(largest, master.preferredWidth, master.minWidth);
      if (isRTL) masterRect = { ...masterRect, x: right(largest) - masterRect.width };
      placement = master.openOnCompact ? "overlay" : "hidden";
    }
  }
  const edge = isRTL ? "left" : "right";
  const desired = inspector?.preferredWidth ?? 0;
  const inspectorPlacement: InspectorPlacement =
    !inspector || !inspector.open || area(main) === 0 ? "closed" :
    main.width < inspector.minWidth ? "contained-sheet" : "overlay";
  const overlayWidth = inspectorPlacement === "closed" ? 0 :
    inspectorPlacement === "contained-sheet" ? main.width :
    Math.min(main.width, Math.max(inspector?.minWidth ?? 0, desired));
  const inspectorRect: Rect = {
    x: edge === "right" ? right(main) - overlayWidth : main.x,
    y: main.y,
    width: overlayWidth,
    height: main.height,
  };

  return {
    arrangement, regions,
    master: { placement, rect: masterRect },
    detail: { rect: main },
    inspector: { placement: inspectorPlacement, rect: inspectorRect, edge },
  };
}

// ---- pane layout ------------------------------------------------------------
// Plan -> what each pane shows. Shared by @nyc-tron/panes AdaptivePaneHost and
// the @nyc-tron/nitro-ui layouts host, so both follow the same rules: a
// compact master overlay or an inspector sheet covers the detail pane (an
// overlay inspector at least as wide as the detail pane counts as a sheet), a
// covered pane is hidden from screen readers, and the topmost dismissible
// layer owns Back and the VoiceOver escape gesture.

export type PaneId = "detail" | "master" | "inspector";

/** One pane's frame and interaction state. */
export interface PaneLayer {
  readonly id: PaneId;
  /**
   * Host-local frame. A hidden pane keeps the plan's frame so its children
   * keep their size and state; `visible` decides whether it shows.
   */
  readonly rect: Rect;
  /** Mounted children stay mounted either way; this only shows or hides them. */
  readonly visible: boolean;
  /** Hidden from assistive technology and touch (covered or not shown). */
  readonly covered: boolean;
  /** Keeps screen-reader focus inside while shown. */
  readonly modal: boolean;
  /** Painting order: higher draws above lower. */
  readonly rank: number;
  /** Shows a close button inside the pane. */
  readonly closable: boolean;
  /** Physical edge for that close button. */
  readonly closeEdge: "left" | "right";
}

export interface PaneLayout {
  readonly detail: PaneLayer;
  readonly master: PaneLayer;
  readonly inspector: PaneLayer;
  /** Dimmed area under a compact master overlay; tapping it dismisses the master. */
  readonly scrim: Rect | null;
  /** The layer Back, Escape and the screen-reader escape gesture dismiss. */
  readonly dismissTarget: "master" | "inspector" | null;
}

export interface DescribePaneLayoutOptions {
  /** An inspector child exists. Without one, the inspector layer never shows. */
  readonly hasInspector: boolean;
  readonly canDismissMaster: boolean;
  readonly canDismissInspector: boolean;
  readonly isRTL?: boolean;
}

/** Turns a resolved {@linkcode PanePlan} into per-pane frames and accessibility state. */
export function describePaneLayout(plan: PanePlan, options: DescribePaneLayoutOptions): PaneLayout {
  const masterVisible = plan.master.placement !== "hidden";
  const inspectorVisible = options.hasInspector && plan.inspector.placement !== "closed";
  const masterOverlay = plan.master.placement === "overlay";
  // An overlay as wide as the detail pane hides it as fully as a sheet does,
  // so screen readers treat both the same way.
  const inspectorSheet = inspectorVisible && (plan.inspector.placement === "contained-sheet" ||
    plan.inspector.rect.width >= plan.detail.rect.width);
  const inspectorModal = inspectorVisible && (inspectorSheet || masterOverlay);
  const detailCovered = masterOverlay || inspectorSheet;
  const dismissTarget = inspectorVisible && options.canDismissInspector ? "inspector"
    : !inspectorVisible && masterOverlay && options.canDismissMaster ? "master" : null;
  return {
    detail: {
      id: "detail", rect: plan.detail.rect, visible: true, covered: detailCovered,
      modal: false, rank: 1, closable: false, closeEdge: "right",
    },
    master: {
      id: "master", rect: plan.master.rect, visible: masterVisible,
      covered: !masterVisible || inspectorModal, modal: masterOverlay && !inspectorModal, rank: 3,
      closable: masterOverlay && !inspectorModal && options.canDismissMaster,
      closeEdge: options.isRTL ? "left" : "right",
    },
    inspector: {
      id: "inspector", rect: plan.inspector.rect, visible: inspectorVisible,
      covered: !inspectorVisible, modal: inspectorModal, rank: 4,
      closable: inspectorVisible && options.canDismissInspector,
      closeEdge: plan.inspector.edge,
    },
    scrim: masterOverlay ? plan.detail.rect : null,
    dismissTarget,
  };
}

/** Accessible names of the panes and their close buttons. */
export interface PaneHostLabels {
  readonly master: string;
  readonly detail: string;
  readonly inspector: string;
  readonly closeMaster: string;
  readonly closeInspector: string;
}

/** English defaults for {@linkcode PaneHostLabels}; hosts merge an app's partial labels over them. */
export const DEFAULT_PANE_HOST_LABELS: PaneHostLabels = Object.freeze({
  master: "Master pane",
  detail: "Detail pane",
  inspector: "Inspector pane",
  closeMaster: "Close master pane",
  closeInspector: "Close inspector",
});
